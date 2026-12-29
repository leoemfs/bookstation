import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copiarConteudo, exportar, exportarLivro, importar, juntarLivro } from './backup.ts';
import { novoCapitulo, salvarTexto } from './capitulos.ts';
import { normalize, type Dados, type Doc } from './data.ts';
import { novoRascunho, textoDoc } from './ideias.ts';
import { arrumarImagens, imagemParaLixeira, novaImagem } from './imagens.ts';
import { conferirImagens, imagensDoDoc, lerImagem } from './imagensDoc.ts';
import { blocosParaLer, comTexto, letrasDe, papeis } from './leitura.ts';
import { novoLivro } from './livros.ts';
import { guardarComNome } from './versoes.ts';

const T0 = Date.UTC(2026, 11, 28);
const p = (t = ''): Doc => ({ type: 'paragraph', ...(t ? { content: [{ type: 'text', text: t }] } : {}) });
const img = (id: string, tamanho = 'media', legenda = ''): Doc => ({ type: 'imagem', attrs: { id, tamanho, legenda } });
const doc = (...content: Doc[]): Doc => ({ type: 'doc', content });
const seguidos = () => { let n = 0; return () => `n${++n}`; };
const figura = (livroId: string, id: string) => novaImagem(livroId, { arquivo: `x-${id}`, largura: 800, altura: 600, bytes: 1000 }, T0, id);
const ids = (d: Doc | null) => (d?.content ?? []).map((n) => (n.type === 'imagem' ? n.attrs!.id : '·')).join(' ');
/** Livro "a" com as imagens i1 e i2, postas num capítulo, num rascunho e numa versão guardada. */
function base(): Dados {
  const texto = doc(p('Um.'), img('i1', 'inteira', 'O mar'), p('Dois.'), img('i2'), p());
  const cap = { ...novoCapitulo([], 'a', T0, 'c1'), conteudo: texto, palavras: 2, caracteres: 8 };
  return normalize({
    livros: [novoLivro({ titulo: 'A' }, T0, 'a'), novoLivro({ titulo: 'B' }, T0, 'b')],
    capitulos: [cap],
    rascunhos: [{ ...novoRascunho('a', T0, 'r1'), conteudo: doc(img('i2'), p('Solto')) }],
    versoes: guardarComNome([], cap, 'Antes', T0, 'v1'),
    imagens: [figura('a', 'i1'), figura('a', 'i2'), figura('b', 'i3')],
  }, T0);
}

test('normalize: guarda as imagens do texto e tira as que não são deste livro', () => {
  const d = base();
  assert.equal(ids(d.capitulos[0].conteudo), '· i1 · i2 ·');
  assert.deepEqual(d.capitulos[0].conteudo!.content![1].attrs, { id: 'i1', tamanho: 'inteira', legenda: 'O mar' });
  const x = normalize({ ...d, capitulos: [{ ...d.capitulos[0], conteudo: doc(img('i3'), img('nada'), img('i1', 'enorme')) }, { ...d.capitulos[0], id: 'c2', conteudo: doc(img('i3')) }] }, T0);
  assert.deepEqual(x.capitulos[0].conteudo!.content, [img('i1')], 'tamanho estranho vira média');
  assert.deepEqual(x.capitulos[1].conteudo!.content, [p()], 'o texto nunca fica sem nenhum bloco');
  assert.deepEqual(lerImagem({ type: 'imagem' }), { id: '', tamanho: 'media', legenda: '' });
});

test('lixeira: a imagem continua no texto; excluída de vez, sai de todo lugar', () => {
  const d = base();
  assert.equal(arrumarImagens(d), d, 'sem mudança, o mesmo objeto');
  const lixo = { ...d, imagens: imagemParaLixeira(d.imagens, 'i2', T0) };
  assert.equal(arrumarImagens(lixo), lixo);
  const sem = arrumarImagens({ ...d, imagens: d.imagens.filter((i) => i.id !== 'i2') });
  assert.deepEqual([sem.capitulos[0].conteudo, sem.rascunhos[0].conteudo, sem.versoes[0].conteudo].map(ids), ['· i1 · ·', '·', '· i1 · ·']);
  assert.equal(sem.capitulos[0].caracteres, d.capitulos[0].caracteres, 'a contagem é só do texto');
  const nenhuma = arrumarImagens({ ...d, imagens: [] });
  assert.equal(ids(nenhuma.capitulos[0].conteudo), '· · ·');
});

test('conferir: sem nada a tirar devolve o mesmo documento', () => {
  const d = doc(p('Um.'), img('i1'));
  assert.equal(conferirImagens(d, () => true), d);
  assert.equal(conferirImagens(null, () => false), null);
  assert.deepEqual([...imagensDoDoc(d)], ['i1']);
  assert.equal(imagensDoDoc(null).size, 0);
});

test('backup: o completo volta igual; o de um livro e a cópia trocam os ids junto com a galeria', () => {
  const d = base(), tudo = importar(exportar(d, T0), T0);
  assert.deepEqual(tudo.tipo === 'tudo' && tudo.dados, d);

  const lixo = { ...d, imagens: imagemParaLixeira(d.imagens, 'i2', T0) };
  const r = importar(exportarLivro(d.livros[0], lixo, T0), T0);
  if (r.tipo !== 'livro') return assert.fail();
  const n = juntarLivro(d, r, seguidos()), novo = n.livros[0].id, minhas = n.imagens.filter((i) => i.livroId === novo);
  assert.equal(minhas.length, 1, 'a da lixeira não vai');
  assert.equal(ids(n.capitulos.find((c) => c.livroId === novo)!.conteudo), `· ${minhas[0].id} · ·`);
  assert.equal(ids(n.rascunhos.find((x) => x.livroId === novo)!.conteudo), '·');
  assert.equal(arrumarImagens(n), n);

  const c = copiarConteudo(d, 'a', 'z', seguidos(), T0), postas = imagensDoDoc(c.capitulos.find((x) => x.livroId === 'z')!.conteudo);
  assert.deepEqual([...postas].sort(), c.imagens.filter((i) => i.livroId === 'z').map((i) => i.id).sort());
  assert.ok(!postas.has('i1'));
});

test('leitura: capítulo só com imagem entra; ela vale uma letra e não muda o recuo dos parágrafos', () => {
  const so = salvarTexto([novoCapitulo([], 'a', T0, 'c1')], 'c1', doc(img('i1'), p()), '', T0);
  assert.equal(comTexto(so).length, 1);
  assert.equal(letrasDe(doc(p('Um.'), img('i1', 'media', 'legenda não conta'), p('Dois.')), new Map()), 9);
  assert.deepEqual(papeis(blocosParaLer(doc(p(), img('i1'), p('Um'), img('i2'), p('Dois')))), ['normal', 'abre', 'normal', 'normal']);
});

test('texto simples: a imagem fica de fora, ou aparece com a legenda no histórico', () => {
  const d = doc(p('Um.'), img('i1', 'media', ' O mar '), img('i2'), p('Dois.'));
  assert.equal(textoDoc(d), 'Um.\nDois.');
  assert.equal(textoDoc(d, undefined, true), 'Um.\n[Imagem: O mar]\n[Imagem]\nDois.');
});
