/** Regras do editor que mexem no documento, sem tela: busca, trocar todos, mover o parágrafo, o "/" e a imagem no texto. */
import type { Node as PMNode } from '@tiptap/pm/model';
import { NodeSelection, Selection, TextSelection, type EditorState, type Transaction } from '@tiptap/pm/state';
import { encontrar } from './busca.ts';
import type { NoImagem } from './imagensDoc.ts';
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

/** Posição da imagem marcada, ou null. */
export const imagemMarcada = (state: EditorState): number | null => (state.selection instanceof NodeSelection && state.selection.node.type.name === 'imagem' ? state.selection.from : null);

/** Desmarca a imagem: o cursor vai para o texto logo depois dela (ou o de antes, se não houver). */
export function soltarImagem(state: EditorState): Transaction {
  const $p = state.doc.resolve(state.selection.to);
  return state.tr.setSelection(Selection.findFrom($p, 1, true) ?? Selection.findFrom($p, -1, true) ?? Selection.near($p));
}

/**
 * Põe a imagem entre dois parágrafos, sem cortar frase nenhuma, e deixa ela marcada: no lugar do parágrafo vazio do cursor,
 * antes do bloco (se o cursor está no começo dele) ou depois. Sempre sobra um parágrafo para continuar escrevendo.
 */
export function porImagem(state: EditorState, imagem: NoImagem): Transaction {
  const { $from, $to, empty } = state.selection, { imagem: tipo, paragraph } = state.schema.nodes, tr = state.tr;
  let de = $to.pos, ate = de;
  // com outra imagem marcada, o cursor não está em bloco nenhum: entra depois dela
  if ($to.depth) {
    const bloco = $to.node(1), ini = $to.before(1);
    de = ate = $to.after(1);
    if (bloco.type === paragraph && !bloco.content.size) de = ini;
    else if (empty && $from.pos - ini === $from.depth) de = ate = ini;
  }
  const ultima = ate === state.doc.content.size;
  tr.replaceWith(de, ate, ultima ? [tipo.create(imagem), paragraph.create()] : tipo.create(imagem));
  return tr.setSelection(NodeSelection.create(tr.doc, de));
}

/** Digitar ou colar com a imagem marcada escreve depois dela, num parágrafo só para isso (o editor trocaria a imagem pelo texto). Null se não for o caso. */
export function digitarDepois(state: EditorState, texto = ''): Transaction | null {
  if (imagemMarcada(state) === null) return null;
  const { to } = state.selection, viz = state.doc.nodeAt(to), { paragraph } = state.schema.nodes, tr = state.tr;
  if (viz?.type !== paragraph || viz.content.size) tr.insert(to, paragraph.create());
  if (texto) tr.insertText(texto, to + 1);
  return tr.setSelection(TextSelection.create(tr.doc, to + 1 + texto.length));
}

/** Apagar com o cursor encostado na imagem (`dir`: antes ou depois dele) só marca ela; apagar de novo é que tira. Null se não for o caso. */
export function marcarVizinha(state: EditorState, dir: -1 | 1): Transaction | null {
  const { $from, empty } = state.selection;
  if (!empty || $from.depth !== 1 || !$from.parent.content.size || $from.parentOffset !== (dir < 0 ? 0 : $from.parent.content.size)) return null;
  const pos = dir < 0 ? $from.before() : $from.after(), viz = dir < 0 ? state.doc.resolve(pos).nodeBefore : state.doc.resolve(pos).nodeAfter;
  return viz?.type.name === 'imagem' ? state.tr.setSelection(NodeSelection.create(state.doc, dir < 0 ? pos - viz.nodeSize : pos)) : null;
}

/* ---------- lugar no texto ---------- */

/** Quantas letras um pedaço vale no texto corrido do leitor: o nome da ficha citada conta inteiro, e uma imagem conta 1. */
const letras = (no: PMNode) => (no.isText ? no.text!.length : no.type.name === 'ref' ? String(no.attrs.nome).length : no.type.name === 'imagem' ? 1 : 0);

/** O leitor conta letras do texto corrido. Posição no editor da letra `n`. */
export function posDaLetra(doc: PMNode, n: number): number {
  let falta = n, onde = -1;
  doc.descendants((no, pos) => {
    if (onde >= 0) return false;
    const t = letras(no);
    if (t > falta) onde = no.isText ? pos + falta : pos;
    falta -= t;
    return true;
  });
  return onde < 0 ? 0 : onde;
}
/** Letras antes da posição `pos` do editor (o contrário de `posDaLetra`). */
export function letrasAntes(doc: PMNode, pos: number): number {
  let n = 0;
  doc.nodesBetween(0, Math.min(pos, doc.content.size), (no, p) => { n += no.isText ? Math.min(letras(no), pos - p) : letras(no); });
  return n;
}
