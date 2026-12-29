import { test } from 'node:test';
import assert from 'node:assert/strict';
import { novoCapitulo, salvarTexto } from './capitulos.ts';
import {
  alternar, arrumarComunidade, bloquear, buscar, classesAte, comeco, comLeitura, dataDeNascimento, desbloquear, despublicar, ehExemplo, entrar, entrou, EU, faixaDe, generosDoFeed, haQuanto, idade,
  leiturasDeExemplo, livroMudou, continuarLeitura, maisLidos, minutos, publicacoesNoAr, publicar, sair, situacaoLeitura, situacaoPub, textoPublico, vitrine,
} from './comunidade.ts';
import { COMUNIDADE_PADRAO, normalize, type Capitulo, type Comunidade, type Dados, type Doc } from './data.ts';
import { AUTORES, LIVROS, PREVIAS } from './exemplos.ts';
import { exportar, importar } from './backup.ts';
import { novaFicha } from './fichas.ts';
import { textoDoc } from './ideias.ts';
import { andamentoLeitura } from './leitura.ts';
import { novoId, novoLivro } from './livros.ts';
import { mapaFichas } from './refsDoc.ts';
import { acesoCom } from './navegacao.ts';
import { acima, com, hashDe, lerRota, type SubCom } from './router.ts';

const HOJE = new Date(2026, 11, 29, 10).getTime(), DIA = 86_400_000;
const EX = { autores: AUTORES, livros: LIVROS, previas: PREVIAS };
const p = (t: string): Doc => ({ type: 'paragraph', content: [{ type: 'text', text: t }] });
const doc = (...content: Doc[]): Doc => ({ type: 'doc', content });
const adulto = (mais: Partial<Comunidade> = {}): Comunidade => ({ ...entrar(COMUNIDADE_PADRAO, '1990-03-12', HOJE), ...mais });
const E = { classe: '12', avisos: ['Luto'], ia: false } as const;
const escolhas = { ...E, avisos: [...E.avisos] };

/** Um livro com três capítulos: dois com texto e um vazio. */
function base(): Dados {
  const d = normalize({ livros: [{ ...novoLivro({ titulo: 'A Estação das Marés', generos: ['Fantasia'], descricao: 'Curta.', capa: 2 }, 1, 'l1'), guia: { sinopse: 'O mar recua.' } }] });
  let caps: Capitulo[] = [];
  for (const id of ['c1', 'c2', 'c3']) caps = [...caps, novoCapitulo(caps, 'l1', 1, id, `Título ${id}`)];
  for (const id of ['c1', 'c2']) caps = salvarTexto(caps, id, doc(p(`Texto do ${id}.`)), `Texto do ${id}.`, 2);
  return { ...d, capitulos: caps, comunidade: adulto() };
}
const cap = (d: Dados, id: string) => d.capitulos.find((c) => c.id === id)!;
const publicado = (d: Dados) => d.comunidade.publicacoes.find((x) => x.id === 'l1');

test('idade: conta anos completos e não aceita data que não existe', () => {
  assert.equal(dataDeNascimento(12, 3, 1990, HOJE), '1990-03-12');
  for (const [d, m, a] of [[31, 2, 2000], [0, 1, 2000], [1, 13, 2000], [1, 1, 2027], [1, 1, 1900], [1, 1, 90], [NaN, 1, 2000]]) assert.equal(dataDeNascimento(d, m, a, HOJE), '', `${d}/${m}/${a}`);
  assert.equal(idade('2014-12-29', HOJE), 12);
  assert.equal(idade('2014-12-30', HOJE), 11);
  assert.equal(idade('', HOJE), -1);
  assert.deepEqual([11, 12, 17, 18].map(faixaDe), ['menor', 'protegido', 'protegido', 'adulto']);
});

