/** Regras do editor que mexem no documento, sem tela: busca, trocar todos e mover o parágrafo. */
import type { Node as PMNode } from '@tiptap/pm/model';
import type { EditorState, Transaction } from '@tiptap/pm/state';
import { encontrar } from './busca.ts';

export interface Achado { from: number; to: number }

/** Onde o termo aparece no documento. `exato` diferencia maiúsculas e acentos (é o que o "Trocar todos" usa). */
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
