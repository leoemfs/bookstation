import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, TIPOS_FICHA, type Dados, type Ficha } from './data.ts';
import { copiarConteudo, exportar, exportarLivro, importar, juntarLivro } from './backup.ts';
import { atualizarFicha, buscarFichas, caminho, categoria, duplicarFicha, fichaParaLixeira, fichaRestaurar, fichasArquivadas, fichasDoLivro, fichasNaLixeira, limparFichasLixeira, moverEvento, novaFicha, podeConter, preenchidos, SECOES, textoFicha, TIPOS } from './fichas.ts';
import { montarTextoIA } from './ia.ts';
import { novoLivro } from './livros.ts';

const T0 = Date.UTC(2026, 11, 24);
const DIA = 86_400_000;
const livro = novoLivro({ titulo: 'Marés' }, T0, 'L');
const f = (id: string, tipo: Ficha['tipo'], p: Partial<Ficha> = {}): Ficha => ({ ...novaFicha([], 'L', tipo, T0, id), nome: id, ...p });
/** Vila › Ilhéu › Farol, uma personagem, uma ficha na lixeira e uma arquivada. */
const exemplo = (): Dados => normalize({
  livros: [livro],
  fichas: [
    f('farol', 'local', { dentroDe: 'ilheu', campos: { sons: 'ondas' } }), f('ilheu', 'local', { dentroDe: 'vila' }), f('vila', 'local', { categoria: 'cidade' }),
    f('ira', 'personagem', { categoria: 'protagonista' }), f('velha', 'personagem', { excluidoEm: T0 }), f('guardada', 'clima', { arquivada: true }),
  ],
}, T0);
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

test('normalize: dados antigos sem fichas, fichas quebradas e vínculo errado', () => {
  assert.deepEqual(normalize({ livros: [livro] }, T0).fichas, []);
  const d = normalize({
    livros: [livro, novoLivro({ titulo: 'Outro' }, T0, 'M')],
    fichas: [
      { id: 'a', livroId: 'L', tipo: 'local', dentroDe: 'b', campos: { historia: 'x', ruim: 3 } }, { id: 'b', livroId: 'M', tipo: 'local' },
      { id: 'a', livroId: 'L', tipo: 'local' }, { id: 'c', livroId: 'Z', tipo: 'local' }, { id: 'd', livroId: 'L', tipo: 'xpto' }, null, { id: 'e', livroId: 'L', tipo: 'local', dentroDe: 'e', cor: -4 },
    ],
  }, T0);
  assert.deepEqual(ids(d.fichas), ['a', 'b', 'e']);
  assert.deepEqual([d.fichas[0].dentroDe, d.fichas[0].campos, d.fichas[2].dentroDe, d.fichas[2].cor], [null, { historia: 'x' }, null, 0]);
  assert.equal(categoria(d.fichas[0]).v, 'local');
});

test('lista: por função, sem arquivadas nem lixeira; busca sem acento nos campos', () => {
  const fs = [f('Zé', 'personagem'), f('Ana', 'personagem'), f('Tomé', 'personagem', { categoria: 'antagonista' }), f('X', 'personagem', { arquivada: true }), f('Y', 'personagem', { excluidoEm: T0 }), f('Cais', 'local', { campos: { historia: 'Construído em 1902' } })];
  assert.deepEqual(ids(fichasDoLivro(fs, 'L', 'personagem')), ['Tomé', 'Ana', 'Zé']);
  assert.deepEqual(ids(fichasArquivadas(fs, 'L', 'personagem')), ['X']);
  assert.deepEqual(ids(buscarFichas(fs, 'construido')), ['Cais']);
  assert.deepEqual(ids(buscarFichas(fs, 'ze')), ['Zé']);
});

test('contador da seção ignora espaços', () => {
  assert.equal(preenchidos(f('a', 'personagem', { campos: { idade: '64', olhos: ' ', sexo: '  ' } }), SECOES.personagem[0]), 1);
});

test('chaves dos campos não se repetem dentro do mesmo tipo', () => {
  for (const s of Object.values(SECOES)) {
    const ks = s.flatMap((x) => x.campos.map((c) => c[0]));
    assert.equal(new Set(ks).size, ks.length);
  }
});