test('entrar: sem idade ou com menos de 12, não entra; de 12 a 17, começa protegido', () => {
  assert.ok(!entrou(COMUNIDADE_PADRAO, HOJE));
  assert.ok(!entrou({ ...COMUNIDADE_PADRAO, nascimento: '2016-01-01' }, HOJE));
  const jovem = entrar(COMUNIDADE_PADRAO, '2011-06-01', HOJE);
  assert.ok(entrou(jovem, HOJE));
  assert.deepEqual([jovem.quemVe, jovem.mostrarSeguindo, jovem.adulto], ['seguidores', false, false]);
  assert.deepEqual([adulto().quemVe, adulto().mostrarSeguindo, adulto().adulto], ['todos', true, false]);
  // fez 18: o que a pessoa pode ver muda sozinho
  assert.deepEqual(classesAte(jovem, HOJE).map((x) => x.v), ['livre', '12', '14']);
  assert.equal(classesAte(jovem, new Date(2029, 5, 1).getTime()).length, 5);
});

test('vitrine: 16+ some para menores, e 18+ só aparece para adulto que ligou', () => {
  const ve = (c: Comunidade) => new Set(vitrine({ ...base(), comunidade: c }, EX, HOJE).livros.map((l) => l.classe));
  const jovem = entrar(COMUNIDADE_PADRAO, '2011-06-01', HOJE);
  assert.ok(!ve(jovem).has('16') && !ve(jovem).has('18'));
  assert.ok(!ve({ ...jovem, adulto: true }).has('18'));
  assert.ok(ve(adulto()).has('16') && !ve(adulto()).has('18'));
  assert.ok(ve(adulto({ adulto: true })).has('18'));
  // as prévias seguem o livro
  assert.ok(vitrine({ ...base(), comunidade: jovem }, EX, HOJE).posts.every((x) => ['livre', '12', '14'].includes(x.livro.classe)));
});

test('bloquear um autor esconde livros e prévias dele e deixa de seguir; desbloquear traz de volta', () => {
  const c = bloquear(alternar(adulto(), 'seguindo', 'ex-iris'), 'ex-iris'), v = vitrine({ ...base(), comunidade: c }, EX, HOJE);
  assert.deepEqual(c.seguindo, []);
  assert.ok(!v.autores.some((a) => a.id === 'ex-iris') && !v.livros.some((l) => l.autor.id === 'ex-iris') && !v.posts.some((x) => x.livro.autor.id === 'ex-iris'));
  assert.ok(vitrine({ ...base(), comunidade: desbloquear(c, 'ex-iris') }, EX, HOJE).livros.some((l) => l.autor.id === 'ex-iris'));
});

test('curtir e seguir somam um no número, e desfazer tira', () => {
  const c = alternar(alternar(adulto(), 'curtidas', 'ex-p1'), 'seguindo', 'ex-iris');
  const v = (x: Comunidade) => vitrine({ ...base(), comunidade: x }, EX, HOJE);
  assert.equal(v(c).posts.find((x) => x.id === 'ex-p1')!.curtidas, PREVIAS[0].curtidas + 1);
  assert.equal(v(c).autores.find((a) => a.id === 'ex-iris')!.seguidores, 3121);
  assert.deepEqual(alternar(c, 'curtidas', 'ex-p1').curtidas, []);
});

test('busca por título, autor e gênero, sem acento; "Em alta" pelo mais lido', () => {
  const v = vitrine(base(), EX, HOJE);
  assert.deepEqual(buscar(v, 'ficcao').livros.map((l) => l.id), ['ex-ferrugem']);
  assert.deepEqual(buscar(v, 'IRIS').autores.map((a) => a.id), ['ex-iris']);
  assert.equal(buscar(v, 'iris').livros.length, 2);
  assert.equal(maisLidos(v)[0].id, 'ex-farol');
  assert.ok(generosDoFeed(v.posts).includes('Poesia'));
});

