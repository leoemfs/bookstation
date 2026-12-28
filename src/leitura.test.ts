import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportarLivro, importar, juntarLivro } from './backup.ts';
import { novoCapitulo, salvarTexto } from './capitulos.ts';
import { LEITURA_PADRAO, normalize, type Capitulo, type Doc } from './data.ts';
import { andamentoLeitura, blocosParaLer, capitular, comTexto, daParaLer, letrasDe, localizar, inicioDePalavra, marcasEm, papeis, ponto, porcento, SINAL_IMAGEM, trechoLegivel, trocarCaps } from './leitura.ts';
import { duplicar, novoLivro } from './livros.ts';
import { acima, hashDe, lerRota } from './router.ts';

const p = (t = ''): Doc => ({ type: 'paragraph', ...(t ? { content: [{ type: 'text', text: t }] } : {}) });
const doc = (...content: Doc[]): Doc => ({ type: 'doc', content });
const TEXTO = 'Naquela manhã o mar não voltou. Iracema contou as estacas do cais duas vezes. O mar não voltou à tarde também.';

test('o lugar da leitura é achado de novo quando o texto muda', () => {
  const pos = TEXTO.indexOf('Iracema'), aqui = ponto('c1', TEXTO, pos);
  assert.equal(localizar(TEXTO, aqui), pos);
  assert.equal(localizar('Uma frase nova. ' + TEXTO, aqui), pos + 16);
  assert.equal(localizar(TEXTO.slice(10), aqui), pos - 10);
  // o trecho sumiu: fica perto, sem passar do fim
  assert.equal(localizar('Outro texto, bem maior que a posição guardada antes.', aqui), pos);
  assert.equal(localizar('Curto', aqui), 4);
  assert.equal(localizar('', aqui), 0);
});

test('trecho repetido: vale o mais perto', () => {
  const t = 'mar mar mar mar';
  assert.equal(localizar(t, { pos: 9, trecho: 'mar' }), 8);
  assert.equal(localizar(t, { pos: 11, trecho: 'mar' }), 12);
});

test('marcador vale para a página que tem a letra dele, seja qual for a divisão', () => {
  const m = ponto('c1', TEXTO, 40);
  assert.deepEqual(marcasEm([m], 'c1', TEXTO, 32, 78), [m]);
  assert.deepEqual(marcasEm([m], 'c1', TEXTO, 0, 40), []);
  assert.deepEqual(marcasEm([m], 'c1', TEXTO, 0, Infinity), [m]);
  assert.deepEqual(marcasEm([m], 'c2', TEXTO, 0, Infinity), []);
});

test('marcador começa numa palavra inteira, sem sair da página', () => {
  const ini = TEXTO.indexOf('racema');
  assert.equal(inicioDePalavra(TEXTO, ini, 200), TEXTO.indexOf('contou'));
  assert.equal(inicioDePalavra(TEXTO, ini, ini + 4), ini);
  for (const certo of [0, TEXTO.indexOf('Iracema'), TEXTO.indexOf(' contou'), TEXTO.length]) assert.equal(inicioDePalavra(TEXTO, certo, 200), certo);
});

test('quanto do livro: em palavras, e 100% só na última página', () => {
  const caps = [{ palavras: 100 }, { palavras: 300 }];
  assert.equal(porcento(caps, 0, 0.5), 13);
  assert.equal(porcento(caps, 0, 1), 25);
  assert.equal(porcento(caps, 1, 0.001), 25);
  assert.equal(porcento(caps, 1, 0.999), 99);
  assert.equal(porcento(caps, 1, 1), 100);
  assert.equal(porcento([{ palavras: 0 }], 0, 0.5), 50);
});

