import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comArquivos, copiarConteudo, exportar, exportarLivro, importar, juntarLivro, type ArquivoTexto } from './backup.ts';
import { novoCapitulo } from './capitulos.ts';
import { novaCena } from './cenas.ts';
import { normalize, type Dados, type Doc } from './data.ts';
import { novaFicha } from './fichas.ts';
import { alternarLigada, arquivosSoltos, arrumarImagens, buscarImagens, espacoDasImagens, fotoDe, imagemParaLixeira, imagemRestaurar, imagensDoLivro, imagensDoDoc, imagensLigadas, lerImagem, limparImagensLixeira, novaImagem, porFoto, porReferencia, referenciaDe, tamanhoEmTexto, tituloDoArquivo, trocarImagens } from './imagens.ts';
import { duplicar, novoLivro } from './livros.ts';
import { acima, hashDe, lerRota } from './router.ts';

const T0 = Date.UTC(2026, 11, 27), DIA = 86_400_000;
const arq = (arquivo: string, bytes = 1000) => ({ arquivo, largura: 800, altura: 600, bytes });
const seguidos = () => { let n = 0; return () => `n${++n}`; };
/** Dois livros; em "a": capítulo c1, cena s1, fichas f1 (personagem) e f2 (local), imagens i1 (foto de f1, referência) e i2. */
function base(): Dados {
  const f1 = novaFicha([], 'a', 'personagem', T0, 'f1', { nome: 'Iracema' }), f2 = novaFicha([], 'a', 'local', T0, 'f2', { nome: 'Cais' });
  return normalize({
    livros: [{ ...novoLivro({ titulo: 'A' }, T0, 'a'), referencia: 'i1' }, novoLivro({ titulo: 'B' }, T0, 'b')],
    capitulos: [novoCapitulo([], 'a', T0, 'c1')],
    cenas: [novaCena([], 'a', 'c1', T0, 's1')],
    fichas: [{ ...f1, foto: 'i1' }, f2],
    imagens: [
      novaImagem('a', arq('x1'), T0, 'i1', { titulo: 'Rosto', categoria: 'personagem', fichas: ['f1'] }),
      novaImagem('a', arq('x2', 2000), T0 + 1, 'i2', { titulo: 'Cais Velho', fichas: ['f2'], capitulos: ['c1'], cenas: ['s1'] }),
    ],
  }, T0);
}

test('normalize: backup antigo, sem imagens, continua abrindo', () => {
  const d = normalize({ livros: [{ id: 'a', titulo: 'A' }], fichas: [{ id: 'f', livroId: 'a', tipo: 'local', nome: 'Cais' }] }, T0);
  assert.deepEqual([d.imagens, d.livros[0].referencia, d.fichas[0].foto], [[], null, null]);
});

test('normalize: descarta imagem sem arquivo, repetida ou de outro livro, e o que aponta para fora', () => {
  const d = normalize({
    livros: [{ id: 'a', referencia: 'j' }, { id: 'b' }],
    fichas: [{ id: 'f', livroId: 'a', tipo: 'personagem', foto: 'k' }, { id: 'g', livroId: 'b', tipo: 'personagem', foto: 'i' }],
    imagens: [{ id: 'i', livroId: 'a', arquivo: 'x', categoria: 'zzz', fichas: ['f', 'g', 'nada', 'f'], tags: ['mar', '', 3], bytes: -5 }, { id: 'i', livroId: 'a', arquivo: 'y' }, { id: 'j', livroId: 'a' }, { id: 'k', livroId: 'nao', arquivo: 'z' }, 7],
  }, T0);
  assert.equal(d.imagens.length, 1);
  const i = d.imagens[0];
  assert.deepEqual([i.categoria, i.fichas, i.tags, i.bytes, i.criadoEm], ['outra', ['f'], ['mar'], 0, T0]);
  assert.equal(d.livros[0].referencia, null);
  assert.deepEqual(d.fichas.map((f) => f.foto), [null, null]);
});

test('galeria: só do livro, sem lixeira, da mais nova para a mais antiga; busca sem acento', () => {
  const d = base();
  assert.deepEqual(imagensDoLivro(d.imagens, 'a').map((i) => i.id), ['i2', 'i1']);
  assert.deepEqual(imagensDoLivro(d.imagens, 'b'), []);
  assert.deepEqual(buscarImagens(d.imagens, 'cáis').map((i) => i.id), ['i2']);
  assert.equal(buscarImagens(d.imagens, ' ').length, 2);
});

