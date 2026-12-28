import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Schema, type Node as PMNode } from '@tiptap/pm/model';
import { EditorState, NodeSelection, TextSelection } from '@tiptap/pm/state';
import { achar, barraNoCursor, colarPontuacao, escreverDepois, imagemMarcada, letrasAntes, marcarAoLado, moverBloco, mudarImagem, porBarra, porImagem, posDaLetra, refsCom, soltarImagem, tirarImagem, trocarPorRef, trocarTodos } from './textoEditor.ts';
import { textoDoc } from './ideias.ts';

const s = new Schema({
  nodes: {
    doc: { content: 'block+' }, text: { inline: true },
    paragraph: { group: 'block', content: '(text | ref)*' },
    ref: { inline: true, atom: true, selectable: false, attrs: { id: { default: '' }, tipo: { default: 'personagem' }, nome: { default: '' } }, leafText: (n) => n.attrs.nome },
    blockquote: { group: 'block', content: 'block+' },
    bulletList: { group: 'block', content: 'listItem+' },
    listItem: { content: 'paragraph block*' },
    imagem: { group: 'block', atom: true, attrs: { id: { default: '' }, tamanho: { default: 'media' }, legenda: { default: '' } } },
  },
  marks: { italic: {} },
});
const p = (t: string) => s.node('paragraph', null, t ? [s.text(t)] : []);
const li = (...c: PMNode[]) => s.node('listItem', null, c);
const ul = (...c: PMNode[]) => s.node('bulletList', null, c);
const doc = (...c: PMNode[]) => s.node('doc', null, c);
/** Estado com o cursor (ou seleção) no texto dado. */
function em(d: PMNode, de: string, ate = de) {
  const pos = (t: string) => achar(d, t, true)[0].from;
  return EditorState.create({ doc: d, selection: TextSelection.create(d, pos(de), pos(ate)) });
}
const ver = (d: PMNode): string => d.isTextblock ? d.textContent : `${d.type.name === 'doc' ? '' : d.type.name[0]}(${d.content.content.map(ver).join(' ')})`;
const move = (d: PMNode, dir: -1 | 1, de: string, ate?: string) => {
  const tr = moverBloco(em(d, de, ate), dir);
  tr?.doc.check();
  return tr && ver(tr.doc);
};

test('mover: sobe e desce o parágrafo, com o cursor junto', () => {
  const d = doc(p('a'), p('b'), p('c'));
  assert.equal(move(d, -1, 'b'), '(b a c)');
  assert.equal(move(d, 1, 'b'), '(a c b)');
  assert.equal(move(d, -1, 'a'), null, 'já é o primeiro');
  assert.equal(move(d, 1, 'c'), null, 'já é o último');
  assert.equal(move(d, -1, 'b', 'c'), '(b c a)', 'vários selecionados');
  const tr = moverBloco(em(d, 'b'), 1)!;
  assert.equal(tr.selection.$from.parent.textContent, 'b');
});

test('mover: item anda na lista; na ponta, a lista inteira anda', () => {
  const d = doc(p('x'), ul(li(p('a')), li(p('b'), ul(li(p('b1'))))), p('y'));
  assert.equal(move(d, -1, 'b'), '(x b(l(b b(l(b1))) l(a)) y)');
  assert.equal(move(d, -1, 'a'), '(b(l(a) l(b b(l(b1)))) x y)');
  assert.equal(move(doc(s.node('blockquote', null, [p('q')]), p('z')), 1, 'q'), '(z b(q))');
});

test('trocar todos: só o que é igual ao digitado, de uma vez, e mantém o itálico', () => {
  const it = s.node('paragraph', null, [s.text('Vi '), s.text('Ana', [s.mark('italic')]), s.text(' na semana.')]);
  const d = doc(it, p('Ana e ana'));
  assert.equal(achar(d, 'ana').length, 4, 'a busca não diferencia maiúsculas');
  const st = EditorState.create({ doc: d });
  const tr = trocarTodos(st.tr, achar(d, 'Ana', true), 'Ana Clara');
  assert.equal(ver(tr.doc), '(Vi Ana Clara na semana. Ana Clara e ana)');
  assert.ok(tr.doc.rangeHasMark(4, 13, s.marks.italic));
  assert.equal(achar(doc(p('Estação')), 'estacao').length, 1);
  assert.equal(achar(doc(p('Estação')), 'estacao', true).length, 0);
});