test('botão Ler do Painel: nunca leu, no meio, terminou', () => {
  const c = (id: string, letras: number) => ({ id, palavras: letras / 5, caracteres: letras, conteudo: doc(p('a'.repeat(letras))) }) as unknown as Capitulo;
  const caps = [c('a', 1000), c('b', 1000)], f = new Map();
  const em = (cap: string, ate: number, de = 1000) => ({ cap, pos: Math.max(0, ate - 100), trecho: '', ate, de });
  assert.deepEqual(andamentoLeitura(caps, null, f), { estado: 'nunca' });
  // o capítulo em que parou foi apagado ou ficou sem texto: o leitor abre no começo
  assert.deepEqual(andamentoLeitura(caps, em('x', 500), f), { estado: 'nunca' });
  assert.deepEqual(andamentoLeitura(caps, em('a', 500), f), { estado: 'meio', cap: caps[0], pct: 25 });
  assert.deepEqual(andamentoLeitura(caps, em('a', 1000), f), { estado: 'meio', cap: caps[0], pct: 50 });
  assert.deepEqual(andamentoLeitura(caps, em('b', 1000), f), { estado: 'fim' });
  // guardado pela v0.14.0, sem o fim da página: vale o começo dela
  assert.deepEqual(andamentoLeitura(caps, { cap: 'b', pos: 500, trecho: '' }, f), { estado: 'meio', cap: caps[1], pct: 75 });
  // corrigir uma palavra não reabre a leitura; escrever mais, sim (no mesmo capítulo ou num novo)
  assert.equal(andamentoLeitura([caps[0], c('b', 1010)], em('b', 1000), f).estado, 'fim');
  assert.deepEqual(andamentoLeitura([caps[0], c('b', 3000)], em('b', 1000), f), { estado: 'meio', cap: c('b', 3000), pct: 50 });
  assert.equal(andamentoLeitura([...caps, c('c', 500)], em('b', 1000), f).estado, 'meio');
});

test('o fim da página guardado sobrevive ao recarregar; valor estranho é descartado', () => {
  const ida = (onde: unknown) => normalize({ livros: [{ ...novoLivro({ titulo: 'L' }, 1, 'l1'), lendo: { onde, marcas: [] } }] }).livros[0].lendo.onde;
  const base = { cap: 'c', pos: 5, trecho: 'x' };
  assert.deepEqual(ida({ ...base, ate: 9, de: 20 }), { ...base, ate: 9, de: 20 });
  assert.deepEqual(ida({ ...base, ate: '9', de: 20 }), base);
  assert.deepEqual(ida(base), base);
});

test('blocos: sem vazios nas pontas; começo e depois do separador abrem sem recuo', () => {
  const b = blocosParaLer(doc(p(), p('  '), p('Um'), p('Dois'), p(), { type: 'horizontalRule' }, p(), p('Três'), { type: 'heading', content: [{ type: 'text', text: 'T' }] }, p('Quatro'), p('Cinco'), p()));
  assert.deepEqual(papeis(b), ['abre', 'normal', 'vazio', 'normal', 'vazio', 'abre', 'normal', 'segue', 'normal']);
  assert.deepEqual(blocosParaLer(null), []);
  // citação de ficha sozinha no parágrafo não é vazio
  assert.equal(blocosParaLer(doc({ type: 'paragraph', content: [{ type: 'ref', attrs: { id: 'f', nome: 'Lia' } }] })).length, 1);
});

test('letra grande só em parágrafo de algumas linhas que começa com letra', () => {
  assert.ok(capitular(TEXTO));
  assert.ok(capitular('“' + TEXTO));
  assert.ok(capitular('É' + TEXTO));
  assert.ok(!capitular('— ' + TEXTO));
  assert.ok(!capitular('Curto.'));
});

test('ajustes e lugar da leitura: valores estranhos viram os de sempre, e os bons ficam', () => {
  const a = normalize(undefined).ajustes.leitura;
  assert.deepEqual(a, LEITURA_PADRAO);
  assert.deepEqual(normalize({ ajustes: { leitura: { tamanho: 99, margem: 'x', virada: 'deslizar', justificado: false, pagina: 'preta' } } }).ajustes.leitura, { ...LEITURA_PADRAO, tamanho: 24, virada: 'deslizar', justificado: false, pagina: 'preta' });
  const l = { ...novoLivro({ titulo: 'A' }, 1, 'l1'), lendo: { onde: { cap: 'c1', pos: 3, trecho: 'x' }, marcas: [{ cap: 'c1', pos: 9, trecho: '' }] } };
  assert.deepEqual(normalize({ livros: [l] }).livros[0].lendo, l.lendo);
  assert.deepEqual(normalize({ livros: [{ ...l, lendo: { onde: { pos: 2 }, marcas: [null, 'a', { cap: 'c1', pos: -4 }] } }] }).livros[0].lendo, { onde: null, marcas: [{ cap: 'c1', pos: 0, trecho: '' }] });
  assert.deepEqual(normalize({ livros: [{ ...l, lendo: undefined }] }).livros[0].lendo, { onde: null, marcas: [] });
});