test('ligar e desligar, e as ligadas a uma cena', () => {
  let imagens = alternarLigada(base().imagens, 'i1', 'cenas', 's1');
  assert.deepEqual(imagensLigadas(imagens, 'cenas', 's1').map((i) => i.id), ['i2', 'i1']);
  imagens = alternarLigada(imagens, 'i2', 'cenas', 's1');
  assert.deepEqual(imagensLigadas(imagens, 'cenas', 's1').map((i) => i.id), ['i1']);
});

test('foto: entra na ficha e fica ligada; ao tirar, a ligação continua', () => {
  let d = porFoto(base(), 'f2', 'i1', T0 + 5);
  assert.equal(fotoDe(d, d.fichas[1])?.id, 'i1');
  assert.deepEqual(d.imagens[0].fichas, ['f1', 'f2']);
  d = porFoto(d, 'f2', null, T0 + 6);
  assert.equal(d.fichas[1].foto, null);
  assert.deepEqual(d.imagens[0].fichas, ['f1', 'f2']);
});

test('lixeira: a foto e a referência somem da tela e voltam ao recuperar', () => {
  let d = base();
  d = arrumarImagens({ ...d, imagens: imagemParaLixeira(d.imagens, 'i1', T0) });
  assert.equal(fotoDe(d, d.fichas[0]), undefined);
  assert.equal(referenciaDe(d, d.livros[0]), undefined);
  assert.deepEqual(imagensLigadas(d.imagens, 'fichas', 'f1'), []);
  // 29 dias depois ainda dá para recuperar; com 30, sai
  assert.equal(limparImagensLixeira(d.imagens, T0 + 29 * DIA).length, 2);
  assert.equal(limparImagensLixeira(d.imagens, T0 + 30 * DIA).length, 1);
  d = { ...d, imagens: imagemRestaurar(d.imagens, 'i1') };
  assert.equal(fotoDe(d, d.fichas[0])?.id, 'i1');
  assert.equal(referenciaDe(d, d.livros[0])?.id, 'i1');
});

test('arrumar: o que saiu de vez não deixa ponta solta, e sem mudança devolve o mesmo objeto', () => {
  const d = base();
  assert.equal(arrumarImagens(d), d);
  const semImagem = arrumarImagens({ ...d, imagens: d.imagens.filter((i) => i.id !== 'i1') });
  assert.deepEqual([semImagem.fichas[0].foto, semImagem.livros[0].referencia], [null, null]);
  const semFicha = arrumarImagens({ ...d, fichas: d.fichas.slice(0, 1), cenas: [], capitulos: [] });
  assert.deepEqual([semFicha.imagens[1].fichas, semFicha.imagens[1].capitulos, semFicha.imagens[1].cenas], [[], [], []]);
  assert.deepEqual(semFicha.imagens[0].fichas, ['f1']);
  assert.equal(arrumarImagens({ ...d, livros: d.livros.slice(1), fichas: [], capitulos: [], cenas: [] }).imagens.length, 0);
});

test('arquivo só é apagado quando nenhuma imagem usa mais', () => {
  const d = base();
  const { imagens } = copiarConteudo(d, 'a', 'b', seguidos(), T0);
  assert.equal(imagens.length, 4);
  // o livro duplicado usa os mesmos arquivos: não ocupa mais espaço
  assert.equal(espacoDasImagens(imagens), 3000);
  assert.deepEqual(arquivosSoltos(imagens, imagens.filter((i) => i.livroId === 'b')), []);
  assert.deepEqual(arquivosSoltos(imagens, imagens.filter((i) => i.arquivo !== 'x1')), ['x1']);
  // trocar o arquivo solta o antigo; ir para a lixeira não solta nada
  assert.deepEqual(arquivosSoltos(d.imagens, d.imagens.map((i) => (i.id === 'i1' ? { ...i, arquivo: 'x9' } : i))), ['x1']);
  assert.deepEqual(arquivosSoltos(d.imagens, imagemParaLixeira(d.imagens, 'i1', T0)), []);
});

test('duplicar livro: fotos, ligações e referência apontam para as cópias', () => {
  const d = base();
  const { estrutura, referencia, ...c } = copiarConteudo(d, 'a', 'z', seguidos(), T0);
  const n = { ...d, ...c, livros: duplicar(d.livros, 'a', T0, 'z').map((l) => (l.id === 'z' ? { ...l, estrutura, referencia } : l)) };
  assert.equal(arrumarImagens(n), n);
  const f = n.fichas.find((x) => x.livroId === 'z' && x.nome === 'Iracema')!, rosto = fotoDe(n, f)!;
  assert.equal(rosto.livroId, 'z');
  assert.deepEqual(rosto.fichas, [f.id]);
  assert.equal(referenciaDe(n, n.livros.find((l) => l.id === 'z')!)?.id, rosto.id);
  const cais = n.imagens.find((i) => i.livroId === 'z' && i.titulo === 'Cais Velho')!;
  assert.deepEqual(cais.cenas, n.cenas.filter((s) => s.livroId === 'z').map((s) => s.id));
  assert.deepEqual(cais.capitulos, n.capitulos.filter((s) => s.livroId === 'z').map((s) => s.id));
});

