import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ABAS_GUIA, andamentoGuia, faixas, marcosDoLivro, preenchido, temGuia, textoGuia } from './guia.ts';
import { montarTextoIA } from './ia.ts';
import { normalize } from './data.ts';
import { exportarLivro, importar, juntarLivro } from './backup.ts';
import { duplicar, novoLivro } from './livros.ts';
import { novoCapitulo } from './capitulos.ts';

const T0 = Date.UTC(2026, 11, 24, 12);
const caps = () => ['c1', 'c2', 'c3', 'c4'].reduce<ReturnType<typeof novoCapitulo>[]>((s, id) => [...s, novoCapitulo(s, 'L', T0, id)], []);
const livro = (p = {}) => ({ ...novoLivro({ titulo: 'Marés', generos: ['Fantasia'], roteiro: 'tres-atos' }, T0, 'L'), ...p });

test('guia: 16 campos, chaves sem repetir; título e gênero vêm do livro', () => {
  const ks = ABAS_GUIA.flatMap((a) => a.campos.map((c) => c.k));
  assert.equal(new Set(ks).size, 16);
  assert.deepEqual(andamentoGuia(livro()), { n: 2, de: 16 });
  assert.deepEqual(andamentoGuia(novoLivro({ titulo: '' }, T0, 'x')), { n: 0, de: 16 });
  assert.deepEqual(andamentoGuia(livro({ guia: { tom: 'seco', ritmo: '  ' } })), { n: 3, de: 16 });
  assert.equal(preenchido(livro({ generos: [], guia: { subgenero: 'policial' } }), 'genero'), true);
});

test('faixas de capítulos', () => {
  assert.equal(faixas([]), '');
  assert.equal(faixas([3]), '3');
  assert.equal(faixas([1, 2, 3, 5, 7, 8]), '1–3, 5, 7–8');
});

test('marcos: número de hoje dos capítulos; os da lixeira e de outros livros não contam', () => {
  const cs = caps().map((c) => (c.id === 'c2' ? { ...c, excluidoEm: T0 } : c));
  const m = marcosDoLivro(livro({ estrutura: { Apresentação: ['c3', 'c1', 'c2', 'nada'], Gancho: ['c4'] } }), cs);
  assert.equal(m.length, 6);
  assert.deepEqual(m[0], { nome: 'Apresentação', caps: [1, 2] });
  assert.deepEqual(m[1].caps, []);
  assert.deepEqual(marcosDoLivro(livro({ roteiro: 'livre' }), cs), []);
});

test('temGuia: título, gênero e modelo sozinhos não bastam', () => {
  assert.equal(temGuia(livro(), caps()), false);
  assert.equal(temGuia(livro({ guia: { tom: ' ' } }), caps()), false);
  assert.equal(temGuia(livro({ guia: { tom: 'seco' } }), caps()), true);
  assert.equal(temGuia(livro({ estrutura: { Clímax: ['c1'] } }), caps()), true);
});

test('copiar para IA: guia junto dos dados não repete gênero nem estrutura', () => {
  const l = livro({ descricao: 'O mar recua.', guia: { subgenero: 'realismo mágico', sinopse: 'Uma faroleira.\nUm segredo.', tom: 'Melancólico', ritmo: '' }, estrutura: { Apresentação: ['c1', 'c2'] } });
  const base = { livro: l, capitulos: [], pedido: 'coerencia' as const, todosCapitulos: caps() };
  const t = montarTextoIA({ ...base, incluirLivro: true, incluirGuia: true });
  assert.match(t, /# Livro: Marés\nGênero: Fantasia\nSobre: O mar recua\.\n\n## Guia do livro \(/);
  assert.match(t, /Subgênero: realismo mágico\nSinopse: Uma faroleira\.\nUm segredo\.\nTom: Melancólico\nEstrutura: Três atos\n1\. Apresentação: cap\. 1–2\n2\. Incidente inicial\n/);
  assert.equal(t.match(/Gênero: Fantasia/g)!.length, 1);
  assert.equal(t.match(/Estrutura:/g)!.length, 1);
  assert.doesNotMatch(t, /Ritmo/);
  const so = montarTextoIA({ ...base, incluirLivro: false, incluirGuia: true });
  assert.match(so, /## Guia do livro: Marés \(.*\)\nGênero: Fantasia\nSubgênero/);
  assert.doesNotMatch(so, /Sobre:/);
  assert.doesNotMatch(montarTextoIA({ ...base, incluirLivro: true }), /Guia do livro|Sinopse/);
  assert.equal(textoGuia(livro({ roteiro: 'livre' }), [], true).split('\n').length, 1);
});

test('guia: livro antigo ganha guia vazio; lixo sai; duplicar, exportar e importar levam o guia', () => {
  assert.deepEqual(normalize({ livros: [{ id: 'a' }, { id: 'b', guia: ['x'] }, { id: 'c', guia: { tom: 'seco', ritmo: 3 } }] }, T0).livros.map((l) => l.guia), [{}, {}, { tom: 'seco' }]);
  const l = livro({ guia: { tom: 'seco' } });
  assert.deepEqual(duplicar([l], 'L', T0, 'L2')[1].guia, { tom: 'seco' });
  const d = normalize({ livros: [l] }, T0);
  const r = importar(exportarLivro(l, d, T0), T0);
  assert.equal(r.tipo, 'livro');
  if (r.tipo === 'livro') assert.deepEqual(juntarLivro(d, r, () => 'novo').livros[0].guia, { tom: 'seco' });
});
