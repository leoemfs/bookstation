/** Componentes de tela do BookStation (ícones, folha, aviso, capa, alavanca). */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CAPAS, SITUACOES, type Livro, type Situacao } from './data.ts';
import { comecaPuxar, deveFechar } from './puxarFolha.ts';

const P = {
  lib: '<path d="M3 5h4v14H3zM9 5h4v14H9zM15.5 5.5l3.5-1 3 13.5-3.5 1z"/>',
  busca: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',
  ideia: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  lixo: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  casa: '<path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 10v10h13V10"/>',
  marcador: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  local: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  caneta: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  rascunho: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  imagem: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
  clima: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
  objeto: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  evento: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
  bussola: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  estrela: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  enviar: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
  baixar: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  foco: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  ordem: '<path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3"/>',
  separador: '<path d="M12 5v14M6 8.5l12 7M18 8.5l-12 7"/>',
  teclado: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M8 14h8"/>',
  pontos: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  opcoes: '<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
  ajuda: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.6h.01"/>',
  barra: '<rect x="2.5" y="9" width="19" height="9" rx="4.5"/><path d="M10 5h4M7.5 13.5h.01M12 13.5h.01M16.5 13.5h.01"/>',
  toque: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11l5 1.2a2 2 0 0 1 1.5 2.2l-.6 4.1A3 3 0 0 1 15 21h-3a4 4 0 0 1-3.2-1.6L5.5 15a1.4 1.4 0 0 1 2-2z"/><path d="M6 7.5a4.6 4.6 0 0 1 9 0"/>',
  voltar: '<path d="M15 5l-7 7 7 7"/>',
  avancar: '<path d="M9 5l7 7-7 7"/>',
  menor: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  copia: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  ligar: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  arquivo: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
  desfazer: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  feed: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="14" width="16" height="6" rx="2"/>',
  coracao: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  livro: '<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6v14"/>',
};
export type IconName = keyof typeof P;
export function Icon({ n }: { n: IconName }) {
  return <svg className="i" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: P[n] }} />;
}

/**
 * Fundo de vidro fosco de uma peça (barra, menu). Perto da beirada o navegador deixa de embaçar e o texto de trás aparece
 * nítido; por isso o vidro é desenhado maior que a peça e a sobra é cortada (`.vidro` em styles.css).
 */
export const Vidro = () => <span className="vidro" aria-hidden="true" />;

/* ---------- aviso rápido ---------- */
type ToastFn = (t: string) => void;
let pushToast: ToastFn = () => {};
export const avisar: ToastFn = (t) => pushToast(t);
export function Toasts() {
  const [msg, setMsg] = useState<{ t: string; k: number } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    pushToast = (t) => {
      clearTimeout(timer);
      // vazio: tira o aviso que estava na tela
      if (!t) return setMsg(null);
      setMsg({ t, k: Date.now() });
      timer = setTimeout(() => setMsg(null), 2200);
    };
    return () => clearTimeout(timer);
  }, []);
  return msg ? <div className="toast" role="status" key={msg.k}>{msg.t}</div> : null;
}

/* ---------- folha que sobe de baixo; o voltar do celular fecha ----------
 * Uma entrada só no histórico para as folhas abertas: trocar de uma folha para outra não mexe no histórico,
 * o voltar do celular fecha a de cima, e navegar de dentro de uma folha troca essa entrada pela nova tela. */
