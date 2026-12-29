/** Leitor (F8, prévia P6): páginas de verdade, tela limpa e os controles ao tocar no meio. Lê o próprio livro e os da Comunidade. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as PonteiroReact, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { doLivro, numero } from '../capitulos.ts';
import type { Imagem, Leitura, Lendo, Ponto } from '../data.ts';
import { ativo } from '../editorAtivo.ts';
import { Figura } from '../Figura.tsx';
import { imagensDoLivro } from '../imagens.ts';
import { LETRA_IMAGEM } from '../imagensDoc.ts';
import { comTexto, inicioDePalavra, localizar, marcasEm, ponto, porcento, rotuloCap, type CapLido } from '../leitura.ts';
import { medir, type Medidas } from '../paginas.ts';
import { mapaFichas, type MapaFichas } from '../refsDoc.ts';
import { ir, useApp } from '../store.tsx';
import { TextoLeitura } from '../TextoLeitura.tsx';
import { Topo } from '../Topo.tsx';
import { avisar, Icon, Sheet, TelaCheia, Vidro } from '../ui.tsx';

export function Leitor({ livroId }: { livroId: string }) {
  const { dados, mudar } = useApp();
  const livro = dados.livros.find((l) => l.id === livroId && l.excluidoEm === null);
  const todos = useMemo(() => doLivro(dados.capitulos, livroId), [dados.capitulos, livroId]);
  const caps = useMemo(() => comTexto(todos), [todos]);
  // só muda quando um nome muda: guardar o lugar da leitura não pode refazer as páginas
  const doLivroAqui = dados.fichas.filter((f) => f.livroId === livroId);
  const nomes = JSON.stringify(doLivroAqui.map((f) => [f.id, f.nome]));
  const fichas = useMemo(() => mapaFichas(doLivroAqui), [nomes]);
  const imagens = useMemo(() => new Map(imagensDoLivro(dados.imagens, livroId).map((x) => [x.id, x])), [dados.imagens, livroId]);
  if (livro && caps.length) {
    return (
      <Paginas
        titulo={livro.titulo} todos={todos} caps={caps} numeroDe={(c) => numero(todos, c)} fichas={fichas} imagens={imagens}
        lendo={livro.lendo}
        mudarLendo={(fn) => mudar((d) => ({ ...d, livros: d.livros.map((l) => (l.id === livroId ? { ...l, lendo: fn(l.lendo) } : l)) }))}
        acoes={(cap, letra) => (
          <>
            <button className="btn ghost" onClick={() => { ativo.alvo = { chave: cap, letra }; ir({ tela: 'editor', id: livroId, cap }); }}>Editar este trecho</button>
            <button className="btn ghost" onClick={() => ir({ tela: 'ia', id: livroId, alvo: `cap.${cap}` })}>Copiar p/ IA</button>
          </>
        )}
      />
    );
  }
  return (
    <>
      <Topo cima={livro?.titulo ?? 'Biblioteca'} tela="Ler" casa />
      <main className="scroll">
        <div className="vazio">
          <div className="ic"><Icon n="livro" /></div>
          <b>{livro ? 'Ainda não há texto para ler' : 'Livro não encontrado'}</b>
          {livro && 'Escreva um capítulo e ele aparece aqui, em páginas.'}
          <div style={{ marginTop: 16 }}><button className="btn ghost" onClick={() => ir(livro ? { tela: 'area', id: livroId, area: 'capitulos' } : { tela: 'biblioteca' })}>{livro ? 'Ir para Capítulos' : 'Ir para a Biblioteca'}</button></div>
        </div>
      </main>
    </>
  );
}

const MARGENS = { estreita: 16, media: 26, larga: 40 };
const LINHAS = { junto: 1.45, normal: 1.65, solto: 1.9 };
type Onde = { pos: number; trecho?: string } | 'fim';

/** O que o leitor precisa de um livro. `caps`: os que têm texto; `todos`, com os vazios, é para o índice. Tudo aqui precisa ser o mesmo entre uma página e outra. */
interface LivroAberto<C extends CapLido> {
  titulo: string;
  todos: C[];
  caps: C[];
  /** Número do capítulo; 0 = sem número (um prólogo). */
  numeroDe: (c: C) => number;
  fichas: MapaFichas;
  imagens: ReadonlyMap<string, Imagem>;
  lendo: Lendo;
  mudarLendo: (fn: (l: Lendo) => Lendo) => void;
  /** Aviso ao passar da última página. */
  fim?: string;
  /** Botões embaixo dos controles. `letra`: a primeira que se vê na página. */
  acoes: (cap: string, letra: number) => ReactNode;
}
export function Paginas<C extends CapLido>({ titulo, todos, caps, numeroDe, fichas, imagens, lendo, mudarLendo, fim = 'Fim do livro', acoes }: LivroAberto<C>) {
  const { dados, mudar } = useApp();
  const ap = dados.ajustes.leitura;

  // abre onde pediram (editor, página do capítulo) ou onde a leitura parou
  const [inicio] = useState<{ cap: string; pos: number; trecho?: string } | null>(() => ativo.ler ?? lendo.onde);
  useEffect(() => { ativo.ler = null; }, []);
  const [capId, setCapId] = useState(() => (caps.find((c) => c.id === inicio?.cap) ?? caps[0]).id);
  const i = Math.max(0, caps.findIndex((c) => c.id === capId));
  const cap = caps[i];
  const n = numeroDe(cap);
  /** O lugar da leitura. A página é consequência dele: muda com a letra e com a tela, o lugar não. */
  const onde = useRef<Onde>(inicio?.cap === cap.id ? inicio : { pos: 0 });

  const vp = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const medidas = useRef<Medidas | null>(null);
  const [v, setV] = useState({ pagina: 0, total: 1, ini: 0, fim: Infinity });
  const [refazer, setRefazer] = useState(0);

  const mostrar = (m: Medidas, pagina: number, ini = m.primeira(pagina)) => {
    onde.current = { pos: ini };
    setV({ pagina, total: m.total, ini: m.primeira(pagina), fim: pagina < m.total - 1 ? m.primeira(pagina + 1) : Infinity });
  };
  useLayoutEffect(() => {
    terminar.current();
    const largura = vp.current!.clientWidth;
    vp.current!.style.setProperty('--w', `${largura}px`);
    vp.current!.style.setProperty('--h', `${vp.current!.clientHeight}px`);
    const m = medir(flow.current!, corpo.current!, largura);
    medidas.current = m;
    const o = onde.current;
    if (o === 'fim') return mostrar(m, m.total - 1);
    const pos = localizar(m.texto, o);
    mostrar(m, pos ? m.paginaDe(pos) : 0, pos);
  }, [cap.id, cap.conteudo, cap.titulo, fichas, imagens, ap.fonte, ap.tamanho, ap.margem, ap.linhas, ap.justificado, refazer]);
  // girou a tela, mudou a janela ou uma letra acabou de carregar: divide as páginas de novo
  useEffect(() => {
    const el = vp.current!;
    let antes = `${el.clientWidth}x${el.clientHeight}`;
    const o = new ResizeObserver(() => { const t = `${el.clientWidth}x${el.clientHeight}`; if (t !== antes) { antes = t; setRefazer((x) => x + 1); } });
    o.observe(el);
    const letra = () => setRefazer((x) => x + 1);
    document.fonts?.addEventListener?.('loadingdone', letra);
    return () => { o.disconnect(); document.fonts?.removeEventListener?.('loadingdone', letra); };
  }, []);

  /* ---------- guardar onde parou ---------- */
  const guardar = useRef(() => {});
  guardar.current = () => {
    const m = medidas.current, o = onde.current;
    if (!m || o === 'fim') return;
    const de = m.texto.length, p = { ...ponto(cap.id, m.texto, o.pos), ate: Math.min(v.fim, de), de }, a = lendo.onde;
    if (a && a.cap === p.cap && a.pos === p.pos && a.trecho === p.trecho && a.ate === p.ate && a.de === p.de) return;
    mudarLendo((l) => ({ ...l, onde: p }));
  };
  useEffect(() => {
    const t = setTimeout(() => guardar.current(), 500);
    return () => clearTimeout(t);
  }, [cap.id, v.ini, v.fim]);
  useEffect(() => {
    const f = () => guardar.current();
    document.addEventListener('visibilitychange', f);
    return () => { document.removeEventListener('visibilitychange', f); f(); };
  }, []);

  /* ---------- virar a página ---------- */
  const [controles, setControles] = useState(false);
  const [folha, setFolha] = useState<null | 'aa' | 'indice'>(null);
  const [dica, setDica] = useState(() => !lendo.onde);
  useEffect(() => {
    if (!dica) return;
    const t = setTimeout(() => setDica(false), 3200);
    return () => clearTimeout(t);
  }, [dica]);
  /** Acaba na hora com a virada que estiver no meio. */
  const terminar = useRef(() => {});

  function abrir(id: string, o: Onde) {
    onde.current = o;
    if (id === cap.id) setRefazer((x) => x + 1);
    else setCapId(id);
  }
  function virar(d: 1 | -1) {
    terminar.current();
    const p = v.pagina + d, vizinho = caps[i + d];
    const dentro = p >= 0 && p < v.total;
    setDica(false);
    setControles(false);
    // passou da última página depressa: o fim do capítulo também conta como lido
    if (!dentro && d > 0) guardar.current();
    if (!dentro && !vizinho) return avisar(d > 0 ? fim : 'Início do livro');
    const mudou = () => (dentro ? mostrar(medidas.current!, p) : abrir(vizinho.id, d > 0 ? { pos: 0 } : 'fim'));
    const tipo = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'nenhuma' : ap.virada;
    if (tipo === 'nenhuma') return mudou();
    // a página que sai é uma cópia; a que entra é a de verdade
    const nova = vp.current!, velha = nova.cloneNode(true) as HTMLElement;
    velha.setAttribute('aria-hidden', 'true');
    velha.style.zIndex = tipo === 'folhear' && d > 0 ? '2' : '0';
    flushSync(mudou);
    const folhaQueVira = tipo === 'folhear' ? (d > 0 ? velha : nova) : null;
    folhaQueVira?.classList.add('virando');
    palco.current!.append(velha);
    const opcoes = { duration: tipo === 'folhear' ? 520 : 320, easing: tipo === 'folhear' ? 'cubic-bezier(.4,.1,.3,1)' : 'ease' };
    const virada = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-90deg)' }];
    const lado = (a: number, b: number) => [{ transform: `translateX(${a}%)` }, { transform: `translateX(${b}%)` }];
    const animacoes = tipo === 'deslizar'
      ? [velha.animate(lado(0, -100 * d), opcoes), nova.animate(lado(100 * d, 0), opcoes)]
      : [folhaQueVira!.animate(d > 0 ? virada : [...virada].reverse(), opcoes)];
    const acaba = () => { terminar.current = () => {}; animacoes.forEach((a) => a.cancel()); nova.classList.remove('virando'); velha.remove(); };
    terminar.current = acaba;
    animacoes[0].onfinish = acaba;
  }
  useEffect(() => () => terminar.current(), []);

  /** Imagem do texto aberta em tela cheia. Abre no clique, que vem depois do toque: senão ele cairia nela e já fechava. */
  const [cheia, setCheia] = useState<{ id: string; legenda: string } | null>(null);
  const tocada = useRef<{ id: string; legenda: string } | null>(null);
  const toque = useRef<{ id: number; x: number; y: number; t: number } | null>(null);
  const desce = (e: PonteiroReact) => { tocada.current = null; toque.current = e.isPrimary && e.button === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp } : null; };
  const sobe = (e: PonteiroReact) => {
    const a = toque.current;
    toque.current = null;
    if (!a || a.id !== e.pointerId) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (e.pointerType !== 'mouse' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return virar(dx < 0 ? 1 : -1);
    // escolhendo texto ou segurando o dedo: não é toque
    if (Math.hypot(dx, dy) > 12 || e.timeStamp - a.t > 500 || getSelection()?.toString()) return;
    if (controles) return setControles(false);
    const x = e.clientX / innerWidth;
    if (x < 0.25) virar(-1);
    else if (x > 0.75) virar(1);
    else {
      setDica(false);
      const figura = (e.target as Element).closest<HTMLElement>('figure[data-imagem]');
      if (figura) tocada.current = { id: figura.dataset.imagem!, legenda: figura.querySelector('figcaption')?.textContent ?? '' };
      else setControles(true);
    }
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.sheet, .menu-lista, .cheia')) return;
      const el = e.target instanceof Element ? e.target : document.body, botao = el.closest('button, input');
      if (el.matches('input') && e.key.startsWith('Arrow')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !botao)) { e.preventDefault(); virar(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); virar(-1); }
      else if (e.key === 'Escape' || (e.key === 'Enter' && !botao)) setControles((c) => !c);
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });

  /* ---------- marcadores ---------- */
  const texto = medidas.current?.texto ?? '';
  const aqui = marcasEm(lendo.marcas, cap.id, texto, v.ini, v.fim);
  function marcar() {
    const nova = ponto(cap.id, texto, inicioDePalavra(texto, v.ini, v.fim));
    mudarLendo((l) => ({ ...l, marcas: aqui.length ? l.marcas.filter((m) => !aqui.includes(m)) : [...l.marcas, nova] }));
    avisar(aqui.length ? 'Marcador removido' : 'Marcador adicionado');
  }
  const irPara = (id: string, o: Onde) => { terminar.current(); abrir(id, o); setFolha(null); setControles(false); };
  const setAp = (p: Partial<Leitura>) => mudar((d) => ({ ...d, ajustes: { ...d.ajustes, leitura: { ...d.ajustes.leitura, ...p } } }));

  return (
    <div className={`leitor pg-${ap.pagina} f-${ap.fonte}`}>
      <button className="leitor-chamar" onClick={() => setControles(true)}>Mostrar os controles da leitura</button>
      <div className="leitor-folha" onPointerDown={desce} onPointerUp={sobe} onPointerCancel={() => { toque.current = null; }} onClick={() => { if (tocada.current) setCheia(tocada.current); tocada.current = null; }}>
        <div className="leitor-alto" aria-hidden="true">{v.pagina === 0 ? titulo : rotuloCap(n, cap.titulo)}</div>
        <div className="leitor-palco">
          <div className="leitor-vp" ref={vp} onScroll={(e) => { e.currentTarget.scrollLeft = 0; e.currentTarget.scrollTop = 0; }}>
            <div
              className={`leitor-flow${ap.justificado ? '' : ' solta'}`}
              ref={flow}
              lang="pt-BR"
              style={{ '--m': `${MARGENS[ap.margem]}px`, fontSize: ap.tamanho, lineHeight: LINHAS[ap.linhas], transform: `translateX(calc(var(--w) * ${-v.pagina}))` } as React.CSSProperties}
            >
              <header>{n > 0 && <span>Capítulo {n}</span>}{cap.titulo && <h2>{cap.titulo}</h2>}</header>
              <div ref={corpo}><TextoLeitura doc={cap.conteudo} fichas={fichas} imagens={imagens} /></div>
            </div>
          </div>
          <div className="leitor-copia" ref={palco} />
        </div>
        <div className="leitor-pe" aria-hidden="true">{v.pagina + 1} de {v.total}</div>
        {dica && <div className="leitor-dica" aria-hidden="true"><div>‹ voltar</div><div>controles</div><div>avançar ›</div></div>}
      </div>

      {controles && (
        <>
          <Topo
            cima={titulo}
            tela={rotuloCap(n, n ? '' : cap.titulo)}
            casa
            direita={
              <>
                <button className="ib" aria-label="Índice" onClick={() => setFolha('indice')}><Icon n="lista" /></button>
                <button className={`ib marca${aqui.length ? ' tem' : ''}`} aria-label="Marcador" aria-pressed={aqui.length > 0} onClick={marcar}><Icon n="marcador" /></button>
                <button className="ib aa" aria-label="Aparência da leitura" onClick={() => setFolha('aa')}>Aa</button>
              </>
            }
          />
          <div className="leitor-base">
            <Vidro />
            <div className="linha"><span>Página {v.pagina + 1} de {v.total} do capítulo</span><b>{porcento(caps, i, Math.min(1, v.fim / Math.max(1, texto.length)))}% do livro</b></div>
            <input type="range" min={0} max={v.total - 1} value={v.pagina} disabled={v.total < 2} aria-label="Página do capítulo" aria-valuetext={`Página ${v.pagina + 1} de ${v.total}`} onChange={(e) => mostrar(medidas.current!, Number(e.target.value))} />
            <div className="row2">
              {/* a página pode começar no espaço que sobrou do parágrafo anterior: vale a primeira letra que se vê */}
              {acoes(cap.id, v.ini + Math.max(0, texto.slice(v.ini, v.fim).search(/\S/)))}
            </div>
          </div>
        </>
      )}

      {cheia && imagens.has(cheia.id) && <TelaCheia titulo={cheia.legenda || imagens.get(cheia.id)!.titulo.trim()} onClose={() => setCheia(null)}><Figura imagem={imagens.get(cheia.id)!} inteira /></TelaCheia>}
      {folha === 'indice' && <Indice titulo={titulo} todos={todos} numeroDe={numeroDe} marcadores={lendo.marcas} atual={cap.id} onIr={irPara} onClose={() => setFolha(null)} />}
      {folha === 'aa' && <Aparencia ap={ap} set={setAp} onClose={() => setFolha(null)} />}
    </div>
  );
}