test('checklist vira texto simples com a marca de feito', () => {
  const item = (t: string, checked: boolean) => ({ type: 'taskItem', attrs: { checked }, content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] });
  assert.equal(textoDoc({ type: 'doc', content: [{ type: 'taskList', content: [item('Rever', false), item('Cortar', true)] }] }), '☐ Rever\n☑ Cortar');
});

/* ---------- comando "/" ---------- */
const lia = s.node('ref', { id: 'lia', tipo: 'personagem', nome: 'Lia' });
const px = (...c: (string | PMNode)[]) => s.node('paragraph', null, c.map((x) => (typeof x === 'string' ? s.text(x) : x)));
/** Estado com o cursor (ou seleção) em posições do parágrafo único. */
const cur = (par: PMNode, a = par.content.size, b = a) => { const d = doc(par); return EditorState.create({ doc: d, selection: TextSelection.create(d, a + 1, b + 1) }); };
const digitou = (t: string) => barraNoCursor(cur(px(t)))?.q ?? null;

test('"/": abre no começo de uma palavra, com nome de até 5 palavras', () => {
  assert.deepEqual(['/', 'Oi /', '— /ira', '(/ira', '“/Zé do B', '/farol de ilhéu torto', '/Iracema '].map(digitou), ['', '', 'ira', 'ira', 'Zé do B', 'farol de ilhéu torto', 'Iracema ']);
  assert.deepEqual(['e/ou', '24/7', 'http://x', '/ ', '/a  b', '/um dois tres quatro cinco seis', '/ira, ela', 'nada'].map(digitou), Array(8).fill(null));
  assert.deepEqual(barraNoCursor(cur(px(lia, ' e /to'))), { from: 5, to: 8, q: 'to' }, 'posição certa com referência antes');
  assert.equal(barraNoCursor(cur(px('/ira'), 1, 3)), null, 'com seleção não abre');
});

test('"/": vira referência com espaço, sem dobrar espaço nem separar da pontuação', () => {
  const ref = { id: 'farol', tipo: 'local' as const, nome: 'Farol' };
  const faz = (par: PMNode, fim?: number) => {
    const e = cur(par, fim);
    const tr = trocarPorRef(e, barraNoCursor(e)!, ref);
    tr.doc.check();
    return [tr.doc.textContent, tr.selection.from - 1];
  };
  assert.deepEqual(faz(px('No /far')), ['No Farol ', 5]);
  assert.deepEqual(faz(px('No /far, ela'), 7), ['No Farol, ela', 4]);
  assert.deepEqual(faz(px('No /far ela'), 7), ['No Farol ela', 4]);
  const it = doc(s.node('paragraph', null, [s.text('/far', [s.mark('italic')])]));
  const e = EditorState.create({ doc: it, selection: TextSelection.create(it, 5) });
  assert.equal(trocarPorRef(e, barraNoCursor(e)!, ref).doc.firstChild!.firstChild!.marks.length, 1, 'mantém o itálico');
});

test('botão "/": respeita a palavra anterior e aproveita o nome selecionado', () => {
  const faz = (par: PMNode, a?: number, b?: number) => { const e = cur(par, a, b); const tr = porBarra(e); return [tr.doc.textContent, barraNoCursor(e.apply(tr))?.q]; };
  assert.deepEqual(faz(px('Oi')), ['Oi /', '']);
  assert.deepEqual(faz(px('Oi ')), ['Oi /', '']);
  assert.deepEqual(faz(px()), ['/', '']);
  assert.deepEqual(faz(px('viu Iracema ali'), 4, 12), ['viu /Iracema ali', 'Iracema'], 'com o espaço do duplo toque');
  assert.deepEqual(faz(px('viu Ana, Bia'), 4, 12), ['viu Ana, Bia /', ''], 'trecho que não é nome não é apagado');
  assert.deepEqual(faz(px('Mariana'), 4, 7), ['Mariana /', ''], 'pedaço de palavra');
});

test('pontuação depois da referência cola no nome', () => {
  const cola = (par: PMNode, t: string) => { const e = cur(par); return colarPontuacao(e, e.selection.from, e.selection.to, t)?.doc.textContent ?? null; };
  assert.equal(cola(px(lia, ' '), ','), 'Lia,');
  assert.equal(cola(px('E ', lia, ' '), '?'), 'E Lia?');
  assert.equal(cola(px(lia, ' '), ' '), 'Lia ', 'espaço por hábito não duplica');
  assert.deepEqual([cola(px(lia, ' '), 'e'), cola(px(lia, ' '), '—'), cola(px('Lia '), ','), cola(px(lia, ' e '), ','), cola(px(lia), ',')], Array(5).fill(null));
});