let abertas = 0;
let temEntrada = false;
const fechadores: (() => void)[] = [];
if (typeof window !== 'undefined') {
  addEventListener('popstate', () => {
    if (temEntrada && !history.state?.folha) {
      temEntrada = false;
      fechadores[fechadores.length - 1]?.();
    }
  });
}
/** Chamado antes de navegar: se havia folha aberta, a nova tela ocupa o lugar dela no histórico. */
export function consumirEntradaFolha(): boolean {
  const tinha = temEntrada;
  temEntrada = false;
  return tinha;
}
/** Puxar a folha para baixo fecha (copiado do CP Hub, E56): pela alça, pelo título ou pelo conteúdo quando ele está no topo. */
const NAO_PUXA = 'input, textarea, select, [contenteditable="true"]';
function usePuxarParaFechar(ref: { current: HTMLDivElement | null }, fechar: { current: () => void }) {
  useEffect(() => {
    const folha = ref.current;
    if (!folha) return;
    const fundo = folha.previousElementSibling as HTMLElement;
    let y0 = 0, x0 = 0, dy = 0, yAnt = 0, tAnt = 0, v = 0, volta = 0;
    let estado: 'parado' | 'espera' | 'puxa' = 'parado';
    const rolado = (el: Element | null) => {
      for (let n = el; n; n = n === folha ? null : n.parentElement) if (n.scrollTop > 0) return true;
      return false;
    };
    const por = (y: string, opacidade: string, transicao: string) => {
      folha.style.transition = transicao && `transform ${transicao}`;
      folha.style.transform = y && `translateY(${y})`;
      fundo.style.transition = transicao && `opacity ${transicao}`;
      fundo.style.opacity = opacidade;
    };
    const inicio = (e: TouchEvent) => {
      const t = e.target as Element;
      estado = 'parado';
      if (e.touches.length !== 1 || t.closest(NAO_PUXA) || rolado(t)) return;
      y0 = yAnt = e.touches[0].clientY;
      x0 = e.touches[0].clientX;
      tAnt = performance.now();
      dy = v = 0;
      estado = 'espera';
    };
    const move = (e: TouchEvent) => {
      if (estado === 'parado') return;
      const y = e.touches[0].clientY;
      dy = y - y0;
      if (estado === 'espera') {
        const c = comecaPuxar(e.touches[0].clientX - x0, dy);
        if (c === 'cancela') estado = 'parado';
        if (c !== 'puxa') return;
        estado = 'puxa';
      }
      if (e.cancelable) e.preventDefault();
      const agora = performance.now();
      v = (y - yAnt) / Math.max(1, agora - tAnt);
      yAnt = y;
      tAnt = agora;
      const d = Math.max(0, dy);
      por(`${d}px`, String(1 - Math.min(1, d / folha.offsetHeight)), '');
    };
    const fim = () => {
      const puxou = estado === 'puxa';
      estado = 'parado';
      if (!puxou) return;
      if (!deveFechar(dy, folha.offsetHeight, v)) return por('0px', '1', '.2s ease-out');
      por('100%', '0', '.18s ease-in');
      // se quem abriu decidir manter a folha aberta, ela volta ao lugar
      volta = window.setTimeout(() => { fechar.current(); volta = window.setTimeout(() => por('', '', ''), 60); }, 170);
    };
    folha.addEventListener('touchstart', inicio, { passive: true });
    folha.addEventListener('touchmove', move, { passive: false });
    folha.addEventListener('touchend', fim);
    folha.addEventListener('touchcancel', fim);
    return () => {
      clearTimeout(volta);
      folha.removeEventListener('touchstart', inicio);
      folha.removeEventListener('touchmove', move);
      folha.removeEventListener('touchend', fim);
      folha.removeEventListener('touchcancel', fim);
    };
  }, [ref, fechar]);
}
/** O que folha e menu têm em comum: fecham com o voltar do celular e ao puxar para baixo. O fundo vem logo antes no HTML. */
function useJanela(onClose: () => void) {
  const fechar = useRef(onClose);
  fechar.current = onClose;
  const folha = useRef<HTMLDivElement>(null);
  usePuxarParaFechar(folha, fechar);
  useEffect(() => {
    const f = () => fechar.current();
    abertas++;
    fechadores.push(f);
    if (!temEntrada) {
      history.pushState({ folha: true }, '');
      temEntrada = true;
    }
    return () => {
      abertas--;
      fechadores.splice(fechadores.indexOf(f), 1);
      setTimeout(() => {
        if (abertas === 0 && temEntrada) {
          temEntrada = false;
          history.back();
        }
      }, 0);
    };
  }, []);
  return folha;
}
/** `vidro`: fundo de vidro fosco, só para menus (a gaveta da barra); formulários ficam com fundo sólido. */
export function Sheet({ titulo, onClose, vidro, children }: { titulo?: ReactNode; onClose: () => void; vidro?: boolean; children: ReactNode }) {
  const folha = useJanela(onClose);
  return (
    <>
      <div className="shade" onClick={onClose} />
      <div className={`sheet${vidro ? ' de-vidro' : ''}`} ref={folha} role="dialog" aria-modal="true">
        {vidro && <Vidro />}
        <div className="sheet-rola">
          <div className="grab" />
          {titulo && <h5>{titulo}</h5>}
          {children}
        </div>
      </div>
    </>
  );
}