function Indice<C extends CapLido>({ titulo, todos, numeroDe, marcadores, atual, onIr, onClose }: Pick<LivroAberto<C>, 'titulo' | 'todos' | 'numeroDe'> & { marcadores: Ponto[]; atual: string; onIr: (cap: string, onde: Onde) => void; onClose: () => void }) {
  const legiveis = new Set(comTexto(todos).map((c) => c.id));
  const ordem = new Map(todos.map((c, k) => [c.id, k]));
  const marcas = marcadores.filter((m) => legiveis.has(m.cap)).sort((a, b) => ordem.get(a.cap)! - ordem.get(b.cap)! || a.pos - b.pos);
  const rotuloMarca = (id: string) => { const c = todos[ordem.get(id)!], n = numeroDe(c); return rotuloCap(n, n ? '' : c.titulo); };
  // o trecho guardado pode acabar no meio de uma palavra
  const trecho = (m: Ponto) => m.trecho.replaceAll(LETRA_IMAGEM, ' ').trim().replace(/(?<=\s\S+\s.*)\s\S*$/, '');
  return (
    <Sheet titulo={`Índice · ${titulo}`} onClose={onClose}>
      <div className="leitor-indice">
        {todos.map((c) => (
          <button key={c.id} className={c.id === atual ? 'on' : ''} aria-current={c.id === atual || undefined} disabled={!legiveis.has(c.id)} onClick={() => onIr(c.id, { pos: 0 })}>
            <span>{numeroDe(c) ? `${numeroDe(c)}. ` : ''}{c.titulo || 'Sem título'}</span><small>{!legiveis.has(c.id) ? 'sem texto' : c.id === atual ? 'lendo' : ''}</small>
          </button>
        ))}
      </div>
      {marcas.length > 0 && (
        <>
          <div className="lbl">Marcadores</div>
          <div className="leitor-indice">
            {marcas.map((m) => <button key={`${m.cap}.${m.pos}`} onClick={() => onIr(m.cap, m)}><span>{rotuloMarca(m.cap)}{trecho(m) && <em> · “{trecho(m)}…”</em>}</span><small>ir</small></button>)}
          </div>
        </>
      )}
    </Sheet>
  );
}

