import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Schema, type Node as PMNode } from '@tiptap/pm/model';
import { EditorState, TextSelection } from '@tiptap/pm/state';
import { achar, moverBloco, trocarTodos } from './textoEditor.ts';
import { textoDoc } from './ideias.ts';

const s = new Schema({
  nodes: {
    doc: { content: 'block+' }, text: { inline: true },
    paragraph: { group: 'block', content: 'text*' },
    blockquote: { group: 'block', content: 'block+' },
    bulletList: { group: 'block', content: 'listItem+' },
    listItem: { content: 'paragraph block*' },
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
