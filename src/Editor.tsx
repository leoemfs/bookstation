/**
 * Editor de texto dos capítulos (F2). Base copiada do editor do CP Hub e adaptada para livros.
 * - Barra em uma linha que rola para o lado; "Estilo" e "Aa" abrem um menu pequeno colado nela (editor v2).
 *   Desfazer (e Pronto, no celular) ficam sempre à mostra. Buscar, histórico e modo foco estão no ⋮ do topo.
 * - Avisa as mudanças pouco depois de parar de digitar (quem chama salva) e ao sair da tela.
 * - "/" cita uma ficha do livro (F5): menu junto do cursor; tocar na referência mostra o resumo da ficha.
 * - Imagem da galeria no texto (F7): o bloco e as opções dela ficam em ImagemTexto.tsx.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey, Selection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import StarterKit from '@tiptap/starter-kit';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import Highlight from '@tiptap/extension-highlight';
import { Placeholder } from '@tiptap/extensions';
import type { Aparencia, CorPagina, Doc, Ficha, TipoFicha } from './data.ts';
import { ativo } from './editorAtivo.ts';
import { deToque, ImagemNoTexto } from './ImagemTexto.tsx';
import { alternarManuscrito } from './manuscrito.ts';
import { MenuBarra } from './MenuBarra.tsx';
import { Referencia } from './Referencia.ts';
import { opcoesBarra } from './referencias.ts';
import { conferirRefs, mapaFichas, refDe } from './refsDoc.ts';
import { imagemNoTexto } from './sinais.ts';
import { useApp } from './store.tsx';
import { abrirFicha, ResumoFicha } from './telas/Aparece.tsx';
import { NovaFicha } from './telas/Fichas.tsx';
import { achar, barraNoCursor, colarPontuacao, escreverDepois, imagemMarcada, letrasAntes, moverBloco, porImagem, posDaLetra, porBarra, soltarImagem, trocarPorRef, type Achado } from './textoEditor.ts';
import { avisar } from './ui.tsx';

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

/** Leva até uma referência do texto e pisca nela, para achar com os olhos. */
function mostrarRef(e: Editor, alvo: { ficha?: string; pos?: number; letra?: number }) {
  if (alvo.letra !== undefined) return mostrarParagrafo(e, posDaLetra(e.state.doc, alvo.letra));
  let onde = -1;
  e.state.doc.descendants((n, pos) => { if (onde < 0 && n.type.name === 'ref' && (alvo.ficha ? n.attrs.id === alvo.ficha : pos === alvo.pos)) onde = pos; });
  const el = onde < 0 ? null : (e.view.nodeDOM(onde) as HTMLElement | null);
  el?.scrollIntoView({ block: 'center' });
  el?.animate?.([{ backgroundColor: 'rgb(224 168 74 / .6)' }, { backgroundColor: 'transparent' }], { duration: 1800, easing: 'ease-in' });
}

/** Veio do leitor ("Editar este trecho"): o parágrafo que se lia fica à vista e pisca. */
function mostrarParagrafo(e: Editor, pos: number) {
  if (e.state.doc.nodeAt(pos)?.type.name === 'imagem') return mostrarImagem(e, pos);
  const no = e.view.domAtPos(pos).node;
  const p = (no.nodeType === 1 ? (no as Element) : no.parentElement)?.closest('p, h1, h2, h3, li') as HTMLElement | null;
  if (!p) return;
  // parágrafo mais alto que a tela: mostra a linha, não o meio dele
  const linha = e.view.coordsAtPos(pos).top;
  if (p.offsetHeight > innerHeight / 2) scrollBy(0, linha - innerHeight / 3);
  else p.scrollIntoView({ block: 'center' });
  p.animate?.([{ backgroundColor: 'rgb(224 168 74 / .45)' }, { backgroundColor: 'transparent' }], { duration: 1800, easing: 'ease-in' });
}
const mostrarImagem = (e: Editor, pos: number) => (e.view.nodeDOM(pos) as HTMLElement | null)?.scrollIntoView({ block: 'center' });
/** Letra do texto que está no alto da tela: é onde o leitor abre. */
export function letraAVista(e: Editor): number {
  const alto = (document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0) + 8;
  let onde = 0;
  e.state.doc.forEach((n, pos) => {
    const r = (e.view.nodeDOM(pos) as HTMLElement | null)?.getBoundingClientRect?.();
    // cortado pelo alto da tela: a parte que já subiu não conta
    if (r && r.top < alto) onde = r.bottom > alto ? pos + 1 + Math.round((n.content.size * (alto - r.top)) / r.height) : pos + n.nodeSize;
  });
  return letrasAntes(e.state.doc, onde);
}