const A = (s: string): ArquivoTexto => ({ cheia: `data:image/jpeg;base64,${s}`, mini: 'data:image/jpeg;base64,AAAA' });

test('backup: leva os arquivos das imagens e volta igual', () => {
  const d = base(), grande = 'abcd'.repeat(700_000);
  const r = importar(comArquivos(exportar(d, T0), [['x1', A(grande)], ['x2', A('Zm9v')]]).join(''), T0);
  assert.equal(r.tipo, 'tudo');
  if (r.tipo !== 'tudo') return;
  assert.deepEqual(r.dados, d);
  assert.deepEqual(r.arquivos, { x1: A(grande), x2: A('Zm9v') });
});

test('backup: arquivo estranho, sem dono ou faltando é ignorado', () => {
  const texto = comArquivos(exportar(base(), T0), [['x1', { cheia: 'data:text/html;base64,AAAA', mini: 'data:image/jpeg;base64,AAAA' }], ['outro', A('AAAA')]]).join('');
  const r = importar(texto, T0);
  assert.deepEqual(r.arquivos, {});
  assert.equal(r.tipo === 'tudo' && r.dados.imagens.length, 2);
  assert.deepEqual(importar(exportar(base(), T0), T0).arquivos, {});
});

test('backup de um livro: a imagem da lixeira não vai; o resto entra com ids novos e o mesmo arquivo', () => {
  let d = base();
  d = { ...d, imagens: [...d.imagens, { ...novaImagem('a', arq('x3'), T0, 'i3'), excluidoEm: T0 }, novaImagem('b', arq('x4'), T0, 'i4')] };
  const r = importar(comArquivos(exportarLivro(d.livros[0], d, T0), [['x1', A('AAAA')], ['x2', A('AAAA')]]).join(''), T0);
  if (r.tipo !== 'livro') return assert.fail();
  assert.deepEqual(r.imagens.map((i) => i.id), ['i1', 'i2']);
  assert.deepEqual(Object.keys(r.arquivos), ['x1', 'x2']);
  const n = juntarLivro(d, r, seguidos());
  assert.equal(arrumarImagens(n), n);
  const l = n.livros[0], f = n.fichas.find((x) => x.livroId === l.id && x.nome === 'Iracema')!;
  assert.notEqual(l.id, 'a');
  assert.equal(fotoDe(n, f)?.arquivo, 'x1');
  assert.equal(referenciaDe(n, l)?.id, f.foto);
  assert.equal(new Set(n.imagens.map((i) => i.id)).size, n.imagens.length);
});

test('título tirado do nome do arquivo: só quando diz alguma coisa', () => {
  for (const n of ['IMG_2034.jpg', 'IMG-20261227-WA0003.jpg', '20261227_101500.png', 'PXL_20261227_101500123.jpg', 'Screenshot_2026-12-27.png', 'a3f9c0de77b1a3f9c0de.webp', 'foto (2).png']) assert.equal(tituloDoArquivo(n), '', n);
  assert.equal(tituloDoArquivo('cais-velho.png'), 'cais velho');
  assert.equal(tituloDoArquivo('Farol de Ilhéu Torto.jpeg'), 'Farol de Ilhéu Torto');
});

test('tamanho em texto', () => {
  assert.deepEqual([0, 300, 250_000, 3_670_016].map(tamanhoEmTexto), ['0 KB', '1 KB', '244 KB', '3,5 MB']);
});

test('referência é de cada livro; rota da imagem', () => {
  const d = porReferencia(base(), 'a', 'i2');
  assert.deepEqual(d.livros.map((l) => l.referencia), ['i2', null]);
  const r = lerRota('#/livro/a/imagens/i1');
  assert.deepEqual(r, { tela: 'imagem', id: 'a', img: 'i1' });
  assert.equal(hashDe(r), '#/livro/a/imagens/i1');
  assert.deepEqual(acima(r), { tela: 'area', id: 'a', area: 'imagens' });
});

