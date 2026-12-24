import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, type Dados, type Doc, type Ficha } from './data.ts';
import { copiarConteudo, exportar, exportarLivro, importar, juntarLivro } from './backup.ts';
import { novoCapitulo } from './capitulos.ts';
import { novaCena } from './cenas.ts';
import { atualizarFicha, fichaParaLixeira, novaFicha } from './fichas.ts';
import { montarTextoIA } from './ia.ts';
import { juntarDocs, novoRascunho, textoDoc } from './ideias.ts';
import { novoLivro } from './livros.ts';
import { apareceEm, contarLugares, fichasDaCena, fichasDoCapitulo, lugaresEmLinha, nomeLugar, opcoesBarra, resumoFicha } from './referencias.ts';
import { conferirRefs, mapaFichas, mapearRefs, refsDoDoc } from './refsDoc.ts';
import { semVinculosSoltos } from './relacoes.ts';

const T0 = Date.UTC(2026, 11, 24);
const livro = novoLivro({ titulo: 'Marés' }, T0, 'L');
const f = (id: string, tipo: Ficha['tipo'], p: Partial<Ficha> = {}): Ficha => ({ ...novaFicha([], 'L', tipo, T0, id), nome: id, ...p });
const t = (text: string, ...marks: string[]): Doc => ({ type: 'text', text, ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}) });
const ref = (id: string, tipo = 'personagem', nome = id): Doc => ({ type: 'ref', attrs: { id, tipo, nome } });
const doc = (...ps: Doc[][]): Doc => ({ type: 'doc', content: ps.map((content) => ({ type: 'paragraph', content })) });
const cap = (id: string, ordem: number, conteudo: Doc | null, fichas: string[] = []) => ({ ...novoCapitulo([], 'L', T0, id, id), ordem, conteudo, fichas });

/** Dois capítulos, uma cena, um rascunho e uma versão; Zé está na lixeira. */
const exemplo = (): Dados => normalize({
  livros: [livro],
  fichas: [f('Ira', 'personagem'), f('Lia', 'personagem'), f('Zé', 'personagem', { excluidoEm: T0 }), f('Farol', 'local'), f('Neblina', 'clima')],
  capitulos: [
    cap('um', 1, doc([ref('Ira'), t(' viu '), ref('Zé'), t('.')], [t('E '), ref('Ira'), t(' riu.')]), ['Farol', 'Ira', 'Zé']),
    cap('dois', 2, doc([t('No '), ref('Farol', 'local')])),
  ],
  cenas: [{ ...novaCena([], 'L', 'um', T0, 's1', 'O leilão'), fichas: ['Ira', 'Neblina', 'Zé'] }],
  rascunhos: [novoRascunho('L', T0, 'r1', { titulo: 'Briga', conteudo: doc([ref('Ira'), t('!')]) })],
  versoes: [{ id: 'v1', capId: 'um', livroId: 'L', quando: T0, nome: '', palavras: 1, conteudo: doc([ref('Lia')]) }],
}, T0);
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

test('normalize: dados antigos ganham listas vazias; referência a ficha que não existe vira o nome no texto', () => {
  const d = normalize({
    livros: [livro, novoLivro({ titulo: 'Outro' }, T0, 'M')],
    fichas: [f('Ira', 'personagem'), { ...f('Bia', 'personagem'), livroId: 'M' }],
    capitulos: [
      { id: 'c', livroId: 'L', conteudo: doc([t('A '), ref('sumiu', 'personagem', 'Tomé'), t(' e '), ref('Bia'), t(' e '), ref('Ira', 'local', 'velho')]), fichas: ['Ira', 'Bia', 'Ira', 7] },
      { id: 'x', livroId: 'L' },
    ],
    cenas: [{ id: 's', capituloId: 'c' }],
  }, T0);
  assert.deepEqual(d.capitulos[0].conteudo, doc([t('A Tomé e Bia e '), ref('Ira')]));
  assert.deepEqual([d.capitulos[0].fichas, d.capitulos[1].fichas, d.cenas[0].fichas], [['Ira'], [], []]);
});