test('busca acha o nome da referência; trocar todos não mexe nela', () => {
  const d = doc(px('Lia viu ', lia, '.'));
  assert.deepEqual(achar(d, 'lia'), [{ from: 1, to: 4 }, { from: 9, to: 10 }]);
  assert.deepEqual(achar(d, 'viu lia.'), [{ from: 5, to: 11 }], 'atravessando a referência');
  assert.deepEqual(achar(d, 'Lia', true), [{ from: 1, to: 4 }]);
  assert.deepEqual([refsCom(d, 'Lia'), refsCom(d, 'lia'), refsCom(d, '')], [1, 0, 0]);
});

test('leitor e editor: a letra N do texto corrido cai no mesmo lugar, ida e volta', () => {
  const lia = s.node('ref', { id: 'f1', nome: 'Lia' });
  const d = doc(p('Abre.'), p(''), s.node('paragraph', null, [s.text('A '), lia, s.text(' veio.')]), ul(li(p('um')), li(p('dois'))));
  const corrido = 'Abre.A Lia veio.umdois';
  for (const alvo of ['Abre', 'A Lia', ' veio', 'um', 'dois']) {
    const n = corrido.indexOf(alvo), pos = posDaLetra(d, n);
    assert.equal(letrasAntes(d, pos), n, alvo);
    if (alvo !== 'A Lia') assert.equal(d.textBetween(pos, pos + alvo.length), alvo);
  }
  // no meio do nome citado, vale o nome
  assert.equal(posDaLetra(d, corrido.indexOf('ia')), posDaLetra(d, corrido.indexOf('Lia')));
  assert.equal(posDaLetra(d, 999), 0);
  assert.equal(posDaLetra(doc(p('')), 0), 0);
});

/* ---------- imagem no texto ---------- */
const img = (id: string) => s.node('imagem', { id });
const mar = { id: 'mar', tamanho: 'media' as const, legenda: 'As linhas na areia' };
/** Os blocos em uma linha: a imagem aparece como [id]. */
const linha = (d: PMNode) => d.content.content.map((n) => (n.type.name === 'imagem' ? `[${n.attrs.id}]` : ver(n))).join('|');
const naLetra = (d: PMNode, t: string, mais = 0) => { const pos = achar(d, t, true)[0].from + mais; return EditorState.create({ doc: d, selection: TextSelection.create(d, pos) }); };
const marcada = (d: PMNode, id: string) => { let onde = -1; d.descendants((n, pos) => { if (n.attrs.id === id) onde = pos; }); return EditorState.create({ doc: d, selection: NodeSelection.create(d, onde) }); };

test('imagem no texto: entra onde está o cursor e fica selecionada', () => {
  const d = doc(p('Um dois'), p(''), p('Três'));
  const por = (st: EditorState, pos?: number) => { const tr = porImagem(st, mar, pos), novo = st.apply(tr); novo.doc.check(); assert.notEqual(imagemMarcada(novo), null); return linha(novo.doc); };
  assert.equal(por(naLetra(d, 'Um')), '[mar]|Um dois||Três');
  assert.equal(por(naLetra(d, 'dois', 4)), 'Um dois|[mar]||Três');
  assert.equal(por(naLetra(d, 'dois')), 'Um |[mar]|dois||Três');
  // o parágrafo vazio dá o lugar
  assert.equal(por(EditorState.create({ doc: d, selection: TextSelection.create(d, 10) })), 'Um dois|[mar]|Três');
  // o que estava selecionado continua no texto
  assert.equal(por(em(d, 'Um', 'dois')), 'Um |[mar]|dois||Três');
  // com outra imagem selecionada, entra depois dela; posição velha demais vira o fim
  assert.equal(por(marcada(doc(img('a'), p('Fim')), 'a')), '[a]|[mar]|Fim');
  assert.equal(por(naLetra(d, 'Um'), 999), 'Um dois||Três|[mar]');
  assert.equal(por(EditorState.create({ doc: doc(p('')) })), '[mar]');
});

test('imagem no texto: numa lista ou citação, entra depois dela inteira', () => {
  const d = doc(ul(li(p('Um')), li(p('Dois'))), s.node('blockquote', null, [p('Fala'), p('Fim')]), p('X'));
  const depois = (t: string) => { const st = naLetra(d, t); return st.apply(porImagem(st, mar)).doc.content.content.map((n) => n.type.name); };
  assert.deepEqual(depois('Um'), ['bulletList', 'imagem', 'blockquote', 'paragraph']);
  assert.deepEqual(depois('Fala'), ['bulletList', 'blockquote', 'imagem', 'paragraph']);
});

