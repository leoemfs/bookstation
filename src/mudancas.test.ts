import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportar, importar, juntarLivro } from './backup.ts';
import { atualizarCap, capParaLixeira, capRestaurar, mover, novoCapitulo, salvarTexto } from './capitulos.ts';
import { moverCena, novaCena } from './cenas.ts';
import { normalize, type Dados } from './data.ts';
import { atualizarFicha, moverEvento, novaFicha } from './fichas.ts';
import { novaIdeia, novoRascunho, textoParaDoc } from './ideias.ts';
import { alternarLigada, novaImagem } from './imagens.ts';
import { atualizar, excluirDeVez, novoLivro, paraLixeira } from './livros.ts';
import { carimbar, dataDe, limparVencidos, ultimaMudanca } from './mudancas.ts';
import { alternarLigacao, semVinculosSoltos } from './relacoes.ts';

const T0 = Date.UTC(2026, 11, 20), DIA = 86_400_000, T1 = T0 + DIA, T2 = T0 + 2 * DIA;
/** Tira o que esta versão acrescentou: sobra o que o app guardava antes. */
const semDatas = (v: unknown) => JSON.parse(JSON.stringify(v, (k, x) => (k === 'mudou' || k === 'excluidos' ? undefined : x)));

/** Como o app guardava antes da v0.19.0: livro "a" com 3 capítulos, cena, ideias, rascunho, fichas, ligação, relação e imagem; e o livro "b". */
function antigo() {
  let capitulos = [novoCapitulo([], 'a', T0, 'c1', 'Um')];
  capitulos = [...capitulos, novoCapitulo(capitulos, 'a', T0, 'c2', 'Dois')];
  capitulos = [...capitulos, novoCapitulo(capitulos, 'a', T0, 'c3', 'Três')];
  capitulos = salvarTexto(capitulos, 'c1', textoParaDoc('O farol apagou.'), 'O farol apagou.', T0 + 5);
  const fichas = [novaFicha([], 'a', 'personagem', T0, 'p1', { nome: 'Iracema' }), novaFicha([], 'a', 'personagem', T0, 'p2', { nome: 'Caio' })];
  return {
    versao: 1, salvoEm: T0,
    livros: [novoLivro({ titulo: 'Marés' }, T0, 'a'), novoLivro({ titulo: 'Outro' }, T0, 'b')],
    capitulos,
    cenas: [novaCena([], 'a', 'c1', T0, 's1')],
    versoes: [{ id: 'v1', capId: 'c1', livroId: 'a', quando: T0, nome: '', conteudo: textoParaDoc('O farol.'), palavras: 2 }],
    ideias: [novaIdeia('do livro', 'a', [], T0, 'i1'), novaIdeia('solta', null, [], T0, 'i2')],
    rascunhos: [novoRascunho('a', T0, 'r1', { capituloId: 'c1' })],
    fichas,
    relacoes: [{ id: 'x1', livroId: 'a', deId: 'p1', paraId: 'p2', tipo: 'amor', descricao: '', criadoEm: T0, editadoEm: T0 }],
    ligacoes: [{ id: 'l1', livroId: 'a', aId: 'p1', bId: 'p2' }],
    imagens: [novaImagem('a', { arquivo: 'q1', largura: 8, altura: 6, bytes: 9 }, T0, 'm1', { fichas: ['p1'] })],
  };
}
const base = () => normalize(antigo(), T2);
const um = <T extends { id: string }>(xs: T[], id: string) => xs.find((x) => x.id === id)!;
/** Muda e carimba, como em App.tsx. */
const muda = (d: Dados, p: Partial<Dados>, agora = T1) => carimbar(d, { ...d, ...p }, agora);
const saiu = (d: Dados) => d.excluidos.map((e) => `${e.tabela}:${e.id}`).sort();

test('dados e backups de antes abrem iguais, só com as datas a mais', () => {
  const velho = antigo(), d = base();
  for (const t of ['livros', 'capitulos', 'cenas', 'versoes', 'ideias', 'rascunhos', 'fichas', 'relacoes', 'ligacoes', 'imagens'] as const) assert.deepEqual(semDatas(d[t]), semDatas(velho[t]), t);
  assert.deepEqual(d.excluidos, []);
  const r = importar(JSON.stringify({ app: 'bookstation', tipo: 'tudo', dados: velho }), T2);
  assert.ok(r.tipo === 'tudo');
  assert.deepEqual(r.dados, d);
});