test('documento quebrado não derruba o app', () => {
  const ruim = { type: 'doc', content: [null, { type: 'ref' }, { type: 'paragraph', content: 'x' }] } as unknown as Doc;
  assert.deepEqual(conferirRefs(ruim, new Map()).content, [null, t('Sem nome'), { type: 'paragraph', content: 'x' }]);
  assert.equal(conferirRefs(null, new Map()), null);
});

test('virar texto: junta com os vizinhos de mesma formatação e guarda a formatação', () => {
  const r = mapearRefs(doc([t('a ', 'bold'), { ...ref('x'), marks: [{ type: 'bold' }] }, t(' b')]), () => 'X');
  assert.deepEqual(r, doc([t('a X', 'bold'), t(' b')]));
  const d = doc([t('sem nada')]);
  assert.equal(mapearRefs(d, () => 'X'), d);
});

test('renomear: o texto, a IA e a conferência usam o nome novo', () => {
  const d = exemplo();
  const n = { ...d, fichas: atualizarFicha(d.fichas, 'Ira', { nome: 'Iracema' }, T0) };
  const m = mapaFichas(n.fichas);
  assert.equal(textoDoc(n.capitulos[0].conteudo, m), 'Iracema viu Zé.\nE Iracema riu.');
  assert.equal(textoDoc(n.capitulos[0].conteudo), 'Ira viu Zé.\nE Ira riu.', 'sem as fichas, sai o nome guardado');
  assert.match(montarTextoIA({ livro, capitulos: [{ cap: n.capitulos[0], numero: 1 }], universo: n, pedido: 'livre', incluirLivro: false }), /\nIracema viu Zé\.\nE Iracema riu\.\n$/);
  assert.deepEqual([...refsDoDoc(conferirRefs(n.capitulos[0].conteudo, m))], [['Ira', 2], ['Zé', 1]]);
  // nome apagado por um instante: fica o guardado
  assert.equal(textoDoc(n.capitulos[0].conteudo, mapaFichas(atualizarFicha(d.fichas, 'Ira', { nome: ' ' }, T0))), 'Ira viu Zé.\nE Ira riu.');
});

test('aparece em: capítulos com quantas vezes, cenas e rascunhos', () => {
  const d = exemplo();
  assert.deepEqual(apareceEm(d, d.fichas[0]).map((l) => [l.tipo, nomeLugar(l), l.vezes]), [['capitulo', 'Cap. 1 · um', 2], ['cena', 'O leilão (cap. 1)', 0], ['rascunho', 'Briga', 1]]);
  assert.deepEqual(apareceEm(d, d.fichas[3]).map((l) => [nomeLugar(l), l.vezes]), [['Cap. 1 · um', 0], ['Cap. 2 · dois', 1]]);
  assert.equal(lugaresEmLinha(apareceEm(d, d.fichas[0])), 'Cap. 1 · cena “O leilão” · rascunho “Briga”');
  assert.equal(lugaresEmLinha(apareceEm(d, d.fichas[3])), 'Cap. 1, 2');
  assert.deepEqual([...contarLugares(d, 'L')].sort(), [['Farol', 2], ['Ira', 3], ['Neblina', 1], ['Zé', 2]]);
  const semUm = { ...d, capitulos: d.capitulos.map((c) => (c.id === 'um' ? { ...c, excluidoEm: T0 } : c)) };
  assert.deepEqual(apareceEm(semUm, d.fichas[0]).map(nomeLugar), ['Briga'], 'capítulo na lixeira e a cena dele não contam');
  const arq = { ...d, capitulos: d.capitulos.map((c) => (c.id === 'um' ? { ...c, arquivado: true } : c)) };
  assert.deepEqual(apareceEm(arq, d.fichas[3]).map(nomeLugar), ['um (arquivado)', 'Cap. 1 · dois']);
  assert.equal(lugaresEmLinha(apareceEm(arq, d.fichas[3])), 'Cap. 1 · 1 capítulo arquivado');
});

