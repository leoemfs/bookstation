/**
 * Nó `imagem` do editor (F7 parte 2, prévia P11): uma imagem da galeria entre dois parágrafos.
 * Tocar nela marca e mostra os tamanhos, a legenda e Tirar. Regras do documento em imagensDoc.ts e do cursor em textoEditor.ts.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { mergeAttributes, Node } from '@tiptap/core';
import { Fragment, Slice } from '@tiptap/pm/model';
import { NodeSelection, Plugin } from '@tiptap/pm/state';
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react';
import { Figura, nomeImagem, proporcao } from './Figura.tsx';
import { imagemRestaurar } from './imagens.ts';
import { lerImagem, TAMANHOS_IMAGEM, type NoImagem } from './imagensDoc.ts';
import { useApp } from './store.tsx';
import { Texto } from './Texto.tsx';
import { marcarVizinha, soltarImagem } from './textoEditor.ts';
import { avisar } from './ui.tsx';

const interno = (d: string) => ({ default: d, rendered: false });
/** No toque, marcar a imagem não abre o teclado: as opções aparecem no lugar dele. */
export const noToque = () => matchMedia('(pointer: coarse)').matches;

/** O documento do capítulo: os blocos de sempre e, entre eles, imagens (nunca dentro de lista ou citação). */
export const Documento = Node.create({ name: 'doc', topNode: true, content: '(block | imagem)+' });

export const ImagemTexto = Node.create<{ /** A imagem é deste livro? (A da lixeira conta: pode voltar.) */ existe: (id: string) => boolean }>({
  name: 'imagem',
  atom: true,
  selectable: true,
  draggable: false,
  addOptions() {
    return { existe: () => true };
  },
  addAttributes() {
    return { id: interno(''), tamanho: interno('media'), legenda: interno('') };
  },
  parseHTML() {
    return [{ tag: 'figure[data-imagem]', getAttrs: (el) => ({ ...lerImagem({ type: 'imagem', attrs: { id: el.dataset.imagem, tamanho: el.dataset.tamanho, legenda: el.querySelector('figcaption')?.textContent } }) }) }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ['figure', mergeAttributes(HTMLAttributes, { 'data-imagem': node.attrs.id, 'data-tamanho': node.attrs.tamanho }), ['figcaption', {}, node.attrs.legenda]];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImagemNoTexto, { stopEvent: ({ event }) => !/^dr[ao]/.test(event.type) });
  },
  addKeyboardShortcuts() {
    // Apagar encostado na imagem marca ela primeiro: só o segundo toque tira.
    const vizinha = (dir: -1 | 1) => () => {
      const { view } = this.editor, tr = marcarVizinha(view.state, dir);
      if (tr) view.dispatch(tr.scrollIntoView());
      return !!tr;
    };
    return { Backspace: vizinha(-1), 'Mod-Backspace': vizinha(-1), 'Shift-Backspace': vizinha(-1), Delete: vizinha(1), 'Mod-Delete': vizinha(1) };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          // Texto colado de outro livro: a imagem não existe aqui.
          transformPasted: (slice) => {
            const ficam = slice.content.content.filter((n) => n.type !== this.type || this.options.existe(n.attrs.id));
            if (ficam.length === slice.content.childCount) return slice;
            avisar('Imagem de outro livro não vem junto.');
            return ficam.length ? new Slice(Fragment.fromArray(ficam), slice.openStart, slice.openEnd) : Slice.empty;
          },
        },
      }),
    ];
  },
});

/** Cada vez que a legenda abre para escrever: o que se digita ali é um desfazer só. */
let vez = 0;