test('dados de antes: vale a data que já havia; onde não havia, 0', () => {
  const d = base(), c = um(d.capitulos, 'c1'), l = um(d.livros, 'a');
  assert.equal(dataDe(c, 'conteudo'), T0 + 5);
  assert.deepEqual([dataDe(c, 'ordem'), dataDe(l, 'lendo.onde'), dataDe(d.ligacoes[0], 'aId'), dataDe(d.imagens[0], 'fichas')], [0, 0, 0, 0]);
  assert.equal(dataDe(d.ideias[0], 'texto'), T0);
  // a Lixeira sempre guardou a data dela
  const lixo = normalize({ livros: paraLixeira(antigo().livros, 'a', T1) }, T2);
  assert.equal(dataDe(um(lixo.livros, 'a'), 'excluidoEm'), T1);
  // abrir de novo sem ter mudado nada dá as mesmas datas
  assert.deepEqual(normalize(d, T2 + DIA), d);
});

test('datas e excluídos vão e voltam no backup; lixo não entra', () => {
  const d = muda(base(), { ideias: [], capitulos: mover(base().capitulos, 'c1', 1) });
  const r = importar(exportar(d, T2), T2);
  assert.ok(r.tipo === 'tudo');
  assert.deepEqual(r.dados, d);
  assert.deepEqual(normalize({ excluidos: [{ tabela: 'livros', id: 'z', livroId: null, em: 5 }, { tabela: 'livros', id: 'z', livroId: null, em: 9 }, { tabela: 'xpto', id: 'k', em: 5 }, { tabela: 'livros', em: 5 }, { tabela: 'livros', id: 'w', em: 'x' }, null] }).excluidos, [{ tabela: 'livros', id: 'z', livroId: null, em: 9 }]);
});

test('escrever data só o texto; mudar a ordem data só a ordem', () => {
  const d = base();
  const texto = muda(d, { capitulos: salvarTexto(d.capitulos, 'c1', textoParaDoc('O farol acendeu.'), 'O farol acendeu.', T1) });
  assert.deepEqual([dataDe(um(texto.capitulos, 'c1'), 'conteudo'), dataDe(um(texto.capitulos, 'c1'), 'titulo'), dataDe(um(texto.capitulos, 'c1'), 'ordem')], [T1, T0 + 5, 0]);
  assert.equal(um(texto.capitulos, 'c2'), um(d.capitulos, 'c2'));

  const ordem = muda(d, { capitulos: mover(d.capitulos, 'c1', 1) });
  assert.deepEqual(['c1', 'c2', 'c3'].map((id) => dataDe(um(ordem.capitulos, id), 'ordem')), [T1, T1, 0]);
  assert.equal(dataDe(um(ordem.capitulos, 'c1'), 'conteudo'), T0 + 5);
  // o que a pessoa vê como "editado" não muda por causa da ordem
  assert.equal(um(ordem.capitulos, 'c1').editadoEm, T0 + 5);
});