test('quem e onde: do texto e ligadas à mão, sem repetir e sem as da lixeira', () => {
  const d = exemplo(), m = mapaFichas(d.fichas);
  const q = fichasDoCapitulo(d.capitulos[0], m);
  assert.deepEqual([ids(q.doTexto), ids(q.ligadas)], [['Ira'], ['Farol']]);
  assert.deepEqual(ids(fichasDaCena(d.cenas[0], m)), ['Ira', 'Neblina']);
});

test('ficha na lixeira não muda o texto; excluída de vez vira o nome, até no histórico', () => {
  const d = exemplo();
  const lixo = { ...d, fichas: fichaParaLixeira(atualizarFicha(d.fichas, 'Lia', { nome: 'Lia Duarte' }, T0), 'Lia', T0) };
  assert.equal(semVinculosSoltos(lixo, d.fichas), lixo);
  const sem = semVinculosSoltos({ ...lixo, fichas: lixo.fichas.filter((x) => x.id !== 'Lia' && x.id !== 'Ira') }, lixo.fichas);
  assert.deepEqual(sem.versoes[0].conteudo, doc([t('Lia Duarte')]), 'com o último nome');
  assert.deepEqual(sem.capitulos[0].conteudo, doc([t('Ira viu '), ref('Zé'), t('.')], [t('E Ira riu.')]));
  assert.deepEqual([sem.capitulos[0].fichas, sem.cenas[0].fichas, textoDoc(sem.rascunhos[0].conteudo)], [['Farol', 'Zé'], ['Neblina', 'Zé'], 'Ira!']);
  assert.equal(sem.capitulos[1], d.capitulos[1], 'o que não citava fica igual');
});

test('backup completo devolve tudo igual', () => {
  const d = exemplo();
  const r = importar(exportar(d, T0), T0);
  assert.ok(r.tipo === 'tudo');
  assert.deepEqual(r.dados, d);
});

test('exportar, importar e duplicar livro: referências refeitas nas fichas novas; a da lixeira vira texto', () => {
  const base = exemplo();
  const d = { ...base, fichas: atualizarFicha(base.fichas, 'Zé', { nome: 'Zé do Bote' }, T0) };
  let n = 0;
  const id = () => `n${++n}`;
  const r = importar(exportarLivro(livro, d, T0), T0);
  assert.ok(r.tipo === 'livro');
  const importado = juntarLivro(d, r, id);
  const duplicado = { ...d, ...copiarConteudo(d, 'L', 'D', id, T0 + 5), livros: [...d.livros, { ...livro, id: 'D' }] };
  for (const [x, dono] of [[importado, importado.livros[0].id], [duplicado, 'D']] as const) {
    const de = (nome: string) => x.fichas.find((y) => y.livroId === dono && y.nome === nome)!.id;
    const [um, dois] = x.capitulos.filter((c) => c.livroId === dono);
    assert.deepEqual(um.conteudo, doc([ref(de('Ira'), 'personagem', 'Ira'), t(' viu Zé do Bote.')], [t('E '), ref(de('Ira'), 'personagem', 'Ira'), t(' riu.')]));
    assert.deepEqual([um.fichas, dois.fichas], [[de('Farol'), de('Ira')], []]);
    assert.deepEqual(x.cenas.find((s) => s.livroId === dono)!.fichas, [de('Ira'), de('Neblina')]);
    assert.deepEqual(apareceEm(x, x.fichas.find((y) => y.id === de('Farol'))!).map(nomeLugar), ['Cap. 1 · um', 'Cap. 2 · dois']);
    assert.deepEqual(x.capitulos.slice(0, 2), d.capitulos, 'o original não muda');
    // as fichas novas existem no livro novo: reabrir o app não solta nada
    assert.deepEqual(normalize(x, T0).capitulos.slice(2), x.capitulos.slice(2));
  }
  assert.deepEqual([...refsDoDoc(importado.rascunhos[1].conteudo)], [[importado.fichas.find((y) => y.livroId === importado.livros[0].id)!.id, 1]]);
});

test('transferir rascunho leva as referências', () => {
  const d = exemplo();
  assert.deepEqual([...refsDoDoc(juntarDocs(d.capitulos[1].conteudo, d.rascunhos[0].conteudo, 'fim'))], [['Farol', 1], ['Ira', 1]]);
});