function Aparencia({ ap, set, onClose }: { ap: Leitura; set: (p: Partial<Leitura>) => void; onClose: () => void }) {
  const grupo = <K extends keyof Leitura>(nome: string, k: K, op: [Leitura[K], string][]) => (
    <>
      <div className="lbl">{nome}</div>
      <div className="leitor-op" role="group" aria-label={nome}>
        {op.map(([valor, l]) => <button key={l} className={`${ap[k] === valor ? 'on ' : ''}${k === 'fonte' ? `f-${valor}` : ''}`} aria-pressed={ap[k] === valor} onClick={() => set({ [k]: valor } as Partial<Leitura>)}>{l}</button>)}
      </div>
    </>
  );
  return (
    <Sheet titulo="Aparência da leitura" onClose={onClose}>
      <div className="lbl leitor-aa">Cor da página</div>
      <div className="leitor-cores" role="group" aria-label="Cor da página">
        {([['branca', 'Branca'], ['papel', 'Papel antigo'], ['preta', 'Preta']] as const).map(([c, l]) => <button key={c} className={`pg-${c}${ap.pagina === c ? ' on' : ''}`} aria-label={l} title={l} aria-pressed={ap.pagina === c} onClick={() => set({ pagina: c })} />)}
      </div>
      {grupo('Fonte', 'fonte', [['literaria', 'Literária'], ['simples', 'Simples']])}
      <div className="lbl">Tamanho · {ap.tamanho}</div>
      <div className="leitor-op">
        <button aria-label="Diminuir a letra" disabled={ap.tamanho <= 13} onClick={() => set({ tamanho: ap.tamanho - 1 })}>A−</button>
        <button aria-label="Aumentar a letra" disabled={ap.tamanho >= 24} onClick={() => set({ tamanho: ap.tamanho + 1 })}>A+</button>
      </div>
      {grupo('Margens', 'margem', [['estreita', 'Estreita'], ['media', 'Média'], ['larga', 'Larga']])}
      {grupo('Entrelinhas', 'linhas', [['junto', 'Junto'], ['normal', 'Normal'], ['solto', 'Solto']])}
      {grupo('Alinhamento', 'justificado', [[true, 'Justificado'], [false, 'À esquerda']])}
      {grupo('Virar página', 'virada', [['folhear', 'Folhear'], ['deslizar', 'Deslizar'], ['nenhuma', 'Sem animação']])}
      <p className="meta" style={{ margin: '12px 4px 0' }}>“Sem animação” é usado sozinho quando o aparelho pede menos movimento.</p>
    </Sheet>
  );
}