/* ---------- imagem no texto ---------- */
const par = (t: string): Doc => ({ type: 'paragraph', content: [{ type: 'text', text: t }] });
const fig = (id: string, mais = {}): Doc => ({ type: 'imagem', attrs: { id, tamanho: 'inteira', legenda: 'Oi', ...mais } });
const texto = (...content: Doc[]): Doc => ({ type: 'doc', content });
const ids = (d: Doc | null) => [...imagensDoDoc(d)];
/** i1 e i2 no capítulo, no rascunho e numa versão. */
function comTextos(): Dados {
  const d = base(), conteudo = texto(par('Um'), fig('i1'), { type: 'blockquote', content: [fig('i2')] });
  return normalize({ ...d, capitulos: [{ ...d.capitulos[0], conteudo }], rascunhos: [{ id: 'r1', livroId: 'a', conteudo }], versoes: [{ id: 'v1', capId: 'c1', livroId: 'a', quando: 1, nome: '', conteudo, palavras: 1 }] }, T0);
}

test('imagem no texto: dados estranhos viram os de sempre', () => {
  assert.deepEqual(lerImagem({ id: 'a', tamanho: 'enorme', legenda: 3 }), { id: 'a', tamanho: 'media', legenda: '' });
  assert.deepEqual(lerImagem(undefined), { id: '', tamanho: 'media', legenda: '' });
});

test('imagem no texto: trocar o id guarda tamanho e legenda; sem mudança, é o mesmo documento', () => {
  const d = texto(par('Um'), fig('i1'), { type: 'blockquote', content: [fig('i2')] });
  assert.equal(trocarImagens(d, (id) => id), d);
  assert.equal(trocarImagens(null, () => null), null);
  assert.deepEqual(trocarImagens(d, (id) => `${id}x`).content![1], fig('i1x'));
  assert.deepEqual(trocarImagens(d, (id) => (id === 'i1' ? id : null)).content, [par('Um'), fig('i1'), { type: 'blockquote', content: [{ type: 'paragraph' }] }]);
  assert.deepEqual(trocarImagens(texto(fig('i1')), () => null), texto({ type: 'paragraph' }));
});

test('imagem no texto: na lixeira continua no lugar; excluída de vez sai do capítulo, do rascunho e das versões', () => {
  const d = comTextos();
  assert.deepEqual(ids(d.capitulos[0].conteudo), ['i1', 'i2']);
  const lixo = { ...d, imagens: imagemParaLixeira(d.imagens, 'i1', T0) };
  assert.equal(arrumarImagens(lixo), lixo);
  const sem = arrumarImagens({ ...d, imagens: d.imagens.filter((i) => i.id !== 'i1') });
  for (const x of [sem.capitulos[0], sem.rascunhos[0], sem.versoes[0]]) assert.deepEqual(ids(x.conteudo), ['i2']);
  // a última imagem do app também
  assert.deepEqual(ids(arrumarImagens({ ...d, imagens: [] }).capitulos[0].conteudo), []);
  assert.deepEqual(sem.capitulos[0].conteudo!.content![0], par('Um'));
  // imagem de outro livro não vale
  assert.deepEqual(ids(arrumarImagens({ ...d, imagens: d.imagens.map((i) => (i.id === 'i2' ? { ...i, livroId: 'b' } : i)) }).capitulos[0].conteudo), ['i1']);
});

test('imagem no texto: exportar, importar e duplicar o livro refazem a ligação; a da lixeira não vai', () => {
  const d = comTextos(), lixo = { ...d, imagens: imagemParaLixeira(d.imagens, 'i2', T0) };
  const lido = importar(exportarLivro(lixo.livros[0], lixo, T0), T0);
  assert.ok(lido.tipo === 'livro');
  assert.deepEqual(ids(lido.capitulos[0].conteudo), ['i1']);
  const j = juntarLivro(lixo, lido, seguidos()), livro = j.livros[0].id;
  const imagem = j.imagens.find((i) => i.livroId === livro)!;
  for (const x of [j.capitulos, j.rascunhos].map((xs) => (xs as { livroId: string; conteudo: Doc | null }[]).find((y) => y.livroId === livro)!)) assert.deepEqual(ids(x.conteudo), [imagem.id]);
  assert.equal(imagem.arquivo, 'x1');
  const c = copiarConteudo(d, 'a', 'z', seguidos(), T0), copias = c.imagens.filter((i) => i.livroId === 'z').map((i) => i.id);
  assert.deepEqual(ids(c.capitulos.find((x) => x.livroId === 'z')!.conteudo).sort(), copias.sort());
  assert.deepEqual(ids(d.capitulos[0].conteudo), ['i1', 'i2']);
});
