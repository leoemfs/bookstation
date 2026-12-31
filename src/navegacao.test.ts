import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aceso, areaAberta, continuar } from './navegacao.ts';
import { AREAS_GAVETA } from './areas.ts';
import { normalize } from './data.ts';
import { novoLivro } from './livros.ts';
import { novoCapitulo } from './capitulos.ts';
import { lerRota } from './router.ts';

const em = (h: string) => aceso(lerRota(h));

test('barra: dentro de um livro sempre há um botão aceso', () => {
  for (const h of ['capitulos', 'rascunhos', 'estrutura', 'cap/1', 'capitulo/1', 'capitulo/1/cena/2', 'rascunho/1', 'ia/cap.1', 'ia/rasc.1']) assert.equal(em(`#/livro/a/${h}`), 'capitulos', h);
  for (const h of ['fichas', 'personagens', 'locais', 'climas', 'imagens', 'relacoes', 'personagens/f1', 'ia/ficha.f1']) assert.equal(em(`#/livro/a/${h}`), 'fichas', h);
  for (const h of ['', 'ideias', 'guia', 'biblia', 'ia']) assert.equal(em(`#/livro/a/${h}`), 'painel', h);
});

test('barra: fora do livro, casa na Biblioteca e Ideias nas soltas', () => {
  assert.equal(em('#/'), 'casa');
  assert.equal(em('#/ideias'), 'ideias');
  for (const h of ['#/ajustes', '#/comunidade', '#/lixeira', '#/novo']) assert.equal(em(h), null);
});

test('gaveta: marca a área aberta', () => {
  assert.equal(areaAberta(lerRota('#/livro/a/cap/1')), 'capitulos');
  assert.equal(areaAberta(lerRota('#/livro/a/fichas')), 'personagens');
  assert.equal(areaAberta(lerRota('#/livro/a/locais/f1')), 'locais');
  assert.equal(areaAberta(lerRota('#/livro/a')), '');
});

test('gaveta: não repete o que está na barra', () => {
  const areas = AREAS_GAVETA.map(([, , area]) => area);
  assert.equal(areas.length, 9);
  for (const a of ['capitulos', 'fichas', 'personagens']) assert.ok(!areas.includes(a), a);
});

test('continuar: capítulo mexido por último; sem capítulo, o livro; sem livro, criar', () => {
  assert.deepEqual(continuar(normalize(undefined)), { tela: 'novo' });
  const a = novoLivro({ titulo: 'A' }, 10, 'a');
  const b = novoLivro({ titulo: 'B' }, 20, 'b');
  assert.deepEqual(continuar({ livros: [a, b], capitulos: [] }), { tela: 'livro', id: 'b' });
  const capitulos = [...novos('a', 30, 'a1'), ...novos('b', 25, 'b1')];
  assert.deepEqual(continuar({ livros: [a, b], capitulos }), { tela: 'editor', id: 'a', cap: 'a1' });
  // livro na lixeira ou arquivado não conta
  assert.deepEqual(continuar({ livros: [{ ...a, excluidoEm: 40 }, b], capitulos }), { tela: 'editor', id: 'b', cap: 'b1' });
  assert.deepEqual(continuar({ livros: [{ ...a, arquivado: true }, b], capitulos }), { tela: 'editor', id: 'b', cap: 'b1' });
});

function novos(livro: string, t: number, id: string) {
  return [novoCapitulo([], livro, t, id)];
}
