/** Menu do "/" (prévia P3): tipos em cima, fichas do livro e "+ Criar". Abre junto do cursor, no lado que tiver espaço. */
import { useLayoutEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import type { TipoFicha } from './data.ts';
import { categoria, tipoInfo, TIPOS } from './fichas.ts';
import type { OpcoesBarra } from './referencias.ts';

const ALTURA = 300;

/** Faixa da tela livre para o menu: entre as barras de cima e a de baixo (ou o teclado). */
function faixaLivre(): [topo: number, base: number] {
  const vv = window.visualViewport;
  let topo = vv?.offsetTop ?? 0, base = vv ? vv.offsetTop + vv.height : window.innerHeight;
  const medir = (sel: string, cima: boolean) => document.querySelectorAll(sel).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.height) return;
    if (cima) topo = Math.max(topo, r.bottom);
    else base = Math.min(base, r.top);
  });
  medir('.top, .busca', true);
  medir('.tabbar', false);
  const barra = document.querySelector('.ed-barra');
  if (barra) medir('.ed-barra', getComputedStyle(barra).position !== 'fixed');
  return [topo + 8, base - 8];
}

export function MenuBarra({ editor, pos, opcoes, marcado, onTipo, onEscolher }: {
  editor: Editor;
  /** Posição da "/" no texto. */
  pos: number;
  opcoes: OpcoesBarra;
  /** Linha marcada (a última é a de criar). */
  marcado: number;
  onTipo: (t: TipoFicha) => void;
  onEscolher: (i: number) => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const tipos = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const colocar = () => {
      const el = caixa.current, pai = el?.offsetParent;
      if (!el || !pai || editor.isDestroyed) return;
      const c = editor.view.coordsAtPos(pos), p = pai.getBoundingClientRect();
      const [topo, base] = faixaLivre();
      const abaixo = base - c.bottom - 6, acima = c.top - topo - 6;
      const embaixo = abaixo >= Math.min(ALTURA, 220) || abaixo >= acima;
      el.style.maxHeight = `${Math.max(132, Math.min(ALTURA, embaixo ? abaixo : acima))}px`;
      el.style.top = embaixo ? `${c.bottom - p.top + 6}px` : 'auto';
      el.style.bottom = embaixo ? 'auto' : `${p.bottom - c.top + 6}px`;
      el.style.left = `${Math.max(0, Math.min(c.left - p.left - 8, p.width - el.offsetWidth))}px`;
    };
    colocar();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', colocar);
    return () => vv?.removeEventListener('resize', colocar);
  });

  // A linha marcada pelas setas fica à vista (sem rolar a página).
  useLayoutEffect(() => {
    const l = lista.current, on = l?.querySelector<HTMLElement>('.on');
    if (!l || !on) return;
    if (on.offsetTop < l.scrollTop) l.scrollTop = on.offsetTop;
    else if (on.offsetTop + on.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = on.offsetTop + on.offsetHeight - l.clientHeight;
  }, [marcado, opcoes.tipo]);

  // O tipo escolhido também (são cinco: no celular a fila rola para o lado).
  useLayoutEffect(() => {
    const l = tipos.current, on = l?.querySelector<HTMLElement>('.on');
    if (l && on) l.scrollLeft = on.offsetLeft - l.offsetLeft - (l.clientWidth - on.offsetWidth) / 2;
  }, [opcoes.tipo]);

  const n = opcoes.itens.length;
  return (
    // onMouseDown: não tira o cursor do texto nem fecha o teclado.
    <div className="pop barra-menu" role="group" aria-label="Inserir referência" ref={caixa} onMouseDown={(ev) => ev.preventDefault()}>
      <div className="barra-tipos" ref={tipos}>
        {TIPOS.map((t) => <button type="button" key={t.v} className={opcoes.tipo === t.v ? 'on' : ''} aria-pressed={opcoes.tipo === t.v} onClick={() => onTipo(t.v)}>/{t.l.toLowerCase()}</button>)}
      </div>
      <div className="barra-lista" role="listbox" aria-label={tipoInfo(opcoes.tipo).pl} ref={lista}>
        {opcoes.itens.map((f, i) => (
          <button type="button" key={f.id} role="option" aria-selected={marcado === i} className={`pop-item${marcado === i ? ' on' : ''}`} onClick={() => onEscolher(i)}>
            <span>{f.nome || 'Sem nome'}</span><small>{categoria(f).l.toLowerCase()}</small>
          </button>
        ))}
        <button type="button" role="option" aria-selected={marcado === n} className={`pop-item criar${marcado === n ? ' on' : ''}`} onClick={() => onEscolher(n)}>
          <span>+ Criar {tipoInfo(opcoes.tipo).l.toLowerCase()}{opcoes.criar && ` “${opcoes.criar}”`}</span>
        </button>
      </div>
    </div>
  );
}