test('publicar leva uma cópia: mexer no texto não muda o que está publicado', () => {
  const vazias = mapaFichas([]);
  let d = publicar(base(), 'l1', ['c1', 'c3'], escolhas, HOJE);
  // capítulo sem texto não vai
  assert.deepEqual(publicado(d)!.caps.map((c) => [c.id, c.n]), [['c1', 1]]);
  assert.deepEqual([publicado(d)!.sinopse, publicado(d)!.capa, publicado(d)!.classe], ['O mar recua.', 2, '12']);
  assert.deepEqual(['c1', 'c2', 'c3'].map((id) => situacaoPub(cap(d, id), publicado(d), vazias)), ['publicado', 'inedito', 'vazio']);
  d = { ...d, capitulos: salvarTexto(d.capitulos, 'c1', doc(p('Outro texto.')), 'Outro texto.', HOJE) };
  assert.equal(textoDoc(publicado(d)!.caps[0].conteudo), 'Texto do c1.');
  assert.equal(situacaoPub(cap(d, 'c1'), publicado(d), vazias), 'mudou');
  // publicar outro não atualiza o primeiro; publicar de novo, sim, e a data continua a da estreia
  d = publicar(d, 'l1', ['c2'], escolhas, HOJE + DIA);
  assert.equal(textoDoc(publicado(d)!.caps[0].conteudo), 'Texto do c1.');
  d = publicar(d, 'l1', ['c1'], escolhas, HOJE + 2 * DIA);
  assert.equal(textoDoc(publicado(d)!.caps[0].conteudo), 'Outro texto.');
  assert.deepEqual(publicado(d)!.caps.map((c) => c.publicadoEm), [HOJE, HOJE + DIA]);
  assert.equal(situacaoPub(cap(d, 'c1'), publicado(d), vazias), 'publicado');
  // o livro da Biblioteca não muda em nada
  assert.deepEqual(d.livros, base().livros);
});

test('as fichas nunca são publicadas: do nome citado só vai a palavra', () => {
  const f = novaFicha([], 'l1', 'personagem', 1, 'f1', { nome: 'Iracema' });
  const cita = doc({ type: 'paragraph', content: [{ type: 'text', text: 'Era ' }, { type: 'ref', attrs: { id: 'f1', tipo: 'personagem', nome: 'Iracema' } }, { type: 'text', text: '.' }] });
  assert.deepEqual(textoPublico(cita, mapaFichas([f])), doc(p('Era Iracema.')));
  const b = base(), d = publicar({ ...b, fichas: [f], capitulos: salvarTexto(b.capitulos, 'c1', cita, 'Era Iracema.', 2) }, 'l1', ['c1'], escolhas, HOJE);
  assert.ok(!JSON.stringify(d.comunidade.publicacoes).includes('f1'));
  assert.equal(situacaoPub(cap(d, 'c1'), publicado(d), mapaFichas(d.fichas)), 'publicado');
});

test('mudou a capa, a sinopse, a classificação ou um aviso: dá para atualizar sem capítulo novo', () => {
  const d = publicar(base(), 'l1', ['c1'], escolhas, HOJE), l = d.livros[0], pub = publicado(d)!;
  assert.ok(!livroMudou(l, pub, escolhas));
  assert.ok(livroMudou({ ...l, capa: 1 }, pub, escolhas) && livroMudou({ ...l, guia: { sinopse: 'Outra.' } }, pub, escolhas));
  assert.ok(livroMudou(l, pub, { ...escolhas, classe: '14' }) && livroMudou(l, pub, { ...escolhas, avisos: [] }) && livroMudou(l, pub, { ...escolhas, ia: true }));
  assert.equal(publicado(publicar(d, 'l1', [], { ...escolhas, classe: '14' }, HOJE))!.classe, '14');
  // sem nenhum capítulo, não há o que publicar
  assert.equal(publicado(publicar(base(), 'l1', [], escolhas, HOJE)), undefined);
});

