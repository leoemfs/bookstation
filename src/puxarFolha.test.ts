import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comecaPuxar, deveFechar } from './puxarFolha.ts';

test('puxar a folha: só para baixo, e não quando o dedo vai para o lado', () => {
  assert.equal(comecaPuxar(0, 3), 'espera');
  assert.equal(comecaPuxar(2, 12), 'puxa');
  assert.equal(comecaPuxar(20, 12), 'cancela');
  assert.equal(comecaPuxar(0, -8), 'cancela');
});

test('fecha depois de 1/4 da altura ou com um puxão rápido', () => {
  assert.equal(deveFechar(90, 400, 0), false);
  assert.equal(deveFechar(110, 400, 0), true);
  assert.equal(deveFechar(40, 400, 0.8), true);
  assert.equal(deveFechar(20, 400, 2), false);
  assert.equal(deveFechar(-50, 400, 2), false);
});
