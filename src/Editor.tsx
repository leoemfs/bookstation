/**
 * Editor de texto dos capítulos (F2). Base copiada do editor do CP Hub e adaptada para livros.
 * - Barra em uma linha que rola para o lado; "Estilo" e "Aa" abrem um menu pequeno colado nela (editor v2).
 *   Desfazer (e Pronto, no celular) ficam sempre à mostra. Buscar, histórico e modo foco estão no ⋮ do topo.
 * - Avisa as mudanças pouco depois de parar de digitar (quem chama salva) e ao sair da tela.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import StarterKit from '@tiptap/starter-kit';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import Highlight from '@tiptap/extension-highlight';
import { Placeholder } from '@tiptap/extensions';
import type { Aparencia, CorPagina, Doc } from './data.ts';
import { ativo } from './editorAtivo.ts';
import { alternarManuscrito } from './manuscrito.ts';
import { achar, moverBloco, type Achado } from './textoEditor.ts';

/** Recuo da primeira linha e bloco manuscrito: marcações do parágrafo. */
const Paragrafo = Extension.create({
  name: 'paragrafoExtra',
  addGlobalAttributes() {
    const bool = (classe: string) => ({ default: false, parseHTML: (el: HTMLElement) => el.classList.contains(classe), renderHTML: (a: Record<string, unknown>) => (a[classe] ? { class: classe } : {}) });
    return [{ types: ['paragraph'], attributes: { recuo: bool('recuo'), manuscrito: bool('manuscrito') } }];
  },
});

/* ---------- busca no texto (destaca os achados sem mexer no texto) ---------- */
interface EstadoBusca { termo: string; exato: boolean; atual: number; achados: Achado[] }
export const chaveBusca = new PluginKey<EstadoBusca>('busca');
const Busca = Extension.create({
  name: 'busca',
  addProseMirrorPlugins() {
    return [
      new Plugin<EstadoBusca>({
        key: chaveBusca,
        state: {
          init: () => ({ termo: '', exato: false, atual: 0, achados: [] }),
          apply(tr, ant, _old, novo) {
            const meta = tr.getMeta(chaveBusca) as Partial<EstadoBusca> | undefined;
            if (!meta && !tr.docChanged) return ant;
            const termo = meta?.termo ?? ant.termo;
            const exato = meta?.exato ?? ant.exato;
            const achados = achar(novo.doc, termo, exato);
            return { termo, exato, achados, atual: Math.min(meta?.atual ?? ant.atual, Math.max(0, achados.length - 1)) };
          },
        },
        props: {
          decorations(state) {
            const s = chaveBusca.getState(state);
            if (!s || !s.achados.length) return DecorationSet.empty;
            return DecorationSet.create(state.doc, s.achados.map((a, i) => Decoration.inline(a.from, a.to, { class: i === s.atual ? 'achado atual' : 'achado' })));
          },
        },
      }),
    ];
  },
});

type Bloco = 'p' | 'h1' | 'h2' | 'h3' | 'quote' | 'lista' | 'tarefas';
const BLOCOS: { v: Bloco; l: string }[] = [
  { v: 'p', l: 'Parágrafo' },
  { v: 'h1', l: 'Título 1' },
  { v: 'h2', l: 'Título 2' },
  { v: 'h3', l: 'Título 3' },
  { v: 'quote', l: 'Citação' },
  { v: 'lista', l: 'Lista' },
  { v: 'tarefas', l: 'Checklist' },
];
/** Estilo do parágrafo do cursor; null quando é um que não está no menu (manuscrito, lista numerada). */
function blocoAtual(e: Editor): Bloco | null {
  const { $from } = e.state.selection;
  for (let d = $from.depth; d > 0; d--) {
    const n = $from.node(d);
    if (n.type.name === 'heading') return `h${n.attrs.level}` as Bloco;
    if (n.type.name === 'taskList') return 'tarefas';
    if (n.type.name === 'bulletList') return 'lista';
    if (n.type.name === 'orderedList') return null;
    if (n.type.name === 'blockquote') return 'quote';
  }
  return e.getAttributes('paragraph').manuscrito ? null : 'p';
}
export function mudarBloco(e: Editor, b: Bloco) {
  if (blocoAtual(e) === b) { e.commands.focus(); return; }
  let c = e.chain().focus();
  if (b === 'lista' || b === 'tarefas') {
    if (e.isActive('blockquote')) c = c.toggleBlockquote();
    (b === 'lista' ? c.toggleBulletList() : c.toggleTaskList()).run();
    return;
  }
  // Sai de listas (mesmo uma dentro da outra) antes de virar parágrafo, título ou citação.
  c = c.command(({ state, commands }) => {
    for (let i = 0; i < 8; i++) {
      const { $from } = state.selection;
      let item = '';
      for (let d = $from.depth; d > 0 && !item; d--) if (['listItem', 'taskItem'].includes($from.node(d).type.name)) item = $from.node(d).type.name;
      if (!item || !commands.liftListItem(item)) break;
    }
    return true;
  });
  if (e.isActive('blockquote') && b !== 'quote') c = c.toggleBlockquote();
  if (b === 'p') c = c.setParagraph().updateAttributes('paragraph', { manuscrito: false });
  else if (b === 'quote') c = e.isActive('blockquote') ? c : c.setParagraph().toggleBlockquote();
  else c = c.setHeading({ level: Number(b[1]) as 1 | 2 | 3 });
  c.run();
}