test('o número do capítulo publicado acompanha a ordem do livro', () => {
  let d = publicar(base(), 'l1', ['c1'], escolhas, HOJE);
  d = { ...d, capitulos: d.capitulos.map((c) => (c.id === 'c1' ? { ...c, ordem: 9 } : c)) };
  d = publicar(d, 'l1', ['c2'], escolhas, HOJE);
  assert.deepEqual(publicado(d)!.caps.map((c) => [c.id, c.n]), [['c2', 1], ['c1', 3]]);
});

const comPrevias = (d: Dados): Dados => ({ ...d, comunidade: { ...d.comunidade, previas: [
  { id: 'x1', livroId: 'l1', cap: 'c1', texto: 'Um', fonte: 'literaria', criadoEm: HOJE },
  { id: 'x2', livroId: 'l1', cap: null, texto: 'Dois', fonte: 'simples', criadoEm: HOJE },
] } });

test('o que a pessoa publica aparece no feed e no topo dos novos', () => {
  const v = vitrine(comPrevias(publicar(base(), 'l1', ['c1'], escolhas, HOJE)), EX, HOJE);
  assert.deepEqual([v.livros[0].id, v.livros[0].autor.id, v.livros[0].autor.nome, v.livros[0].meu], ['l1', EU, 'Você', true]);
  assert.deepEqual(v.posts.filter((x) => x.meu).map((x) => [x.id, x.cap?.id]), [['x1', 'c1'], ['x2', undefined]]);
  // também quando a tela abre um pouco depois, com um exemplo "de hoje"
  assert.ok(vitrine(comPrevias(publicar(base(), 'l1', ['c1'], escolhas, HOJE)), EX, HOJE + 60_000).posts.slice(0, 2).every((x) => x.meu));
  assert.ok(!maisLidos(v).some((l) => l.meu));
});

test('despublicar tira o capítulo e a prévia dele; sem capítulos, sai o livro com tudo', () => {
  const d = comPrevias(publicar(base(), 'l1', ['c1', 'c2'], escolhas, HOJE));
  const um = despublicar(d.comunidade, 'l1', 'c1');
  assert.deepEqual([um.publicacoes[0].caps.map((c) => c.id), um.previas.map((x) => x.id)], [['c2'], ['x2']]);
  const nada = despublicar(um, 'l1', 'c2');
  assert.deepEqual([nada.publicacoes, nada.previas], [[], []]);
  assert.deepEqual([despublicar(d.comunidade, 'l1').publicacoes, despublicar(d.comunidade, 'l1').previas], [[], []]);
});

test('lixeira esconde da Comunidade e recuperar traz de volta; apagar de vez tira', () => {
  const d = comPrevias(publicar(base(), 'l1', ['c1', 'c2'], escolhas, HOJE));
  const capFora = { ...d, capitulos: d.capitulos.map((c) => (c.id === 'c1' ? { ...c, excluidoEm: 5 } : c)) };
  assert.deepEqual(publicacoesNoAr(capFora)[0].caps.map((c) => c.id), ['c2']);
  assert.deepEqual(vitrine(capFora, EX, HOJE).posts.filter((x) => x.meu).map((x) => x.id), ['x2']);
  assert.equal(arrumarComunidade(capFora), capFora);
  assert.deepEqual(publicacoesNoAr({ ...d, livros: d.livros.map((l) => ({ ...l, excluidoEm: 5 })) }), []);
  const semCap = arrumarComunidade({ ...d, capitulos: d.capitulos.filter((c) => c.id !== 'c1') }).comunidade;
  assert.deepEqual([semCap.publicacoes[0].caps.length, semCap.previas.map((x) => x.id)], [1, ['x2']]);
  const semLivro = arrumarComunidade({ ...d, livros: [], capitulos: [] }).comunidade;
  assert.deepEqual([semLivro.publicacoes, semLivro.previas], [[], []]);
});

