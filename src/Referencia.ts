/** Nó `ref` do editor: a ficha citada com "/". Guarda o id; o nome vem da ficha (regras em refsDoc.ts). */
import { mergeAttributes, Node } from '@tiptap/core';
import { Fragment, Slice } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import type { Doc } from './data.ts';
import { conferirRefs, type MapaFichas } from './refsDoc.ts';

const interno = (d: unknown) => ({ default: d, rendered: false });

export const Referencia = Node.create<{ /** Fichas deste livro, como estão agora. */ fichas: () => MapaFichas }>({
  name: 'ref',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: false,
  addOptions() {
    return { fichas: () => new Map() };
  },
  addAttributes() {
    return { id: interno(''), tipo: interno('personagem'), nome: interno('') };
  },
  parseHTML() {
    return [{ tag: 'span[data-ref]', getAttrs: (el) => ({ id: el.dataset.ref, tipo: el.dataset.tipo, nome: el.textContent ?? '' }) }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'ref', 'data-ref': node.attrs.id, 'data-tipo': node.attrs.tipo }), node.attrs.nome];
  },
  renderText: ({ node }) => node.attrs.nome,
  addKeyboardShortcuts() {
    // Apagar logo depois da referência tira ela inteira (sem depender do teclado do celular).
    return {
      Backspace: () => this.editor.commands.command(({ state, tr }) => {
        const { $from, empty } = state.selection;
        const antes = $from.nodeBefore;
        if (!empty || antes?.type.name !== this.name) return false;
        tr.delete($from.pos - antes.nodeSize, $from.pos);
        return true;
      }),
    };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          // Texto colado de outro livro: a ficha não existe aqui, então vira texto comum.
          transformPasted: (slice, view) => {
            const json = slice.content.toJSON() as Doc[] | null;
            if (!json) return slice;
            const antes: Doc = { type: 'doc', content: json };
            const doc = conferirRefs(antes, this.options.fichas());
            return doc === antes ? slice : new Slice(Fragment.fromJSON(view.state.schema, doc.content), slice.openStart, slice.openEnd);
          },
        },
      }),
    ];
  },
});