/** Onde o cursor ficou em cada texto, para "Pôr no texto" (na página da imagem) saber o lugar. Vale até fechar o app. */
const cursores = new Map<string, number>();

type FolhaRef = { ver: string; pos: number } | { criar: TipoFicha; nome: string; onde: { from: number; to: number } };

export function EditorTexto({ chave, livroId, doc, onChange, onDigitando, aparencia, onAparencia }: {
  /** Id do capítulo ou rascunho aberto. */
  chave: string;
  livroId: string;
  doc: Doc | null;
  onChange: (doc: Doc, texto: string) => void;
  onDigitando?: (texto: string) => void;
  aparencia: Aparencia;
  onAparencia: (a: Partial<Aparencia>) => void;
}) {
  const { dados } = useApp();
  const fichas = useMemo(() => mapaFichas(dados.fichas.filter((f) => f.livroId === livroId)), [dados.fichas, livroId]);
  const fichasAgora = useRef(fichas);
  fichasAgora.current = fichas;
  const imagensAgora = useRef(dados.imagens);
  imagensAgora.current = dados.imagens;
  // O texto abre com o nome atual de cada ficha citada.
  const [inicial] = useState(() => conferirRefs(doc, fichas));
  const [folhaRef, setFolhaRef] = useState<FolhaRef | null>(null);
  // Menu "/": tipo escolhido na mão, "/" que a pessoa mandou fechar e linha marcada. Cada um vale só para aquela "/".
  const [escolha, setEscolha] = useState<{ from: number; tipo: TipoFicha } | null>(null);
  const [dispensada, setDispensada] = useState<number | null>(null);
  const [marca, setMarca] = useState({ chave: '', i: 0 });
  const teclas = useRef<(ev: KeyboardEvent) => boolean>(() => false);
  const jaFocou = useRef(false);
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
      Referencia.configure({ fichas: () => fichasAgora.current }),
      ImagemNoTexto.configure({ existe: (id) => imagensAgora.current.some((i) => i.id === id && i.livroId === livroId) }),
      Busca,
      Placeholder.configure({ placeholder: ({ node }) => (node.type.name === 'heading' ? 'Título' : 'Comece a escrever…') }),
    ],
    content: inicial ?? undefined,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: { class: 'ed-texto', 'aria-label': 'Texto do capítulo', role: 'textbox', 'aria-multiline': 'true', spellcheck: 'true', lang: 'pt-BR' },
      handleKeyDown: (_, ev) => teclas.current(ev),
      handleTextInput: (view, from, to, texto) => {
        const tr = escreverDepois(view.state, texto) ?? colarPontuacao(view.state, from, to, texto);
        if (tr) view.dispatch(tr);
        return !!tr;
      },
      handleDOMEvents: {
        // Tocar na referência abre o resumo: o cursor não anda e o teclado não sobe.
        mousedown: (_, ev) => {
          if (ev.button !== 0 || !(ev.target as Element).closest('.ref')) return false;
          ev.preventDefault();
          return true;
        },
        click: (view, ev) => {
          const el = (ev.target as Element).closest('.ref');
          if (!el) return false;
          view.state.doc.descendants((n, pos) => { if (n.type.name === 'ref' && view.nodeDOM(pos) === el) { setFolhaRef({ ver: n.attrs.id, pos }); (view.dom as HTMLElement).blur(); } });
          return true;
        },
      },
    },
    onUpdate: ({ editor: e }) => {
      pendente.current = e;
      onDigitando?.(e.getText({ blockSeparator: '\n' }));
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(salvar, 700);
    },
    onFocus: ({ editor: e }) => {
      setEditando(true);
      jaFocou.current = true;
      // O teclado leva um instante para abrir: confere de novo depois.
      window.setTimeout(() => cursorVisivel(e), 350);
    },
    onSelectionUpdate: ({ editor: e }) => {
      if (jaFocou.current) cursores.set(chave, e.state.selection.to);
      cursorVisivel(e);
    },
    onBlur: () => {
      salvar();
      // Tocar na faixa não conta como sair do texto.
      window.setTimeout(() => { if (!barra.current?.contains(document.activeElement)) { setEditando(false); setPop(null); } }, 0);
    },
  });

  useEffect(() => {
    ativo.editor = editor;
    // Veio de "Aparece em" (ou voltou de uma ficha aberta pelo texto): vai até a citação.
    // Na 1ª abertura o TipTap pode criar o editor duas vezes: o pedido só vale para o que ficou vivo.
    const alvo = ativo.alvo;
    if (editor && !editor.isDestroyed && alvo?.chave === chave) {
      ativo.alvo = null;
      window.setTimeout(() => { if (!editor.isDestroyed) mostrarRef(editor, alvo); }, 80);
    }
    const por = ativo.por;
    if (editor && !editor.isDestroyed && por?.chave === chave) {
      ativo.por = null;
      window.setTimeout(() => { if (!editor.isDestroyed) porNoTexto(por.imagem, cursores.get(chave)); }, 80);
    }
    return () => {
      if (ativo.editor === editor) ativo.editor = null;
    };
  }, [editor, chave]);

  const imagemSelecionada = !!editor && imagemMarcada(editor.state) !== null;
  useEffect(() => {
    imagemNoTexto.avisa(imagemSelecionada);
    if (!imagemSelecionada || !editor || !deToque()) return;
    // depois de um botão da barra, o editor recupera o foco sozinho no quadro seguinte
    const t = window.setTimeout(() => { if (!editor.isDestroyed) editor.view.dom.blur(); }, 60);
    return () => window.clearTimeout(t);
  }, [editor, imagemSelecionada]);
  useEffect(() => () => imagemNoTexto.avisa(false), []);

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

  // Saiu daquela "/": o que foi escolhido para ela não vale mais.
  const noCursor = editor && barraNoCursor(editor.state);
  const temBarra = !!noCursor;
  useEffect(() => {
    if (!temBarra) { setDispensada(null); setEscolha(null); }
  }, [temBarra]);

  // O + da barra de baixo e o botão "/" abrem o menu por aqui.
  const citar = (tipo?: TipoFicha) => {
    if (!editor) return;
    if (imagemSelecionada) soltar();
    else if (!editor.isFocused) editor.commands.focus(jaFocou.current ? null : 'end');
    editor.view.dispatch(porBarra(editor.state));
    editor.commands.focus();
    const b = barraNoCursor(editor.state);
    setPop(null);
    setDispensada(null);
    setEscolha(b && tipo ? { from: b.from, tipo } : null);
  };
  const soltar = () => {
    const tr = editor && soltarImagem(editor.state);
    if (tr) editor.view.dispatch(tr);
  };
  /** Põe a imagem em `pos`; sem ele, onde está o cursor (ou no fim, se a pessoa ainda não tocou no texto). */
  const porNoTexto = (id: string, pos?: number) => {
    const imagem = imagensAgora.current.find((i) => i.id === id);
    if (!editor || !imagem) return;
    const s = jaFocou.current || imagemSelecionada ? editor.state.selection : Selection.atEnd(editor.state.doc);
    editor.view.dispatch(porImagem(editor.state, { id, tamanho: 'media', legenda: imagem.titulo.trim() }, pos ?? s.to));
    setPop(null);
    if (!deToque()) editor.view.focus();
    const onde = imagemMarcada(editor.state);
    if (onde !== null) requestAnimationFrame(() => { if (!editor.isDestroyed) mostrarImagem(editor, onde); });
  };
  // A imagem que acabou de vir do celular só chega aqui no desenho seguinte: o pedido espera por ela.
  const [aPor, setAPor] = useState('');
  useEffect(() => {
    if (!aPor || !dados.imagens.some((i) => i.id === aPor)) return;
    setAPor('');
    porNoTexto(aPor);
  });
  useEffect(() => {
    Object.assign(ativo, { citar, porImagem: setAPor, soltarImagem: soltar });
    return () => { if (ativo.citar === citar) Object.assign(ativo, { citar: null, porImagem: null, soltarImagem: null }); };
  });

  if (!editor) return null;
  const e = editor;
  const barraRef = editando && !pop && !folhaRef && noCursor && noCursor.from !== dispensada ? noCursor : null;
  const opcoes = barraRef && opcoesBarra(dados.fichas, livroId, barraRef.q, escolha?.from === barraRef.from ? escolha.tipo : null);
  const chaveMarca = barraRef && opcoes ? `${barraRef.from} ${barraRef.q} ${opcoes.tipo}` : '';
  const marcado = marca.chave === chaveMarca ? marca.i : 0;

  const porFicha = (f: Ficha, onde: { from: number; to: number }) => {
    // a "/" ainda está onde estava? (a folha de criar fica aberta por cima do texto)
    const b = onde.to <= e.state.doc.content.size && e.state.doc.textBetween(onde.from, onde.from + 1) === '/' ? onde : { from: e.state.selection.to, to: e.state.selection.to };
    e.view.dispatch(trocarPorRef(e.state, b, refDe(f)));
    e.commands.focus();
  };
  const escolher = (i: number) => {
    if (!barraRef || !opcoes) return;
    const f = opcoes.itens[i];
    if (f) return porFicha(f, barraRef);
    setDispensada(barraRef.from);
    setFolhaRef({ criar: opcoes.tipo, nome: opcoes.criar, onde: barraRef });
    e.commands.blur();
  };
  teclas.current = (ev) => {
    if (!barraRef || !opcoes || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return false;
    const n = opcoes.itens.length + 1;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') setMarca({ chave: chaveMarca, i: (marcado + (ev.key === 'ArrowDown' ? 1 : n - 1)) % n });
    else if (ev.key === 'Enter' || ev.key === 'Tab') escolher(marcado);
    else if (ev.key === 'Escape') { ev.stopPropagation(); setDispensada(barraRef.from); }
    else return false;
    return true;
  };
  const vista = folhaRef && 'ver' in folhaRef ? fichas.get(folhaRef.ver) : undefined;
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
          <Btn label="Inserir referência" className="ed-ref" abre={!!opcoes} onClick={() => {
            if (!barraRef) citar();
            else if (barraRef.q) setDispensada(barraRef.from);
            else e.chain().focus().deleteRange(barraRef).run();
          }}>/</Btn>
          <Btn label="Negrito" on={e.isActive('bold')} onClick={faz(() => e.chain().focus().toggleBold().run())}><b>N</b></Btn>
          <Btn label="Itálico" on={e.isActive('italic')} onClick={faz(() => e.chain().focus().toggleItalic().run())}><i style={{ fontFamily: 'var(--f-book)' }}>I</i></Btn>
          <Btn label="Destaque" on={e.isActive('highlight')} onClick={faz(() => e.chain().focus().toggleHighlight().run())}><span className="ed-hl">A</span></Btn>
          {/* Direto na transação: insertContent cortaria o espaço do fim. */}
          <Btn label="Travessão" onClick={faz(() => {
            const tr = escreverDepois(e.state, '— ');
            if (tr) { e.view.dispatch(tr); e.commands.focus(); } else e.chain().focus().command(({ tr }) => { tr.insertText('— '); return true; }).run();
          })}>—</Btn>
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
      {barraRef && opcoes && <MenuBarra editor={e} pos={barraRef.from} opcoes={opcoes} marcado={marcado} onTipo={(tipo) => setEscolha({ from: barraRef.from, tipo })} onEscolher={escolher} />}
      {/* Fora da página do livro, para não herdar a letra nem as cores dela. */}
      {folhaRef && createPortal(
        'criar' in folhaRef ? (
          <NovaFicha livroId={livroId} tipo={folhaRef.criar} nome={folhaRef.nome} onClose={() => setFolhaRef(null)}
            aoCriar={(f) => { setFolhaRef(null); porFicha(f, folhaRef.onde); avisar('Ficha criada. Complete quando quiser.'); }} />
        ) : vista ? (
          <ResumoFicha ficha={vista} onClose={() => setFolhaRef(null)} onAbrir={() => { ativo.alvo = { chave, pos: folhaRef.pos }; abrirFicha(vista); }} />
        ) : null,
        document.body,
      )}
    </div>
  );
}