test('imagem apagada de vez sai também do que foi publicado', () => {
  const b = base(), imagem = { id: 'i1', livroId: 'l1', arquivo: 'a1', titulo: 'Mapa' };
  const conteudo = doc(p('Veja.'), { type: 'imagem', attrs: { id: 'i1', tamanho: 'media', legenda: '' } });
  const d = publicar(normalize({ ...b, imagens: [imagem], capitulos: b.capitulos.map((c) => (c.id === 'c1' ? { ...c, conteudo } : c)) }), 'l1', ['c1'], escolhas, HOJE);
  assert.equal(arrumarComunidade(d), d);
  assert.deepEqual(arrumarComunidade({ ...d, imagens: [] }).comunidade.publicacoes[0].caps[0].conteudo, doc(p('Veja.')));
});

test('leitura: capítulo vira lido na última página, e o livro mostra onde parou', () => {
  const l = LIVROS[0], caps = l.caps.map(({ dias, ...c }) => ({ ...c, publicadoEm: HOJE - dias * DIA })), onde = (c: string, ate: number, de: number) => ({ cap: c, pos: 0, trecho: '', ate, de });
  let c = comLeitura(adulto(), l.id, (x) => ({ ...x, onde: onde('ex-farol-1', 50, 400) }), HOJE);
  const sit = () => caps.map((k) => situacaoLeitura(k, c.lendo[l.id], HOJE));
  assert.deepEqual(sit(), ['', 'lendo', '', '', 'novo']);
  c = comLeitura(c, l.id, (x) => ({ ...x, onde: onde('ex-farol-1', 400, 400) }), HOJE);
  c = comLeitura(c, l.id, (x) => ({ ...x, onde: onde('ex-farol-2', 10, 400) }), HOJE);
  assert.deepEqual(sit(), ['', 'lido', 'lendo', '', 'novo']);
  // acabou um capítulo: continua no seguinte; acabou o último: leu tudo
  const segue = () => { const x = continuarLeitura(caps, c.lendo[l.id]); return [x.estado, x.cap.id, x.doComeco]; };
  assert.deepEqual(continuarLeitura(caps, undefined), { estado: 'nunca', cap: caps[0], doComeco: true });
  assert.deepEqual(segue(), ['meio', 'ex-farol-2', false]);
  const antes = c;
  c = comLeitura(c, l.id, (x) => ({ ...x, onde: onde('ex-farol-2', 400, 400) }), HOJE);
  assert.deepEqual(segue(), ['meio', 'ex-farol-3', true]);
  c = comLeitura(c, l.id, (x) => ({ ...x, onde: onde(caps[caps.length - 1].id, 400, 400) }), HOJE);
  assert.deepEqual(segue(), ['fim', 'ex-farol-0', true]);
  c = antes;
  const a = andamentoLeitura(caps, c.lendo[l.id].onde, mapaFichas([]));
  assert.ok(a.estado === 'meio' && a.cap.id === 'ex-farol-2');
  assert.equal(situacaoLeitura(caps[4], undefined, HOJE, true), '');
});

test('começo do capítulo para a prévia: frases inteiras que cabem', () => {
  assert.equal(comeco(doc(p('Naquela manhã o mar não voltou. Iracema contou as estacas.')), 40), 'Naquela manhã o mar não voltou.');
  assert.equal(comeco(doc(p('Curto.'), p('Mais um.'))), 'Curto. Mais um.');
  assert.equal(comeco(doc(p('uma frase muito comprida sem ponto nenhum no meio dela')), 20), 'uma frase muito…');
  assert.equal(comeco(doc(p('— Vó! — gritou Lia. O mar respondeu.')), 20), '— Vó! — gritou Lia.');
  assert.equal(comeco(null), '');
});

