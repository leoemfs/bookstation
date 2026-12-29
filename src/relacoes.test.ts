import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, type Dados, type Ficha } from './data.ts';
import { copiarConteudo, exportar, exportarLivro, importar, juntarLivro } from './backup.ts';
import { fichaParaLixeira, fichaRestaurar, novaFicha } from './fichas.ts';
import { montarTextoIA } from './ia.ts';
import { novoLivro } from './livros.ts';
import { alternarLigacao, ligadasA, relacaoRepetida, relacoesDe, relacoesDoLivro, semVinculosSoltos } from './relacoes.ts';

const T0 = Date.UTC(2026, 11, 24);
const livro = novoLivro({ titulo: 'Marés' }, T0, 'L');
const f = (id: string, tipo: Ficha['tipo'], livroId = 'L', p: Partial<Ficha> = {}): Ficha => ({ ...novaFicha([], livroId, tipo, T0, id), nome: id, ...p });
const exemplo = (): Dados => normalize({
  livros: [livro],
  fichas: [f('Ira', 'personagem'), f('Lia', 'personagem'), f('Zé', 'personagem', 'L', { excluidoEm: T0 }), f('Farol', 'local'), f('Neblina', 'clima')],
  relacoes: [
    { id: 'r1', deId: 'Ira', paraId: 'Lia', tipo: 'familia', descricao: 'avó e neta' },
    { id: 'r2', deId: 'Zé', paraId: 'Ira', tipo: 'amizade' },
  ],
  ligacoes: [{ id: 'l1', aId: 'Farol', bId: 'Ira' }, { id: 'l2', aId: 'Neblina', bId: 'Farol' }, { id: 'l3', aId: 'Farol', bId: 'Zé' }],
}, T0);
const nomes = (fs: Ficha[]) => fs.map((x) => x.nome);

test('normalize: dados antigos ganham listas vazias; vínculos quebrados saem', () => {
  const antigo = normalize({ livros: [livro] }, T0);
  assert.deepEqual([antigo.relacoes, antigo.ligacoes], [[], []]);
  const d = normalize({
    livros: [livro, novoLivro({ titulo: 'Outro' }, T0, 'M')],
    fichas: [f('a', 'personagem'), f('b', 'personagem'), f('c', 'local'), f('m', 'personagem', 'M')],
    relacoes: [
      { id: '1', deId: 'a', paraId: 'b', tipo: 'xpto' }, { id: '1', deId: 'b', paraId: 'a' }, { id: '2', deId: 'a', paraId: 'a' }, { id: '3', deId: 'a', paraId: 'c' },
      { id: '4', deId: 'a', paraId: 'm' }, { id: '5', deId: 'a', paraId: 'sumiu' }, { deId: 'a', paraId: 'b' }, null,
    ],
    ligacoes: [{ id: '1', aId: 'a', bId: 'c' }, { id: '2', aId: 'c', bId: 'a' }, { id: '3', aId: 'c', bId: 'm' }, { id: '4', aId: 'c', bId: 'c' }, 7],
  }, T0);
  assert.deepEqual(d.relacoes, [{ id: '1', livroId: 'L', deId: 'a', paraId: 'b', tipo: 'outra', descricao: '', criadoEm: T0, editadoEm: T0, mudou: { tudo: T0 } }]);
  assert.deepEqual(d.ligacoes, [{ id: '1', livroId: 'L', aId: 'a', bId: 'c', mudou: { tudo: 0 } }]);
});

test('a relação e a ligação aparecem nas duas fichas', () => {
  const d = exemplo();
  assert.deepEqual(relacoesDe(d, 'Ira').map((x) => x.outro.nome), ['Lia']);
  assert.deepEqual(relacoesDe(d, 'Lia').map((x) => x.outro.nome), ['Ira']);
  assert.deepEqual(nomes(ligadasA(d, 'Farol')), ['Ira', 'Neblina']);
  assert.deepEqual(nomes(ligadasA(d, 'Neblina')), ['Farol']);
});