test('ordem das cenas e dos eventos, leitura, ideias, ligações das imagens e recuperar da Lixeira ganham data', () => {
  let d = base();
  d = muda(d, { cenas: [...d.cenas, novaCena(d.cenas, 'a', 'c1', T0, 's2')], fichas: [...d.fichas, novaFicha(d.fichas, 'a', 'evento', T0, 'e1')] }, T0 + 9);
  d = muda(d, { fichas: [...d.fichas, novaFicha(d.fichas, 'a', 'evento', T0, 'e2')] }, T0 + 9);
  d = muda(d, {
    cenas: moverCena(d.cenas, 's2', -1), fichas: moverEvento(d.fichas, 'e2', -1), imagens: alternarLigada(d.imagens, 'm1', 'capitulos', 'c1'),
    ideias: d.ideias.map((i) => (i.id === 'i1' ? { ...i, arquivada: true } : i)),
    livros: d.livros.map((l) => (l.id === 'a' ? { ...l, lendo: { ...l.lendo, onde: { cap: 'c1', pos: 3, trecho: 'arol' } } } : l)),
  });
  assert.deepEqual([dataDe(um(d.cenas, 's2'), 'ordem'), dataDe(um(d.fichas, 'e1'), 'ordem'), dataDe(d.imagens[0], 'capitulos'), dataDe(um(d.ideias, 'i1'), 'arquivada')], [T1, T1, T1, T1]);
  assert.deepEqual([dataDe(d.imagens[0], 'fichas'), dataDe(um(d.ideias, 'i1'), 'texto'), dataDe(um(d.ideias, 'i2'), 'arquivada')], [0, T0, T0]);
  // ler não mexe na data dos marcadores
  assert.deepEqual([dataDe(d.livros[0], 'lendo.onde'), dataDe(d.livros[0], 'lendo.marcas'), dataDe(d.livros[0], 'titulo')], [T1, 0, T0]);

  d = muda(d, { capitulos: capParaLixeira(d.capitulos, 'c2', T1) });
  d = muda(d, { capitulos: capRestaurar(d.capitulos, 'c2') }, T2);
  assert.equal(dataDe(um(d.capitulos, 'c2'), 'excluidoEm'), T2);
  assert.deepEqual(d.excluidos, []);
});

test('guia e fichas: uma data por campo', () => {
  let d = base();
  d = muda(d, { livros: atualizar(d.livros, 'a', { guia: { premissa: 'x' } }, T1), fichas: atualizarFicha(d.fichas, 'p1', { campos: { medo: 'mar' } }, T1) });
  d = muda(d, { livros: atualizar(d.livros, 'a', { guia: { premissa: 'x', tema: 'y' } }, T2), fichas: atualizarFicha(d.fichas, 'p1', { campos: {} }, T2) }, T2);
  const l = um(d.livros, 'a');
  assert.deepEqual([dataDe(l, 'guia.premissa'), dataDe(l, 'guia.tema'), dataDe(um(d.fichas, 'p1'), 'campos.medo')], [T1, T2, T2]);
});

test('gravar igual ao que já estava não conta como mudança', () => {
  const d = base(), c = um(d.capitulos, 'c1');
  const igual = muda(d, { capitulos: atualizarCap(d.capitulos, 'c1', { titulo: 'Um', conteudo: JSON.parse(JSON.stringify(c.conteudo)) }, T1) });
  assert.deepEqual(um(igual.capitulos, 'c1').mudou, c.mudou);
  assert.equal(um(igual.capitulos, 'c1').editadoEm, T1);
  assert.equal(carimbar(d, d, T1), d);
});

test('cópia e livro importado têm datas próprias, não as do original', () => {
  const d = base(), c = um(d.capitulos, 'c1');
  const copia = muda(d, { capitulos: [...d.capitulos, { ...c, id: 'c9' }] });
  assert.deepEqual(um(copia.capitulos, 'c9').mudou, { tudo: T1 });
  let n = 0;
  const junto = carimbar(d, juntarLivro(d, { ...d, livro: d.livros[0] }, () => `n${++n}`), T1);
  assert.equal(junto.livros.length, 3);
  assert.deepEqual([junto.livros[0].mudou, junto.capitulos.at(-1)!.mudou, junto.ligacoes.at(-1)!.mudou], [{ tudo: T1 }, { tudo: T1 }, { tudo: T1 }]);
  assert.deepEqual(junto.excluidos, []);
});

test('relógio atrasado: a mudança nova continua sendo a mais nova', () => {
  let d = muda(base(), { capitulos: mover(base().capitulos, 'c1', 1) }, T2);
  d = muda(d, { capitulos: atualizarCap(d.capitulos, 'c1', { titulo: 'Novo' }, T0) }, T0);
  assert.equal(dataDe(um(d.capitulos, 'c1'), 'titulo'), T2 + 1);
  d = muda(d, { capitulos: d.capitulos.filter((c) => c.id !== 'c1') }, T0);
  assert.equal(d.excluidos[0].em, T2 + 2);
});