function Btn({ label, on, abre, onClick, disabled, children, className = '' }: { label: string; on?: boolean; /** Botão que abre um menu: aberto ou não. */ abre?: boolean; onClick: () => void; disabled?: boolean; children: ReactNode; className?: string }) {
  return (
    // onMouseDown: não tira o cursor do texto (nem fecha o teclado) ao tocar no botão.
    <button type="button" className={`ed-btn${on || abre ? ' on' : ''} ${className}`} aria-label={label} title={label} aria-pressed={on} aria-expanded={abre} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );
}

const CORES_PAGINA: { v: CorPagina; l: string }[] = [
  { v: 'papel', l: 'Papel' },
  { v: 'branca', l: 'Branca' },
  { v: 'preta', l: 'Preta' },
];

/**
 * No celular, a faixa de formatação fica colada em cima do teclado. Se a linha do cursor ficar
 * atrás dela (ou do teclado), a página rola o suficiente para o cursor aparecer logo acima da faixa. (Copiado do CP Hub.)
 */
function cursorVisivel(e: Editor) {
  requestAnimationFrame(() => {
    if (e.isDestroyed) return;
    const barra = e.view.dom.closest('.ed')?.querySelector('.ed-barra') as HTMLElement | null;
    if (!barra || getComputedStyle(barra).position !== 'fixed') return;
    let c: { top: number; bottom: number };
    try {
      c = e.view.coordsAtPos(e.state.selection.head);
    } catch {
      return;
    }
    const limite = barra.getBoundingClientRect().top - 16;
    if (c.bottom > limite) window.scrollBy({ top: c.bottom - limite, behavior: 'auto' });
    else if (c.top < 76) window.scrollBy({ top: c.top - 76, behavior: 'auto' });
  });
}

/** Depois de subir ou descer o parágrafo no computador, rola a página se ele ficou atrás da barra ou fora da tela. */
function acompanhar(e: Editor) {
  requestAnimationFrame(() => {
    if (e.isDestroyed) return;
    const barra = e.view.dom.closest('.ed')?.querySelector('.ed-barra') as HTMLElement | null;
    if (!barra || getComputedStyle(barra).position === 'fixed') return;
    const c = e.view.coordsAtPos(e.state.selection.head);
    const topo = barra.getBoundingClientRect().bottom + 16, base = window.innerHeight - 100;
    if (c.top < topo) window.scrollBy({ top: c.top - topo });
    else if (c.bottom > base) window.scrollBy({ top: c.bottom - base });
  });
}