test('lixeira: vínculo some com a ficha, volta com ela e sai se ela for excluída de vez', () => {
  const d = exemplo();
  assert.equal(relacoesDoLivro(d, 'L').length, 1);
  assert.equal(semVinculosSoltos(d), d);
  const volta = { ...d, fichas: fichaRestaurar(d.fichas, 'Zé') };
  assert.deepEqual(relacoesDe(volta, 'Ira').map((x) => x.outro.nome), ['Lia', 'Zé']);
  assert.deepEqual(nomes(ligadasA(volta, 'Farol')), ['Ira', 'Zé', 'Neblina']);
  assert.equal(relacoesDoLivro({ ...d, fichas: fichaParaLixeira(d.fichas, 'Lia', T0) }, 'L').length, 0);
  const deVez = semVinculosSoltos({ ...d, fichas: d.fichas.filter((x) => x.id !== 'Zé') });
  assert.deepEqual([deVez.relacoes.map((r) => r.id), deVez.ligacoes.map((l) => l.id)], [['r1'], ['l1', 'l2']]);
});

test('ligar e desligar, nos dois sentidos; relação repetida', () => {
  const ls = alternarLigacao([], 'L', 'a', 'b', '1');
  assert.equal(ls.length, 1);
  assert.deepEqual(alternarLigacao(ls, 'L', 'b', 'a', '2'), []);
  assert.deepEqual(alternarLigacao([], 'L', 'a', 'a', '1'), []);
  const rs = exemplo().relacoes;
  assert.equal(relacaoRepetida(rs, { id: '', deId: 'Lia', paraId: 'Ira', tipo: 'familia' }), true);
  assert.equal(relacaoRepetida(rs, { id: 'r1', deId: 'Lia', paraId: 'Ira', tipo: 'familia' }), false);
  assert.equal(relacaoRepetida(rs, { id: '', deId: 'Lia', paraId: 'Ira', tipo: 'amor' }), false);
});

test('backup completo devolve tudo, até os vínculos de fichas na lixeira', () => {
  const d = exemplo();
  const r = importar(exportar(d, T0), T0);
  assert.ok(r.tipo === 'tudo');
  assert.deepEqual(r.dados, d);
  assert.deepEqual([r.dados.relacoes.length, r.dados.ligacoes.length], [2, 3]);
});

test('exportar, importar e duplicar livro: vínculos refeitos nas fichas novas', () => {
  const d = exemplo();
  let n = 0;
  const id = () => `n${++n}`;
  const texto = exportarLivro(livro, d, T0);
  assert.ok(!texto.includes('Zé'));
  const r = importar(texto, T0);
  assert.ok(r.tipo === 'livro');
  const importado = juntarLivro(d, r, id);
  const duplicado = { ...d, ...copiarConteudo(d, 'L', 'D', id, T0 + 5) };
  for (const [x, dono] of [[importado, importado.livros[0].id], [duplicado, 'D']] as const) {
    assert.deepEqual([x.relacoes.slice(0, 2), x.ligacoes.slice(0, 3)], [d.relacoes, d.ligacoes]);
    assert.deepEqual([x.relacoes.length, x.ligacoes.length], [3, 5]);
    const [rel] = relacoesDoLivro(x, dono);
    assert.deepEqual([rel.de.nome, rel.para.nome, rel.r.tipo, rel.r.descricao, rel.de.livroId], ['Ira', 'Lia', 'familia', 'avó e neta', dono]);
    const farol = x.fichas.find((y) => y.livroId === dono && y.nome === 'Farol')!;
    assert.deepEqual(ligadasA(x, farol.id).map((y) => [y.nome, y.livroId]), [['Ira', dono], ['Neblina', dono]]);
    const todos = [...x.relacoes, ...x.ligacoes].map((y) => y.id);
    assert.equal(new Set(todos).size, todos.length);
  }
});

test('Copiar para IA leva relações e ligações junto da ficha, sem as da lixeira', () => {
  const d = exemplo();
  assert.equal(montarTextoIA({ livro, capitulos: [], fichas: [d.fichas[0]], universo: d, pedido: 'livre', incluirLivro: false }),
    '## Personagem: Ira\nFunção: Secundário\nRelações:\n- Lia (Família): avó e neta\nLigado a: Farol\n');
});