test('textos: há quanto tempo, minutos de leitura', () => {
  assert.deepEqual([0, 1, 5, 90].map((n) => haQuanto(HOJE - n * DIA, HOJE)), ['hoje', 'ontem', 'há 5 dias', 'há 3 meses']);
  assert.equal(haQuanto(HOJE + 5000, HOJE), 'hoje');
  assert.deepEqual([minutos(20), minutos(900)], [1, 5]);
  assert.deepEqual(leiturasDeExemplo(3), [1240, 880, 690]);
  assert.ok(leiturasDeExemplo(30).every((n, i, xs) => n >= 10 && (!i || n <= xs[i - 1])));
});

test('exemplos: ids próprios, tudo ligado e cada prévia sai do capítulo a que leva', () => {
  const ids = [...AUTORES, ...LIVROS, ...LIVROS.flatMap((l) => l.caps), ...PREVIAS].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(ehExemplo) && !ehExemplo(novoId()) && !ehExemplo(EU));
  assert.ok(LIVROS.every((l) => AUTORES.some((a) => a.id === l.autorId)));
  const juntar = (t: string) => t.replace(/\s+/g, '');
  for (const x of PREVIAS) {
    const c = LIVROS.find((l) => l.id === x.livroId)!.caps.find((k) => k.id === x.cap)!;
    assert.ok(juntar(textoDoc(c.conteudo)).includes(juntar(x.texto)), x.id);
  }
});

test('a Comunidade vai e volta no backup, e dado estragado não quebra', () => {
  let d = comPrevias(publicar(base(), 'l1', ['c1'], escolhas, HOJE));
  d = { ...d, comunidade: comLeitura(alternar(d.comunidade, 'salvos', 'ex-farol'), 'ex-farol', (x) => ({ ...x, onde: { cap: 'ex-farol-0', pos: 3, trecho: 'evo', ate: 9, de: 9 } }), HOJE) };
  const volta = importar(exportar(d, HOJE), HOJE);
  assert.ok(volta.tipo === 'tudo');
  assert.deepEqual(volta.dados.comunidade, d.comunidade);
  assert.deepEqual(normalize({}).comunidade, COMUNIDADE_PADRAO);
  assert.deepEqual(normalize({ comunidade: { nascimento: 5, salvos: 'x', lendo: [1], publicacoes: [null, { id: 'nada' }], previas: [{}] } }).comunidade, COMUNIDADE_PADRAO);
  assert.deepEqual(sair(d).comunidade, COMUNIDADE_PADRAO);
  assert.deepEqual(sair(d).livros, d.livros);
});

test('rotas da Comunidade: ida e volta, e o ‹ sobe um nível', () => {
  const todas: [SubCom, string][] = [['feed', ''], ['descobrir', ''], ['salvos', ''], ['perfil', ''], ['painel', ''], ['livro', 'ex-farol'], ['ler', 'ex-farol'], ['autor', 'ex-iris'], ['publicar', ''], ['publicar', 'l1'], ['publicar-livro', 'l1'], ['previa', 'l1']];
  for (const [sub, ref] of todas) assert.deepEqual(lerRota(hashDe(com(sub, ref))), com(sub, ref), `${sub} ${ref}`);
  for (const h of ['#/comunidade/nada', '#/comunidade/livro', '#/comunidade/autor']) assert.deepEqual(lerRota(h), com(), h);
  assert.deepEqual(acima(com()), { tela: 'biblioteca' });
  assert.deepEqual(acima(com('ler', 'ex-farol')), com('livro', 'ex-farol'));
  assert.deepEqual([acima(com('livro', 'ex-farol')), acima(com('livro', 'l1'))], [com('descobrir'), com('perfil')]);
  assert.deepEqual([acima(com('painel')), acima(com('autor', 'ex-iris'))], [com('perfil'), com()]);
  assert.deepEqual([com(), com('publicar'), com('previa', 'l1'), com('livro', 'ex-farol'), com('autor', 'ex-iris'), com('livro', 'l1'), com('painel'), com('salvos')].map(acesoCom), ['feed', 'feed', 'feed', 'descobrir', 'descobrir', 'perfil', 'perfil', 'salvos']);
});
