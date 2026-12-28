/** Bloco `imagem` do editor (F7, prévia P11): a imagem da galeria no meio do texto. Tocar nela mostra os tamanhos, a legenda e Tirar.
 *  Regras em textoEditor.ts (mexer no texto) e imagens.ts (o que o bloco guarda). */
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Node } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer, type Editor, type NodeViewProps } from '@tiptap/react';
import { Fragment, Slice } from '@tiptap/pm/model';
import { NodeSelection, Plugin } from '@tiptap/pm/state';
import type { Doc } from './data.ts';
import { Figura, nomeImagem, proporcao } from './Figura.tsx';
import { imagemRestaurar, lerImagem, TAMANHOS_IMAGEM, trocarImagens } from './imagens.ts';
import { useApp } from './store.tsx';
import { Texto } from './Texto.tsx';
import { marcarAoLado, mudarImagem, soltarImagem, tirarImagem } from './textoEditor.ts';
import { avisar, Icon } from './ui.tsx';

/** Tela de toque: com uma imagem selecionada, o teclado fica fechado (digitar não teria onde escrever). */
export const deToque = () => matchMedia('(pointer: coarse)').matches;

function marcar(e: Editor, pos: number) {
  e.view.dispatch(e.state.tr.setSelection(NodeSelection.create(e.state.doc, pos)));
  // no computador, as teclas (setas, Delete) valem para a imagem
  if (!deToque()) e.view.focus();
}

function Vista({ node, editor, selected, getPos }: NodeViewProps) {
  const { dados, mudar } = useApp();
  const { id, tamanho, legenda } = lerImagem(node.attrs);
  const imagem = dados.imagens.find((i) => i.id === id);
  const fora = !imagem || imagem.excluidoEm !== null;
  const [abriuLegenda, setAbriuLegenda] = useState(false);
  const campo = useRef<HTMLDivElement>(null);
  const escrevendo = selected && !fora && abriuLegenda;
  useLayoutEffect(() => {
    const t = escrevendo && campo.current?.querySelector('textarea');
    if (!t) return;
    t.focus();
    t.setSelectionRange(t.value.length, t.value.length);
  }, [escrevendo]);

  const com = (fn: (pos: number) => void) => () => { const pos = getPos(); if (pos !== undefined) fn(pos); };
  const por = (p: Parameters<typeof mudarImagem>[2]) => com((pos) => editor.view.dispatch(mudarImagem(editor.state, pos, p)))();
  const tocar = com((pos) => {
    if (!selected) return marcar(editor, pos);
    const tr = soltarImagem(editor.state);
    if (tr) editor.view.dispatch(tr);
  });
  const noCampo = (ev: MouseEvent) => !!campo.current?.contains(ev.target as Element);
  const terminar = (ev: KeyboardEvent) => {
    if (ev.key !== 'Enter' && ev.key !== 'Escape') return;
    ev.preventDefault();
    ev.stopPropagation();
    setAbriuLegenda(false);
    if (!deToque()) editor.view.focus();
  };

  return (
    // o toque não leva o cursor nem abre o teclado
    <NodeViewWrapper className="bloco-img" onMouseDown={(ev: MouseEvent) => { if (!noCampo(ev)) ev.preventDefault(); }}>
      <figure className={`notexto t-${tamanho}${selected ? ' on' : ''}${fora ? ' fora' : ''}`} style={imagem && proporcao(imagem)} onClick={(ev) => { if (!noCampo(ev)) tocar(); }}>
        <div className="cx">{imagem && !fora ? <Figura imagem={imagem} inteira /> : <span className="sem"><Icon n="imagem" />{imagem ? `“${nomeImagem(imagem)}” está na lixeira` : 'Imagem não encontrada'}</span>}</div>
        {escrevendo
          ? <div className="legenda" ref={campo} onKeyDown={terminar} onBlur={() => setAbriuLegenda(false)}><Texto valor={legenda} mudar={(v) => por({ legenda: v.replace(/\n/g, ' ') })} placeholder="Escreva a legenda" rotulo="Legenda da imagem" /></div>
          : !fora && legenda.trim() && <figcaption>{legenda}</figcaption>}
      </figure>
      {selected && (
        <div className="opimg" role="group" aria-label="Imagem no texto">
          {!fora && TAMANHOS_IMAGEM.map((t) => <button type="button" key={t.v} className={tamanho === t.v ? 'on' : ''} aria-pressed={tamanho === t.v} onClick={() => por({ tamanho: t.v })}>{t.l}</button>)}
          {!fora && <button type="button" onClick={() => setAbriuLegenda(true)}>Legenda</button>}
          {imagem && fora && <button type="button" onClick={() => { mudar((d) => ({ ...d, imagens: imagemRestaurar(d.imagens, id) })); avisar('Imagem recuperada'); }}>Recuperar</button>}
          <button type="button" onClick={com((pos) => { editor.view.dispatch(tirarImagem(editor.state, pos)); avisar(imagem && !fora ? 'Saiu do texto. Continua na galeria.' : 'Saiu do texto.'); })}>Tirar</button>
        </div>
      )}
    </NodeViewWrapper>
  );
}

const interno = (d: string) => ({ default: d, rendered: false });

export const ImagemNoTexto = Node.create<{ /** A imagem é deste livro? */ existe: (id: string) => boolean }>({
  name: 'imagem',
  group: 'block',
  atom: true,
  addOptions() {
    return { existe: () => true };
  },
  addAttributes() {
    return { id: interno(''), tamanho: interno('media'), legenda: interno('') };
  },
  // só para copiar e colar dentro do app: fora dele, vai só a legenda
  parseHTML() {
    return [{ tag: 'figure[data-imagem]', getAttrs: (el) => ({ ...lerImagem({ id: el.dataset.imagem, tamanho: el.dataset.tamanho, legenda: el.querySelector('figcaption')?.textContent ?? '' }) }) }];
  },
  renderHTML({ node }) {
    return ['figure', { 'data-imagem': node.attrs.id, 'data-tamanho': node.attrs.tamanho }, ['figcaption', node.attrs.legenda]];
  },
  addNodeView() {
    return ReactNodeViewRenderer(Vista, {
      // o toque é tratado aqui em cima; ao editor chegam só as teclas e o copiar de quando a imagem está selecionada
      stopEvent: ({ event }) => !/^(key|copy|cut|paste)/.test(event.type) || (event.target instanceof Element && !!event.target.closest('textarea, button')),
    });
  },
  addKeyboardShortcuts() {
    const apagar = (dir: -1 | 1) => () => {
      const tr = marcarAoLado(this.editor.state, dir);
      if (tr) this.editor.view.dispatch(tr);
      return !!tr;
    };
    return { Backspace: apagar(-1), Delete: apagar(1) };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          // colado de outro livro: a imagem não é desta galeria, então não vem
          transformPasted: (slice, view) => {
            const content = slice.content.toJSON() as Doc[] | null;
            if (!content) return slice;
            const antes: Doc = { type: 'doc', content };
            if (content.every((n) => n.type === 'imagem' && !this.options.existe(lerImagem(n.attrs).id))) return Slice.empty;
            const doc = trocarImagens(antes, (id) => (this.options.existe(id) ? id : null));
            return doc === antes ? slice : new Slice(Fragment.fromJSON(view.state.schema, doc.content), slice.openStart, slice.openEnd);
          },
        },
      }),
    ];
  },
});
