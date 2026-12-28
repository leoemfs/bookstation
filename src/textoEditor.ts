/** Regras do editor que mexem no documento, sem tela: busca, trocar todos, mover o parágrafo, o "/" e a imagem no texto. */
import type { Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, Selection, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { encontrar } from './busca.ts';
import type { ImagemTexto } from './imagens.ts';
import type { Ref } from './refsDoc.ts';

export interface Achado { from: number; to: number }

/**
 * Onde o termo aparece no documento. `exato` diferencia maiúsculas e acentos (é o que o "Trocar todos" usa).
 * O nome das referências também é achado, menos no `exato`: ele não se troca no texto, só na ficha.
 */
export function achar(doc: PMNode, termo: string, exato = false): Achado[] {
  const out: Achado[] = [];
  if (!termo.trim()) return out;
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    let txt = '';
    const mapa: number[] = [];
    node.forEach((filho, off) => {
      if (filho.isText && filho.text) {
        for (let i = 0; i < filho.text.length; i++) mapa.push(pos + 1 + off + i);
        txt += filho.text;
      } else if (filho.type.name === 'ref' && !exato) {
        const nome = String(filho.attrs.nome);
        for (let i = 0; i < nome.length; i++) mapa.push(pos + 1 + off);
        txt += nome;
      } else {
        mapa.push(pos + 1 + off);
        txt += '￼';
      }
    });
    for (const [a, b] of encontrar(txt, termo, exato)) out.push({ from: mapa[a], to: mapa[b - 1] + 1 });
    return false;
  });
  return out;
}

/** Troca todos os achados de uma vez (um desfazer só). De trás para a frente, para as posições continuarem valendo. */
export function trocarTodos(tr: Transaction, achados: Achado[], por: string): Transaction {
  for (const a of [...achados].reverse()) tr.insertText(por, a.from, a.to);
  return tr;
}

/**
 * Sobe (-1) ou desce (+1) o parágrafo do cursor (ou os selecionados). Devolve null se não há para onde ir.
 * Numa lista, move o item; no começo ou fim da lista ou citação, move o bloco inteiro.
 * Quem muda de lugar é o vizinho: assim o cursor fica onde estava no texto.
 */
export function moverBloco(state: EditorState, dir: -1 | 1): Transaction | null {
  const { $from, $to } = state.selection;
  for (let d = $from.sharedDepth($to.pos); d >= 0; d--) {
    const pai = $from.node(d);
    // Dentro do item de lista, o parágrafo precisa continuar em primeiro: move o item, não o parágrafo.
    if (pai.isTextblock || pai.type.name === 'listItem' || pai.type.name === 'taskItem') continue;
    const i = $from.index(d), fim = $to.indexAfter(d);
    const viz = dir < 0 ? (i > 0 ? pai.child(i - 1) : null) : fim < pai.childCount ? pai.child(fim) : null;
    if (!viz) continue;
    const a = $from.posAtIndex(i, d), b = $from.posAtIndex(fim, d);
    return dir < 0
      ? state.tr.insert(b, viz).delete(a - viz.nodeSize, a)
      : state.tr.delete(b, b + viz.nodeSize).insert(a, viz);
  }
  return null;
}

/** Quantas referências têm o termo no nome (o "Trocar todos" não mexe nelas). */
export function refsCom(doc: PMNode, termo: string): number {
  let n = 0;
  if (termo.trim()) doc.descendants((node) => { if (node.type.name === 'ref' && encontrar(String(node.attrs.nome), termo, true).length) n++; });
  return n;
}

/* ---------- comando "/" ---------- */
export interface Barra { from: number; to: number; /** O que foi digitado depois da "/". */ q: string }

/** Uma palavra (ou nome de até 5 palavras) que pode vir depois da "/". */
const NOME = String.raw`[\p{L}\p{N}][\p{L}\p{N}'’.-]*(?: [\p{L}\p{N}'’.-]+){0,4} ?`;
const ABRE = String.raw`[\s(\[“‘"'—–-]`;
const COMANDO = new RegExp(`(?:^|${ABRE})/(${NOME})?$`, 'u');
const SO_NOME = new RegExp(`^${NOME}$`, 'u');