export function EditorTexto({ doc, onChange, onDigitando, aparencia, onAparencia }: {
  doc: Doc | null;
  onChange: (doc: Doc, texto: string) => void;
  onDigitando?: (texto: string) => void;
  aparencia: Aparencia;
  onAparencia: (a: Partial<Aparencia>) => void;
}) {
  const [pop, setPop] = useState<null | 'estilo' | 'aa'>(null);
  const barra = useRef<HTMLDivElement>(null);
  const linha = useRef<HTMLDivElement>(null);
  // No celular, a faixa de formatação só aparece editando, colada em cima do teclado.
  const [editando, setEditando] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const ultimo = useRef(onChange);
  ultimo.current = onChange;
  const pendente = useRef<Editor | null>(null);
  const salvar = () => {
    window.clearTimeout(timer.current);
    if (pendente.current) ultimo.current(pendente.current.getJSON() as Doc, pendente.current.getText({ blockSeparator: '\n' }));
    pendente.current = null;
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: false, code: false, codeBlock: false }),
      Highlight,
      TaskList,
      TaskItem.configure({ nested: true, a11y: { checkboxLabel: (n) => `Feito: ${n.textContent || 'item vazio'}` } }),
      Paragrafo,
      Busca,
      Placeholder.configure({ placeholder: ({ node }) => (node.type.name === 'heading' ? 'Título' : 'Comece a escrever…') }),
    ],
    content: doc ?? undefined,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: 'ed-texto', 'aria-label': 'Texto do capítulo', role: 'textbox', 'aria-multiline': 'true', spellcheck: 'true', lang: 'pt-BR' } },
    onUpdate: ({ editor: e }) => {
      pendente.current = e;
      onDigitando?.(e.getText({ blockSeparator: '\n' }));
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(salvar, 700);
    },
    onFocus: ({ editor: e }) => {
      setEditando(true);
      // O teclado leva um instante para abrir: confere de novo depois.
      window.setTimeout(() => cursorVisivel(e), 350);
    },
    onSelectionUpdate: ({ editor: e }) => cursorVisivel(e),
    onBlur: () => {
      salvar();
      // Tocar na faixa não conta como sair do texto.
      window.setTimeout(() => { if (!barra.current?.contains(document.activeElement)) { setEditando(false); setPop(null); } }, 0);
    },
  });

  useEffect(() => {
    ativo.editor = editor;
    return () => {
      if (ativo.editor === editor) ativo.editor = null;
    };
  }, [editor]);

  // Ao sair da tela (ou fechar o app), salva o que ainda estava esperando.
  useEffect(() => {
    const aoSair = () => salvar();
    addEventListener('pagehide', aoSair);
    document.addEventListener('visibilitychange', aoSair);
    return () => {
      salvar();
      removeEventListener('pagehide', aoSair);
      document.removeEventListener('visibilitychange', aoSair);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // O menu pequeno fecha ao tocar fora da barra ou com Esc.
  useEffect(() => {
    if (!pop) return;
    const fora = (ev: PointerEvent) => { if (!barra.current?.contains(ev.target as Node)) setPop(null); };
    const esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setPop(null); };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [pop]);

  // No computador, a roda do mouse em cima da linha rola para o lado (no fim da linha, volta a rolar a página).
  useEffect(() => {
    const el = linha.current;
    if (!el) return;
    const roda = (ev: WheelEvent) => {
      if (ev.ctrlKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      const antes = el.scrollLeft;
      el.scrollLeft += ev.deltaMode === 1 ? ev.deltaY * 30 : ev.deltaY;
      if (el.scrollLeft !== antes) ev.preventDefault();
    };
    el.addEventListener('wheel', roda, { passive: false });
    return () => el.removeEventListener('wheel', roda);
  }, [editor]);

  if (!editor) return null;
  const e = editor;
  const recuo = !!e.getAttributes('paragraph').recuo;
  const manuscrito = !!e.getAttributes('paragraph').manuscrito;
  const bloco = blocoAtual(e);
  const faz = (fn: () => void) => () => { setPop(null); fn(); };
  const mover = (dir: -1 | 1) => faz(() => {
    const tr = moverBloco(e.state, dir);
    if (!tr) return;
    e.view.dispatch(tr);
    e.commands.focus(undefined, { scrollIntoView: false });
    acompanhar(e);
  });

  return (
    <div className={`ed${editando ? ' editing' : ''}`}>
      <div className="ed-barra" role="toolbar" aria-label="Formatação" ref={barra}>
        <div className="ed-linha" ref={linha}>
          <Btn label="Estilo" className="ed-larga" abre={pop === 'estilo'} onClick={() => setPop(pop === 'estilo' ? null : 'estilo')}>Estilo ▾</Btn>
          <Btn label="Aparência" className="ed-larga" abre={pop === 'aa'} onClick={() => setPop(pop === 'aa' ? null : 'aa')}>Aa</Btn>
          <Btn label="Negrito" on={e.isActive('bold')} onClick={faz(() => e.chain().focus().toggleBold().run())}><b>N</b></Btn>
          <Btn label="Itálico" on={e.isActive('italic')} onClick={faz(() => e.chain().focus().toggleItalic().run())}><i style={{ fontFamily: 'var(--f-book)' }}>I</i></Btn>
          <Btn label="Destaque" on={e.isActive('highlight')} onClick={faz(() => e.chain().focus().toggleHighlight().run())}><span className="ed-hl">A</span></Btn>
          {/* Direto na transação: insertContent cortaria o espaço do fim. */}
          <Btn label="Travessão" onClick={faz(() => e.chain().focus().command(({ tr }) => { tr.insertText('— '); return true; }).run())}>—</Btn>
          <Btn label="Sublinhado" on={e.isActive('underline')} onClick={faz(() => e.chain().focus().toggleUnderline().run())}><u>S</u></Btn>
          <Btn label="Lista" on={bloco === 'lista'} onClick={faz(() => e.chain().focus().toggleBulletList().run())}>•≡</Btn>
          <Btn label="Checklist" on={bloco === 'tarefas'} onClick={faz(() => e.chain().focus().toggleTaskList().run())}>☐</Btn>
          <Btn label="Recuo" on={recuo} onClick={faz(() => e.chain().focus().updateAttributes('paragraph', { recuo: !recuo }).run())}>⇥</Btn>
          <Btn label="Manuscrito" on={manuscrito} onClick={faz(() => alternarManuscrito(e))}>✎</Btn>
          <Btn label="Separador" onClick={faz(() => e.chain().focus().setHorizontalRule().run())}>⁂</Btn>
          <Btn label="Subir o parágrafo" disabled={!moverBloco(e.state, -1)} onClick={mover(-1)}>↑</Btn>
          <Btn label="Descer o parágrafo" disabled={!moverBloco(e.state, 1)} onClick={mover(1)}>↓</Btn>
          <Btn label="Tachado" on={e.isActive('strike')} onClick={faz(() => e.chain().focus().toggleStrike().run())}><s>T</s></Btn>
          <Btn label="Refazer" disabled={!e.can().redo()} onClick={faz(() => e.chain().focus().redo().run())}>↷</Btn>
          <Btn label="Lista numerada" on={e.isActive('orderedList')} onClick={faz(() => e.chain().focus().toggleOrderedList().run())}>1.</Btn>
          <Btn label="Limpar formatação" onClick={faz(() => e.chain().focus().unsetAllMarks().clearNodes().updateAttributes('paragraph', { recuo: false, manuscrito: false }).run())}>⇤</Btn>
        </div>
        <Btn label="Desfazer" disabled={!e.can().undo()} onClick={faz(() => e.chain().focus().undo().run())}>↶</Btn>
        {/* Só no celular, com a faixa colada no teclado: fecha o teclado. */}
        <Btn label="Pronto" className="ed-larga ed-pronto" onClick={faz(() => { e.commands.blur(); (document.activeElement as HTMLElement | null)?.blur(); setEditando(false); })}>Pronto</Btn>

        {pop && (
          <div className="pop ed-pop" role="group" aria-label={pop === 'estilo' ? 'Estilo do parágrafo' : 'Aparência da escrita'} onMouseDown={(ev) => ev.preventDefault()}>
            {pop === 'estilo' ? BLOCOS.map((b) => (
              <button type="button" key={b.v} className={`pop-item${bloco === b.v ? ' on' : ''}`} aria-pressed={bloco === b.v} onClick={faz(() => mudarBloco(e, b.v))}>
                {b.l}{bloco === b.v && <span aria-hidden="true">✓</span>}
              </button>
            )) : (
              <>
                <div className="pop-linha">
                  {CORES_PAGINA.map((c) => <button type="button" key={c.v} className={aparencia.pagina === c.v ? 'on' : ''} aria-pressed={aparencia.pagina === c.v} onClick={() => onAparencia({ pagina: c.v })}>{c.l}</button>)}
                </div>
                <div className="pop-linha">
                  <button type="button" className={aparencia.fonte === 'literaria' ? 'on' : ''} aria-pressed={aparencia.fonte === 'literaria'} onClick={() => onAparencia({ fonte: 'literaria' })}>Literária</button>
                  <button type="button" className={aparencia.fonte === 'simples' ? 'on' : ''} aria-pressed={aparencia.fonte === 'simples'} onClick={() => onAparencia({ fonte: 'simples' })}>Simples</button>
                </div>
                <div className="pop-linha">
                  <button type="button" aria-label="Diminuir a letra" disabled={aparencia.tamanho <= 13} onClick={() => onAparencia({ tamanho: aparencia.tamanho - 1 })}>A−</button>
                  <button type="button" aria-label="Aumentar a letra" disabled={aparencia.tamanho >= 24} onClick={() => onAparencia({ tamanho: aparencia.tamanho + 1 })}>A+</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <EditorContent editor={e} />
    </div>
  );
}
