import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passoPara, trilhaCom } from './trilha.ts';
import { acima, hashDe, lerRota } from './router.ts';

const bib = '#/', livro = '#/livro/l1', caps = '#/livro/l1/capitulos', ed = '#/livro/l1/cap/c1';

test('tela nova entra em cima; a que já está na trilha é alcançada voltando', () => {
  assert.deepEqual(passoPara([bib], 0, livro), { faz: 'abrir' });
  assert.deepEqual(trilhaCom([bib], 0, livro), [bib, livro]);
  assert.deepEqual(passoPara([bib, livro, caps, ed], 3, caps), { faz: 'voltar', n: 1 });
  assert.deepEqual(passoPara([bib, livro, caps, ed], 3, bib), { faz: 'voltar', n: 3 });
  assert.deepEqual(passoPara([bib, livro], 1, livro), { faz: 'nada' });
});

test('o que ficou para a frente (depois de voltar) não conta e sai ao abrir outra tela', () => {
  assert.deepEqual(passoPara([bib, livro, caps], 0, caps), { faz: 'abrir' });
  assert.deepEqual(trilhaCom([bib, livro, caps], 1, '#/livro/l1/fichas'), [bib, livro, '#/livro/l1/fichas']);
});

test('trocar põe a tela no lugar da atual, sem repetir a que já estava embaixo', () => {
  assert.deepEqual(passoPara([bib, '#/novo'], 1, livro, true), { faz: 'trocar' });
  assert.deepEqual(trilhaCom([bib, '#/novo'], 1, livro, true), [bib, livro]);
  assert.deepEqual(passoPara([bib, livro], 1, bib, true), { faz: 'voltar', n: 1 });
});

test('subir pela seta ‹ desde o editor nunca aumenta a trilha e termina na Biblioteca', () => {
  for (const inicio of [[bib, livro, caps, '#/livro/l1/capitulo/c1', ed], [bib, livro, ed], [ed]]) {
    let t = inicio, pos = inicio.length - 1;
    for (let k = 0; k < 9; k++) {
      const pai = acima(lerRota(t[pos]));
      if (!pai) break;
      const p = passoPara(t, pos, hashDe(pai), true);
      if (p.faz === 'voltar') pos -= p.n;
      else { t = trilhaCom(t, pos, hashDe(pai), true); pos = t.length - 1; }
      assert.ok(pos < inicio.length);
    }
    assert.equal(t[pos], bib);
    assert.equal(pos, 0);
  }
});