test('lixeira: vai, volta e sai depois de 30 dias', () => {
  const fs = fichaParaLixeira([f('a', 'clima')], 'a', T0);
  assert.deepEqual([fichasDoLivro(fs, 'L').length, fichasNaLixeira(fs).length], [0, 1]);
  assert.equal(fichasDoLivro(fichaRestaurar(fs, 'a'), 'L').length, 1);
  assert.equal(limparFichasLixeira(fs, T0 + 29 * DIA).length, 1);
  assert.equal(limparFichasLixeira(fs, T0 + 30 * DIA).length, 0);
});

test('duplicar não divide os campos com a original', () => {
  const fs = duplicarFicha([f('a', 'local', { campos: { sons: 'ondas' } })], 'a', T0 + 1, 'b');
  assert.equal(fs[1].nome, 'a (cópia)');
  assert.notEqual(fs[0].campos, fs[1].campos);
});

test('caminho do local: ordem, excluído no meio e sem travar em volta', () => {
  const { fichas } = exemplo();
  const farol = fichas[0];
  assert.deepEqual(ids(caminho(fichas, farol)), ['vila', 'ilheu']);
  assert.deepEqual(ids(caminho(fichaParaLixeira(fichas, 'vila', T0), farol)), ['ilheu']);
  assert.deepEqual(ids(podeConter(fichas, fichas[2])), []);
  assert.deepEqual(ids(podeConter(fichas, farol)), ['ilheu', 'vila']);
  const volta = atualizarFicha(fichas, 'vila', { dentroDe: 'farol' }, T0);
  assert.deepEqual(ids(caminho(volta, volta[0])), ['vila', 'ilheu']);
});

test('backup completo leva todas as fichas, até as da lixeira', () => {
  const d = exemplo();
  const r = importar(exportar(d, T0), T0);
  assert.ok(r.tipo === 'tudo');
  assert.deepEqual(r.dados, d);
  assert.equal(r.dados.fichas.length, 6);
});

test('exportar, importar e duplicar livro: fichas com ids novos, caminho refeito, sem a lixeira', () => {
  const d = exemplo();
  let n = 0;
  const id = () => `n${++n}`;
  const r = importar(exportarLivro(livro, d, T0), T0);
  assert.ok(r.tipo === 'livro');
  const importado = juntarLivro(d, r, id);
  const duplicado = copiarConteudo(d, 'L', 'D', id, T0 + 5);
  for (const [fichas, dono] of [[importado.fichas, importado.livros[0].id], [duplicado.fichas, 'D']] as const) {
    assert.deepEqual(fichas.slice(0, 6), d.fichas);
    const novas = fichas.slice(6);
    assert.deepEqual(novas.map((x) => x.nome), ['farol', 'ilheu', 'vila', 'ira', 'guardada']);
    assert.ok(novas.every((x) => x.livroId === dono && x.id.startsWith('n')));
    assert.deepEqual(caminho(fichas, novas[0]).map((x) => x.nome), ['vila', 'ilheu']);
    assert.equal(novas[0].campos.sons, 'ondas');
  }
});