test('livro importado leva os marcadores para os capítulos novos; a cópia começa sem leitura', () => {
  let caps: Capitulo[] = [novoCapitulo([], 'l1', 1, 'c1', 'Um')];
  caps = salvarTexto([...caps, novoCapitulo(caps, 'l1', 1, 'c2', 'Vazio')], 'c1', doc(p(TEXTO)), TEXTO, 2);
  assert.deepEqual(comTexto(caps).map((c) => c.id), ['c1']);
  const l = { ...novoLivro({ titulo: 'A' }, 1, 'l1'), lendo: { onde: ponto('c1', TEXTO, 5), marcas: [ponto('c1', TEXTO, 20), ponto('sumiu', TEXTO, 1)] } };
  const d = { ...normalize({ livros: [l], capitulos: caps }) };
  const lido = importar(exportarLivro(l, d, 3), 4);
  assert.equal(lido.tipo, 'livro');
  if (lido.tipo !== 'livro') return;
  let k = 0;
  const r = juntarLivro(d, lido, () => `n${++k}`);
  const novo = r.livros[0], cap = r.capitulos.find((c) => c.livroId === novo.id && c.titulo === 'Um')!;
  assert.deepEqual(novo.lendo, { onde: ponto(cap.id, TEXTO, 5), marcas: [ponto(cap.id, TEXTO, 20)] });
  assert.deepEqual(trocarCaps(l.lendo, new Map()), { onde: null, marcas: [] });
  assert.deepEqual(duplicar([l], 'l1', 5, 'l2')[1].lendo, { onde: null, marcas: [] });
});

test('rota do leitor: ida, volta e o ‹ leva ao Painel', () => {
  const r = lerRota('#/livro/a%20b/ler');
  assert.deepEqual(r, { tela: 'ler', id: 'a b' });
  assert.equal(hashDe(r), '#/livro/a%20b/ler');
  assert.deepEqual(acima(r), { tela: 'livro', id: 'a b' });
});

const figura: Doc = { type: 'imagem', attrs: { id: 'i1', tamanho: 'media', legenda: 'Mar' } };
test('imagem no texto: conta como uma letra, não tira o começo do parágrafo e faz o capítulo aparecer na leitura', () => {
  assert.equal(letrasDe(doc(p('Um'), figura, p('Dois')), new Map()), 7);
  assert.deepEqual(papeis([figura, p('Um'), { type: 'horizontalRule' }, figura, p('Dois'), figura, p('Três')]), ['normal', 'abre', 'normal', 'normal', 'abre', 'normal', 'normal']);
  const so = { ...novoCapitulo([], 'l1', 1, 'c1'), conteudo: doc(figura, p()) };
  assert.ok(daParaLer(so));
  assert.ok(!daParaLer({ ...so, conteudo: doc(p()) }));
});

test('marcador numa página que só tem a imagem: vale para ela, e o trecho sai sem o sinal', () => {
  const t = `Um${SINAL_IMAGEM}Dois parágrafos depois, a história continua por aqui.`, m = ponto('c1', t, inicioDePalavra(t, 2, 3));
  assert.deepEqual(marcasEm([m], 'c1', t, 2, 3), [m]);
  assert.deepEqual(marcasEm([m], 'c1', t, 3, Infinity), []);
  assert.equal(trechoLegivel(m.trecho), 'Dois parágrafos depois, a história');
  assert.equal(trechoLegivel(SINAL_IMAGEM), '');
});