function ImagemNoTexto({ node, selected, editor, getPos }: ReactNodeViewProps) {
  const { dados, mudar } = useApp();
  const { id, tamanho, legenda } = lerImagem({ type: 'imagem', attrs: node.attrs });
  const imagem = dados.imagens.find((i) => i.id === id);
  const caixa = useRef<HTMLDivElement>(null);
  const [escrita, setEscrita] = useState<{ vez: string; texto: string } | null>(null);

  // marcou: as opções aparecem inteiras (no celular, de novo depois que o teclado some e a folha fecha)
  useEffect(() => {
    if (!selected) return;
    const mostrar = () => caixa.current?.querySelector('.img-opcoes')?.scrollIntoView({ block: 'nearest' });
    const q = requestAnimationFrame(mostrar), t = setTimeout(mostrar, 350);
    return () => { cancelAnimationFrame(q); clearTimeout(t); };
  }, [selected]);

  const focar = () => { if (!noToque()) editor.view.focus(); };
  const set = <K extends keyof NoImagem>(k: K, v: NoImagem[K], junto?: string) => {
    const p = getPos();
    if (p === undefined) return;
    const tr = editor.state.tr.setNodeAttribute(p, k, v);
    // o histórico junta num desfazer só tudo que tem a mesma marca
    if (junto) tr.setMeta('composition', junto);
    editor.view.dispatch(tr);
  };
  const tocar = () => {
    const p = getPos(), { state } = editor;
    if (p === undefined) return;
    editor.view.dispatch(selected ? soltarImagem(state) : state.tr.setSelection(NodeSelection.create(state.doc, p)));
    focar();
  };
  const tirar = () => {
    const p = getPos();
    if (p === undefined) return;
    editor.view.dispatch(editor.state.tr.delete(p, p + node.nodeSize));
    focar();
    avisar('Saiu do texto. Continua na galeria.');
  };
  const escrever = () => {
    flushSync(() => setEscrita({ vez: `legenda-${++vez}`, texto: legenda }));
    const campo = caixa.current?.querySelector('textarea');
    campo?.focus();
    campo?.setSelectionRange(legenda.length, legenda.length);
  };

  if (!imagem || imagem.excluidoEm !== null) {
    return (
      <NodeViewWrapper className={`no-texto na-lixeira${selected ? ' on' : ''}`}>
        <div className="quadro">
          <span>Esta imagem está na lixeira</span>
          <div className="img-opcoes">
            {imagem && <button type="button" onClick={() => { mudar((d) => ({ ...d, imagens: imagemRestaurar(d.imagens, id) })); avisar('Imagem recuperada'); }}>Recuperar</button>}
            <button type="button" onClick={tirar}>Tirar</button>
          </div>
        </div>
      </NodeViewWrapper>
    );
  }
  return (
    <NodeViewWrapper ref={caixa} className={`no-texto t-${tamanho}${selected ? ' on' : ''}`} style={{ '--r': proporcao(imagem) } as CSSProperties}>
      <button type="button" className="quadro" aria-label={`Imagem: ${legenda.trim() || nomeImagem(imagem)}`} aria-expanded={selected} onMouseDown={(e) => e.preventDefault()} onClick={tocar}>
        <span className="cx"><Figura imagem={imagem} inteira enfeite /></span>
        {!escrita && legenda.trim() && <span className="leg">{legenda}</span>}
      </button>
      {escrita && (
        <div className="quadro" onBlur={() => setEscrita(null)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); (e.target as HTMLElement).blur(); focar(); } }}>
          <Texto className="leg" valor={escrita.texto} placeholder="Escreva a legenda" rotulo="Legenda da imagem" mudar={(v) => { const texto = v.replace(/\n/g, ' '); setEscrita({ ...escrita, texto }); set('legenda', texto, escrita.vez); }} />
        </div>
      )}
      {selected && (
        <div className="img-opcoes" role="group" aria-label="Opções da imagem" onMouseDown={(e) => e.preventDefault()}>
          {TAMANHOS_IMAGEM.map((t) => <button type="button" key={t.v} className={tamanho === t.v ? 'on' : ''} aria-pressed={tamanho === t.v} onClick={() => set('tamanho', t.v)}>{t.l}</button>)}
          <button type="button" className={escrita ? 'on' : ''} onClick={escrever}>Legenda</button>
          <button type="button" onClick={tirar}>Tirar</button>
        </div>
      )}
    </NodeViewWrapper>
  );
}