test('texto para a IA: só o que foi preenchido', () => {
  const { fichas } = exemplo();
  assert.equal(textoFicha(fichas[0], fichas), '## Local: farol\nCategoria: Local\nFica em: vila › ilheu\nSons: ondas');
  assert.match(montarTextoIA({ livro, capitulos: [], fichas: [fichas[3]], pedido: 'livre', incluirLivro: false }), /^## Personagem: ira\nFunção: Protagonista\n$/);
});

test('objeto e evento: dados antigos ganham fase e ordem; valor estranho volta ao padrão', () => {
  assert.deepEqual(TIPOS.map((t) => t.v), TIPOS_FICHA, 'mesma ordem nos dois lugares');
  const d = normalize({ livros: [livro], fichas: [{ id: 'a', livroId: 'L', tipo: 'local' }, { id: 'o', livroId: 'L', tipo: 'objeto', categoria: 'xpto' }, { id: 'e', livroId: 'L', tipo: 'evento', fase: 'ontem', ordem: 'x' }, { id: 'n', livroId: 'L', tipo: 'evento', fase: 'antes', ordem: 3, campos: { quando: '1958' } }] }, T0);
  assert.deepEqual(d.fichas.map((x) => [x.id, x.fase, x.ordem, categoria(x).v]), [['a', 'durante', 0, 'local'], ['o', 'durante', 0, 'objeto'], ['e', 'durante', 0, 'acontecimento'], ['n', 'antes', 3, 'acontecimento']]);
});

test('eventos: por fase e na ordem em que foram criados; ▲▼ só dentro da fase', () => {
  let fs: Ficha[] = [f('Zé', 'personagem'), f('Caderno', 'objeto')];
  const cria = (id: string, fase: Ficha['fase']) => { fs = [...fs, novaFicha(fs, 'L', 'evento', T0, id, { nome: id, fase })]; };
  cria('leilão', 'durante'); cria('naufrágio', 'antes'); cria('fim', 'depois'); cria('aceso', 'antes'); cria('chegada', 'antes');
  const ordem = (x: Ficha[]) => ids(fichasDoLivro(x, 'L', 'evento'));
  assert.deepEqual(ordem(fs), ['naufrágio', 'aceso', 'chegada', 'leilão', 'fim']);
  assert.deepEqual(ids(fichasDoLivro(fs, 'L')).slice(0, 2), ['Caderno', 'Zé'], 'na lista com tudo, os eventos ficam no fim');
  const sobe = moverEvento(fs, 'aceso', -1);
  assert.deepEqual(ordem(sobe), ['aceso', 'naufrágio', 'chegada', 'leilão', 'fim']);
  assert.deepEqual(ordem(moverEvento(sobe, 'aceso', 1)), ordem(fs));
  assert.equal(moverEvento(fs, 'naufrágio', -1), fs);
  assert.equal(moverEvento(fs, 'chegada', 1), fs, 'não passa para outra fase');
  assert.equal(moverEvento(fs, 'Caderno', 1), fs);
  // mudar a fase muda de grupo; a cópia fica logo depois da original
  assert.deepEqual(ordem(atualizarFicha(sobe, 'fim', { fase: 'antes' }, T0)), ['aceso', 'naufrágio', 'chegada', 'fim', 'leilão']);
  assert.deepEqual(ordem(duplicarFicha(sobe, 'aceso', T0 + 1, 'cópia')), ['aceso', 'cópia', 'naufrágio', 'chegada', 'leilão', 'fim']);
});

test('objeto e evento em texto para a IA e na busca', () => {
  const nau = f('Naufrágio', 'evento', { categoria: 'desastre', fase: 'antes', campos: { quando: '1958', causa: 'o farol apagado', verdade: ' ' } });
  assert.equal(textoFicha(nau, [nau]), '## Evento: Naufrágio\nCategoria: Desastre\nFase: Antes da história\nQuando: 1958\nO que leva a isso: o farol apagado');
  const cad = f('Caderno', 'objeto', { categoria: 'documento', resumo: 'os nomes', campos: { comQuem: 'Lia' } });
  assert.equal(textoFicha(cad, [cad]), '## Objeto: Caderno\nCategoria: Documento\nDescrição: os nomes\nCom quem está: Lia');
  assert.deepEqual(ids(buscarFichas([nau, cad], '1958')), ['Naufrágio']);
});

test('livro duplicado mantém a fase e a ordem dos eventos', () => {
  const d = normalize({ livros: [livro], fichas: [f('b', 'evento', { ordem: 2, fase: 'antes' }), f('a', 'evento', { ordem: 1, fase: 'antes' }), f('c', 'evento', { ordem: 1 })] }, T0);
  let n = 0;
  const novas = copiarConteudo(d, 'L', 'D', () => `n${++n}`, T0 + 5).fichas;
  assert.deepEqual(fichasDoLivro(novas, 'D', 'evento').map((x) => x.nome), ['a', 'b', 'c']);
});