test('excluir de vez fica anotado; o que sai junto com o dono, não', () => {
  const d = base();
  assert.deepEqual(muda(d, { ideias: d.ideias.filter((i) => i.id !== 'i1') }).excluidos, [{ tabela: 'ideias', id: 'i1', livroId: 'a', em: T1 }]);
  assert.deepEqual(muda(d, { ideias: d.ideias.filter((i) => i.id !== 'i2') }).excluidos, [{ tabela: 'ideias', id: 'i2', livroId: null, em: T1 }]);
  assert.deepEqual(saiu(muda(d, { cenas: [], rascunhos: [], relacoes: [], imagens: [], ligacoes: alternarLigacao(d.ligacoes, 'a', 'p2', 'p1', 'l2') })), ['cenas:s1', 'imagens:m1', 'ligacoes:l1', 'rascunhos:r1', 'relacoes:x1']);
  // o livro leva tudo o que é dele, mesmo se vier tudo tirado de uma vez (restaurar um backup)
  assert.deepEqual(saiu(muda(d, { livros: excluirDeVez(d.livros, 'a') })), ['livros:a']);
  assert.deepEqual(saiu(carimbar(d, normalize({ livros: [d.livros[1]] }), T1)), ['ideias:i2', 'livros:a']);
  // a ficha leva a relação e a ligação; o rascunho só aponta para o capítulo: precisa do registro dele
  const semFicha = muda(d, { fichas: d.fichas.filter((f) => f.id !== 'p1') });
  assert.deepEqual(saiu(semFicha), ['fichas:p1']);
  assert.deepEqual([semVinculosSoltos(semFicha, d.fichas).relacoes, saiu(semVinculosSoltos(semFicha, d.fichas))], [[], ['fichas:p1']]);
  assert.deepEqual(saiu(muda(d, { capitulos: d.capitulos.filter((c) => c.id !== 'c1'), rascunhos: [] })), ['capitulos:c1', 'rascunhos:r1']);
});

test('restaurar backup: o que volta deixa de contar como excluído e fica mais novo que a exclusão', () => {
  const antes = base(), backup = exportar(antes, T0);
  let d = muda(antes, { ideias: d0(antes, 'i1'), capitulos: antes.capitulos.filter((c) => c.id !== 'c3') }, T2);
  d = muda(d, { ideias: [...d.ideias, novaIdeia('depois do backup', null, [], T2, 'i3')] }, T2);
  assert.deepEqual(saiu(d), ['capitulos:c3', 'ideias:i1']);
  const r = importar(backup, T2);
  assert.ok(r.tipo === 'tudo');
  // com o relógio atrasado de propósito
  const volta = carimbar(d, r.dados, T1);
  assert.deepEqual(saiu(volta), ['ideias:i3']);
  assert.deepEqual([um(volta.ideias, 'i1').mudou, um(volta.capitulos, 'c3').mudou], [{ tudo: T2 + 1 }, { tudo: T2 + 1 }]);
  assert.deepEqual(um(volta.capitulos, 'c1').mudou, um(antes.capitulos, 'c1').mudou);
  assert.deepEqual(semDatas(volta), semDatas(r.dados));
});
const d0 = (d: Dados, id: string) => d.ideias.filter((i) => i.id !== id);

test('30 dias na Lixeira: a exclusão fica com a data da pessoa, não a do dia em que o app limpou', () => {
  let d = muda(base(), { capitulos: capParaLixeira(base().capitulos, 'c2', T1) });
  assert.deepEqual(limparVencidos(d, T1 + 29 * DIA).excluidos, []);
  d = limparVencidos(d, T1 + 31 * DIA);
  assert.deepEqual(d.capitulos.map((c) => c.id), ['c1', 'c3']);
  assert.deepEqual(d.excluidos, [{ tabela: 'capitulos', id: 'c2', livroId: 'a', em: T1 }]);
  // recuperado no outro aparelho um dia depois: a recuperação é mais nova
  const outro = muda(muda(base(), { capitulos: capParaLixeira(base().capitulos, 'c2', T1) }), { capitulos: base().capitulos }, T2);
  assert.ok(ultimaMudanca(um(outro.capitulos, 'c2')) > d.excluidos[0].em);
  // livro vencido: basta o registro dele
  const l = limparVencidos(muda(base(), { livros: paraLixeira(base().livros, 'a', T1), capitulos: capParaLixeira(base().capitulos, 'c2', T1) }), T1 + 31 * DIA);
  assert.deepEqual(saiu(l), ['livros:a']);
});