test('imagem no texto: mudar tamanho e legenda deixa ela selecionada; tirar leva o cursor ao texto', () => {
  const d = doc(p('Um'), img('a'), img('b'), p('Dois')), st = marcada(d, 'a');
  const m = st.apply(mudarImagem(st, 4, { tamanho: 'inteira', legenda: 'Oi' }));
  assert.equal(imagemMarcada(m), 4);
  assert.deepEqual({ ...m.doc.nodeAt(4)!.attrs }, { id: 'a', tamanho: 'inteira', legenda: 'Oi' });
  const t = st.apply(tirarImagem(st, 4));
  assert.equal(linha(t.doc), 'Um|[b]|Dois');
  assert.ok(t.selection instanceof TextSelection);
  // única coisa dentro de uma citação: o documento continua válido
  const c = marcada(doc(s.node('blockquote', null, [img('a')])), 'a');
  c.apply(tirarImagem(c, 1)).doc.check();
  assert.equal(soltarImagem(naLetra(d, 'Um')), null);
  const solta = st.apply(soltarImagem(st)!);
  assert.equal(solta.selection.$from.parent.textContent, 'Dois');
});

test('imagem no texto: digitar com ela selecionada não a apaga', () => {
  const d = doc(p('Um'), img('a'), p('Dois')), st = marcada(d, 'a');
  const e = st.apply(escreverDepois(st, 'x')!);
  assert.equal(linha(e.doc), 'Um|[a]|x|Dois');
  assert.equal(e.selection.$from.parent.textContent, 'x');
  assert.equal(e.selection.$from.parentOffset, 1);
  const v = marcada(doc(img('a'), p('')), 'a');
  assert.equal(linha(v.apply(escreverDepois(v, '— ')!).doc), '[a]|— ');
  assert.equal(escreverDepois(naLetra(d, 'Um'), 'x'), null);
});

test('imagem no texto: apagar encostado nela só seleciona', () => {
  const d = doc(p('Um'), img('a'), p('Dois'));
  const antes = naLetra(d, 'Dois'), depois = naLetra(d, 'Um', 2);
  for (const [st, dir] of [[antes, -1], [depois, 1]] as const) {
    const n = st.apply(marcarAoLado(st, dir)!);
    assert.equal(linha(n.doc), 'Um|[a]|Dois');
    assert.equal(imagemMarcada(n), 4);
  }
  assert.equal(marcarAoLado(naLetra(d, 'Dois', 1), -1), null);
  assert.equal(marcarAoLado(depois, -1), null);
  assert.equal(marcarAoLado(naLetra(doc(p('Um'), p('Dois')), 'Dois'), -1), null);
  // o parágrafo vazio encostado sai, menos o último do texto
  const vazio = (d2: PMNode, pos: number, dir: -1 | 1) => { const st = EditorState.create({ doc: d2, selection: TextSelection.create(d2, pos) }), n = st.apply(marcarAoLado(st, dir)!); assert.notEqual(imagemMarcada(n), null); return linha(n.doc); };
  assert.equal(vazio(doc(img('a'), p(''), p('Fim')), 2, -1), '[a]|Fim');
  assert.equal(vazio(doc(p(''), img('a'), p('Fim')), 1, 1), '[a]|Fim');
  assert.equal(vazio(doc(img('a'), p('')), 2, -1), '[a]|');
});

test('imagem no texto: sobe e desce como um parágrafo', () => {
  const st = marcada(doc(p('Um'), img('a'), p('Dois')), 'a');
  const sobe = st.apply(moverBloco(st, -1)!), desce = st.apply(moverBloco(st, 1)!);
  assert.equal(linha(sobe.doc), '[a]|Um|Dois');
  assert.equal(linha(desce.doc), 'Um|Dois|[a]');
  assert.equal(imagemMarcada(sobe), 0);
  assert.equal(imagemMarcada(desce), 10);
});

test('imagem no texto: vale uma letra na conta do leitor, ida e volta', () => {
  const d = doc(p('Um'), img('a'), p('Dois'));
  assert.equal(posDaLetra(d, 2), 4);
  assert.equal(posDaLetra(d, 3), 6);
  assert.equal(letrasAntes(d, 4), 2);
  assert.equal(letrasAntes(d, 6), 3);
  assert.equal(textoDoc(d.toJSON()), 'Um\nDois');
});