/** A "/" que está sendo digitada antes do cursor, ou null. Só vale no começo de uma palavra ("e/ou" e "24/7" não abrem nada). */
export function barraNoCursor(state: EditorState): Barra | null {
  const { $from, empty } = state.selection;
  if (!empty || !$from.parent.isTextblock) return null;
  const m = COMANDO.exec($from.parent.textBetween(Math.max(0, $from.parentOffset - 60), $from.parentOffset, undefined, '￼'));
  if (!m) return null;
  const q = m[1] ?? '';
  return { from: $from.pos - q.length - 1, to: $from.pos, q };
}

/** Botão "/": põe a barra no cursor. Com um nome selecionado, ele vira a busca (dá para citar o que já estava escrito). */
export function porBarra(state: EditorState): Transaction {
  const { $from, $to, from, to } = state.selection;
  const antes = $from.parent.textBetween(Math.max(0, $from.parentOffset - 1), $from.parentOffset, undefined, '￼');
  const livre = !antes || new RegExp(ABRE).test(antes);
  const escolhido = $from.sameParent($to) ? $from.parent.textBetween($from.parentOffset, $to.parentOffset, undefined, '￼') : '';
  if (livre && SO_NOME.test(escolhido.trim())) {
    // o duplo toque costuma pegar o espaço do fim: ele fica fora
    const fim = to - (escolhido.length - escolhido.trimEnd().length);
    if (escolhido === escolhido.trimStart()) {
      const tr = state.tr.insertText('/', from);
      return tr.setSelection(TextSelection.create(tr.doc, fim + 1));
    }
  }
  const tr = state.tr.setSelection(Selection.near($to));
  const fimAntes = to === from ? livre : /^$|\s$/.test($to.parent.textBetween(Math.max(0, $to.parentOffset - 1), $to.parentOffset, undefined, '￼'));
  return tr.insertText(fimAntes ? '/' : ' /');
}

/** Troca a "/busca" pela referência, com um espaço depois (se já não houver espaço ou pontuação). */
export function trocarPorRef(state: EditorState, onde: { from: number; to: number }, ref: Ref): Transaction {
  const $to = state.doc.resolve(onde.to);
  const marcas = $to.marks();
  const depois = $to.parent.textBetween($to.parentOffset, Math.min($to.parent.content.size, $to.parentOffset + 1), undefined, '￼');
  const no = state.schema.nodes.ref.create({ ...ref }, null, marcas);
  const espaco = !/^[\s.,;:!?…)\]”’"]/.test(depois);
  const tr = state.tr.replaceWith(onde.from, onde.to, espaco ? [no, state.schema.text(' ', marcas)] : no);
  return tr.setSelection(TextSelection.create(tr.doc, onde.from + (espaco ? 2 : 1)));
}

/** Logo depois do espaço que veio com a referência: a pontuação cola no nome ("Lia ," vira "Lia,") e outro espaço não duplica. Null se não for o caso. */
export function colarPontuacao(state: EditorState, from: number, to: number, texto: string): Transaction | null {
  if (from !== to || !/^[ .,;:!?…)\]”’]$/.test(texto)) return null;
  const $p = state.doc.resolve(from);
  const i = $p.parentOffset;
  if (i < 2 || $p.parent.textBetween(i - 1, i, undefined, '￼') !== ' ' || $p.parent.childBefore(i - 1).node?.type.name !== 'ref') return null;
  return state.tr.insertText(texto, from - 1, to);
}

/* ---------- imagem no texto ---------- */

/** Onde está a imagem selecionada, ou null. */
export function imagemMarcada({ selection: s }: EditorState): number | null {
  return s instanceof NodeSelection && s.node.type.name === 'imagem' ? s.from : null;
}

/**
 * Põe a imagem onde está o cursor e deixa ela selecionada. No meio de um parágrafo, ele se divide; um parágrafo vazio dá o lugar a ela.
 * Numa lista ou citação, ela entra depois da lista inteira. O que estava selecionado continua no texto.
 */
export function porImagem(state: EditorState, imagem: ImagemTexto, pos = state.selection.to): Transaction {
  const no = state.schema.nodes.imagem.create({ ...imagem });
  const $p = state.doc.resolve(Math.max(0, Math.min(pos, state.doc.content.size)));
  const tr = state.tr;
  let de = $p.pos, ate = de;
  if ($p.depth) {
    const bloco = $p.node(1), ini = $p.before(1), fim = $p.after(1);
    if (bloco.isTextblock && !bloco.content.size) [de, ate] = [ini, fim];
    else if (!bloco.isTextblock || $p.parentOffset === bloco.content.size) de = ate = fim;
    else if ($p.parentOffset === 0) de = ate = ini;
    else { tr.split($p.pos); de = ate = $p.pos + 1; }
  }
  tr.replaceWith(de, ate, no);
  return tr.setSelection(NodeSelection.create(tr.doc, de));
}