test('menu do "/": tipo, busca e nome para criar', () => {
  const fs = [
    f('1', 'personagem', { nome: 'Pérola' }), f('2', 'personagem', { nome: 'Iracema Duarte', categoria: 'protagonista', campos: { apelidos: 'Dona Ira, a do farol' } }), f('3', 'personagem', { nome: 'Velha', excluidoEm: T0 }),
    f('4', 'local', { nome: 'Farol de Ilhéu Torto' }), f('5', 'local', { nome: 'Cais Velho' }), f('6', 'clima', { nome: 'Neblina' }), { ...f('7', 'clima', { nome: 'De outro livro' }), livroId: 'M' },
  ];
  const op = (q: string, tipo: Ficha['tipo'] | null = null) => { const o = opcoesBarra(fs, 'L', q, tipo); return [o.tipo, ids(o.itens), o.criar]; };
  assert.deepEqual(op(''), ['personagem', ['2', '1'], '']);
  assert.deepEqual(op('', 'clima'), ['clima', ['6'], '']);
  assert.deepEqual(op('loc'), ['local', ['5', '4'], ''], 'escolhe o tipo');
  assert.deepEqual(op('per'), ['personagem', ['1', '2'], ''], 'quem combina vem na frente');
  assert.deepEqual(op('local farol'), ['local', ['4'], 'farol']);
  assert.deepEqual(op('ilheu'), ['local', ['4'], 'ilheu'], 'procura nos outros tipos');
  assert.deepEqual(op('farol'), ['personagem', ['2'], 'farol'], 'apelido');
  assert.deepEqual(op('farol', 'local'), ['local', ['4'], 'farol']);
  assert.deepEqual(op('velho'), ['local', ['5'], 'velho']);
  assert.deepEqual(op('Tomé Aragão'), ['personagem', [], 'Tomé Aragão']);
  assert.deepEqual(op('Tomé', 'local'), ['local', [], 'Tomé']);
  assert.deepEqual(op('iracema d'), ['personagem', ['2'], 'iracema d']);
});

test('objeto e evento citados: "/" escolhe, a referência guarda o tipo, "Aparece em" conta', () => {
  const fs = [f('1', 'personagem', { nome: 'Lia' }), f('2', 'objeto', { nome: 'Caderno de Iracema' }), f('3', 'evento', { nome: 'Naufrágio de 1958' })];
  const op = (q: string) => { const o = opcoesBarra(fs, 'L', q); return [o.tipo, ids(o.itens), o.criar]; };
  assert.deepEqual(op('obj'), ['objeto', ['2'], '']);
  assert.deepEqual(op('eve'), ['evento', ['3'], '']);
  assert.deepEqual(op('naufragio'), ['evento', ['3'], 'naufragio']);
  assert.deepEqual(op('evento Festa do sal'), ['evento', [], 'Festa do sal']);
  const d = normalize({ livros: [livro], fichas: fs, capitulos: [cap('um', 1, doc([ref('2', 'objeto', 'velho'), t(' e '), ref('3', 'evento'), t(' e '), ref('3', 'xpto')]))] }, T0);
  assert.deepEqual(d.capitulos[0].conteudo, doc([ref('2', 'objeto', 'Caderno de Iracema'), t(' e '), ref('3', 'evento', 'Naufrágio de 1958'), t(' e '), ref('3', 'evento', 'Naufrágio de 1958')]));
  assert.deepEqual(apareceEm(d, d.fichas[2]).map((l) => l.vezes), [2]);
  assert.deepEqual(resumoFicha(f('n', 'evento', { campos: { depois: 'a vila se cala', quando: '1958' } })), [['Quando', '1958'], ['O que muda depois', 'a vila se cala']]);
});

test('resumo da ficha: só o preenchido, até 5', () => {
  assert.deepEqual(resumoFicha(f('a', 'personagem', { campos: { medos: 'o mar', idade: ' 64 ', olhos: ' ' } })), [['Idade', '64'], ['Medos', 'o mar']]);
  assert.deepEqual(resumoFicha(f('a', 'clima')), []);
});