/* ---------- menu de lista: o ⋮ do topo e o + da barra (copiado do CP Hub, E49); `meio`: o + do centro, na Comunidade ---------- */
export interface ItemMenu {
  ic: IconName;
  t: string;
  fn: () => void;
  /** `destaque`: na cor do app (a busca, por último). `perigo`: em vermelho. */
  tom?: 'destaque' | 'perigo';
  /** Ainda não existe: apagado e com a etiqueta "Em breve". */
  breve?: boolean;
  /** Não dá para usar agora. */
  off?: boolean;
}
export function MenuLista({ grupos, rotulo, lado, onClose }: { grupos: ItemMenu[][]; rotulo: string; lado: 'cima' | 'baixo' | 'meio'; onClose: () => void }) {
  const janela = useJanela(onClose);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    addEventListener('keydown', esc, true);
    return () => removeEventListener('keydown', esc, true);
  });
  return (
    <>
      <div className={`shade menu-fundo ${lado}`} onClick={onClose} />
      <div className={`menu-lista ${lado}`} ref={janela} role="group" aria-label={rotulo}>
        <Vidro />
        <div className="menu-rola">
          {grupos.filter((g) => g.length).map((g, i) => (
            <div className="menu-grupo" key={i}>
              {g.map((x) => (
                <button type="button" key={x.t} className={`${x.tom ?? ''}${x.breve ? ' breve' : ''}`} disabled={x.off} onClick={() => { onClose(); x.fn(); }}>
                  <Icon n={x.ic} /><b>{x.t}</b>{x.breve && <small className="pill t-azul">Em breve</small>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------- imagem em tela cheia: fecha no toque, no voltar do celular e ao puxar para baixo ---------- */
export function TelaCheia({ titulo, onClose, children }: { titulo: string; onClose: () => void; children: ReactNode }) {
  const janela = useJanela(onClose);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    addEventListener('keydown', esc, true);
    return () => removeEventListener('keydown', esc, true);
  });
  return (
    <>
      <div className="shade cheia-fundo" />
      <div className="cheia" ref={janela} role="dialog" aria-modal="true" aria-label={titulo || 'Imagem'} onClick={onClose}>
        {children}
        {titulo && <span>{titulo}</span>}
        <button type="button" aria-label="Fechar" autoFocus><Icon n="fechar" /></button>
      </div>
    </>
  );
}

/* ---------- capa do livro ---------- */
/** `cores`: o degradê de um livro de exemplo da Comunidade, que não usa as capas prontas. */
export function Capa({ livro, w, h, fonte = 12 }: { livro: Pick<Livro, 'titulo' | 'capa' | 'capaImg'> & { cores?: string }; w: number | string; h: number; fonte?: number }) {
  if (livro.capaImg) return <div className="capa img" style={{ width: w, height: h, backgroundImage: `url(${livro.capaImg})` }} role="img" aria-label={`Capa de ${livro.titulo}`} />;
  return (
    <div className="capa" style={{ width: w, height: h, fontSize: fonte, background: `linear-gradient(160deg,${livro.cores ?? CAPAS[livro.capa] ?? CAPAS[0]})` }} aria-hidden="true">
      {livro.titulo}
    </div>
  );
}

export function PillSituacao({ s, livro }: { s: Situacao; livro?: Livro }) {
  if (livro?.arquivado) return <span className="pill t-cinza">Arquivado</span>;
  const x = SITUACOES.find((y) => y.v === s)!;
  return <span className={`pill t-${x.tom}`}>{x.l}</span>;
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" className={`tgl${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}

/** Reduz uma imagem escolhida para caber como capa (JPEG até 600px), para não pesar no aparelho. */
export function comprimirImagem(arquivo: File, max = 600): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Não deu para abrir esta imagem.'));
    };
    img.src = url;
  });
}

/** Baixa um arquivo: backup (texto, em pedaços) ou imagem. */
export function baixarArquivo(nome: string, conteudo: string[] | Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(conteudo instanceof Blob ? conteudo : new Blob(conteudo, { type: 'application/json' }));
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // arquivo grande demora a começar a baixar no celular
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