/** Muda o tamanho ou a legenda da imagem em `pos`, que continua selecionada. */
export function mudarImagem(state: EditorState, pos: number, p: Partial<ImagemTexto>): Transaction {
  const tr = state.tr.setNodeMarkup(pos, undefined, { ...state.doc.nodeAt(pos)!.attrs, ...p });
  return tr.setSelection(NodeSelection.create(tr.doc, pos));
}

/** Seleção de texto mais perto de `pos` (nunca outra imagem). */
const textoPerto = (doc: PMNode, pos: number) => Selection.findFrom(doc.resolve(pos), 1, true) ?? Selection.findFrom(doc.resolve(pos), -1, true);

export function tirarImagem(state: EditorState, pos: number): Transaction {
  const tr = state.tr.delete(pos, pos + 1);
  const s = textoPerto(tr.doc, Math.min(pos, tr.doc.content.size));
  return s ? tr.setSelection(s) : tr;
}

/** Tira a seleção da imagem: o cursor vai para o texto depois dela. Null se não há imagem selecionada. */
export function soltarImagem(state: EditorState): Transaction | null {
  const s = imagemMarcada(state) === null ? null : textoPerto(state.doc, state.selection.to);
  return s && state.tr.setSelection(s);
}

/** Digitar com a imagem selecionada escreve no parágrafo depois dela (o normal do editor seria trocar a imagem pela letra). */
export function escreverDepois(state: EditorState, texto: string): Transaction | null {
  if (imagemMarcada(state) === null) return null;
  const fim = state.selection.to, seguinte = state.doc.nodeAt(fim), tr = state.tr;
  if (seguinte?.type.name !== 'paragraph' || seguinte.content.size) tr.insert(fim, state.schema.nodes.paragraph.create());
  tr.insertText(texto, fim + 1);
  return tr.setSelection(TextSelection.create(tr.doc, fim + 1 + texto.length));
}

/** Apagar encostado numa imagem (-1: a de antes; 1: a de depois) só seleciona ela; a segunda vez é que tira. Um parágrafo vazio no meio do caminho sai. */
export function marcarAoLado(state: EditorState, dir: -1 | 1): Transaction | null {
  const { $from, empty } = state.selection, pai = $from.parent;
  if (!empty || !pai.isTextblock || $from.parentOffset !== (dir < 0 ? 0 : pai.content.size)) return null;
  const borda = dir < 0 ? $from.before() : $from.after(), $b = state.doc.resolve(borda);
  const viz = dir < 0 ? $b.nodeBefore : $b.nodeAfter;
  if (viz?.type.name !== 'imagem') return null;
  const tr = state.tr;
  let onde = dir < 0 ? borda - viz.nodeSize : borda;
  if (!pai.content.size && $from.after() < state.doc.content.size) {
    tr.delete($from.before(), $from.after());
    if (dir > 0) onde = $from.before();
  }
  return tr.setSelection(NodeSelection.create(tr.doc, onde));
}

/** O leitor conta letras do texto corrido (com o nome das fichas citadas, e uma letra por imagem). Posição no editor da letra `n`. */
export function posDaLetra(doc: PMNode, n: number): number {
  let falta = n, onde = -1;
  doc.descendants((no, pos) => {
    if (onde >= 0) return false;
    const t = no.isText ? no.text!.length : no.type.name === 'ref' ? String(no.attrs.nome).length : no.type.name === 'imagem' ? 1 : 0;
    if (t > falta) onde = no.isText ? pos + falta : pos;
    falta -= t;
    return true;
  });
  return onde < 0 ? 0 : onde;
}
/** Letras antes da posição `pos` do editor (o contrário de `posDaLetra`). */
export function letrasAntes(doc: PMNode, pos: number): number {
  let n = 0;
  doc.nodesBetween(0, Math.min(pos, doc.content.size), (no, p) => { n += no.isText ? Math.min(no.text!.length, pos - p) : no.type.name === 'ref' ? String(no.attrs.nome).length : no.type.name === 'imagem' ? 1 : 0; });
  return n;
}
