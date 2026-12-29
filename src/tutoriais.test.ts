import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from './data.ts';
import { hashDe, lerRota } from './router.ts';
import { comDispensado, comVisto, convida, depoisDe, GUIAS, guiaDaTela, IDS_GUIAS, PASSOS, sinalDaRota, type Sinal } from './tutoriais.ts';

const guia = (h: string) => guiaDaTela(lerRota(h));

test('tutorial da barra: fazer cada passo leva ao fim', () => {
  let p = 0;
  for (const s of ['ir:capitulos', 'abre:gaveta', 'fecha:gaveta', 'abre:mais', 'fecha:mais', 'fecha:pontos', 'ir:biblioteca'] as Sinal[]) p = depoisDe(p, s);
  assert.equal(p, PASSOS.length - 1);
  assert.equal(PASSOS[p].espera, undefined);
});

test('tutorial da barra: outra ação não pula passo', () => {
  assert.equal(depoisDe(0, 'abre:mais'), 0);
  assert.equal(depoisDe(3, 'fecha:gaveta'), 3);
  assert.equal(depoisDe(0, null), 0);
  assert.equal(depoisDe(PASSOS.length - 1, 'ir:biblioteca'), PASSOS.length - 1);
  assert.equal(sinalDaRota(lerRota('#/livro/a/capitulos')), 'ir:capitulos');
  assert.equal(sinalDaRota(lerRota('#/livro/a/rascunhos')), null);
  assert.equal(sinalDaRota(lerRota('#/')), 'ir:biblioteca');
});

test('"Como usar" abre o guia da tela, ou a lista onde não há guia próprio', () => {
  for (const h of ['fichas', 'personagens', 'eventos', 'relacoes', 'objetos/f1']) assert.equal(guia(`#/livro/a/${h}`), 'fichas', h);
  for (const h of ['capitulos', 'estrutura', 'capitulo/1', 'capitulo/1/cena/2']) assert.equal(guia(`#/livro/a/${h}`), 'capitulos', h);
  for (const h of ['ideias', 'rascunhos', 'rascunho/1']) assert.equal(guia(`#/livro/a/${h}`), 'ideias', h);
  for (const h of ['imagens', 'imagens/i1']) assert.equal(guia(`#/livro/a/${h}`), 'imagens', h);
  assert.equal(guia('#/livro/a/cap/1'), 'editor');
  assert.equal(guia('#/livro/a/guia'), 'guia');
  assert.equal(guia('#/livro/a/ler'), 'leitor');
  assert.equal(guia('#/livro/a/ia'), 'ia');
  assert.equal(guia('#/'), 'biblioteca');
  for (const h of ['', '/salvos', '/livro/ex-farol', '/publicar/a']) assert.equal(guia(`#/comunidade${h}`), 'comunidade', h);
  assert.equal(guia('#/comunidade/livro/ex-farol/ler'), 'leitor');
  for (const h of ['#/livro/a', '#/ajustes', '#/lixeira', '#/livro/a/biblia', '#/ajuda']) assert.equal(guia(h), null, h);
  assert.equal(hashDe(lerRota('#/ajuda')), '#/ajuda');
});

test('o cartão some depois de visto ou dispensado, e isso fica guardado', () => {
  const a = normalize(undefined).ajustes;
  assert.ok(convida(a, 'barra') && convida(a, 'fichas'));
  const b = comDispensado(comVisto(comVisto(a, 'barra'), 'barra'), 'fichas');
  assert.deepEqual([b.tutoriaisVistos, b.tutoriaisDispensados], [['barra'], ['fichas']]);
  assert.ok(!convida(b, 'barra') && !convida(b, 'fichas') && convida(b, 'ideias'));
  assert.deepEqual(normalize({ ajustes: b }).ajustes, b);
  assert.deepEqual(normalize({ ajustes: { tutoriaisVistos: 'x', tutoriaisDispensados: [1, 'ia'] } }).ajustes.tutoriaisDispensados, ['ia']);
});

test('textos: cada negrito abre e fecha, e todo guia tem de 2 a 5 passos', () => {
  for (const x of [...PASSOS.flatMap((p) => [p.x, p.mouse ?? '']), ...IDS_GUIAS.flatMap((id) => GUIAS[id].p.map((p) => p[2]))]) assert.equal(x.split('**').length % 2, 1, x);
  for (const id of IDS_GUIAS) assert.ok(GUIAS[id].p.length >= 2 && GUIAS[id].p.length <= 5, id);
});
