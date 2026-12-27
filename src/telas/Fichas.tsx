import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { FASES, type Fase, type Ficha, type TipoFicha } from '../data.ts';
import { atualizarFicha, buscarFichas, categoria, CATEGORIAS, CORES_FICHA, fichasArquivadas, fichasDoLivro, GRUPOS, moverEvento, novaFicha, tipoDaArea, tipoInfo, TIPOS } from '../fichas.ts';
import { Figura } from '../Figura.tsx';
import { fotoDe } from '../imagens.ts';
import { novoId } from '../livros.ts';
import { contarLugares } from '../referencias.ts';
import { ir, useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { CartaoGuia } from '../Tutoriais.tsx';
import { avisar, Icon, Sheet, type IconName } from '../ui.tsx';
import { emLugares } from './Aparece.tsx';

export const ICONE_FICHA: Record<TipoFicha, IconName> = { personagem: 'pessoa', local: 'local', clima: 'clima', objeto: 'objeto', evento: 'evento' };
const DICA: Record<TipoFicha, string> = {
  personagem: 'Comece só com o nome. O resto você completa quando quiser.',
  local: 'Lugares da história, reais ou inventados.',
  clima: 'O tempo lá fora e o que a cena faz sentir.',
  objeto: 'O que passa de mão em mão, guarda um segredo ou muda a história.',
  evento: 'O que aconteceu antes, durante ou depois da história.',
};

const ABAS: [string, string][] = [...TIPOS.map((t) => [t.area, t.pl] as [string, string]), ['imagens', 'Imagens'], ['relacoes', 'Relações']];

/** Seletor do topo: Personagens · Locais · Climas · Objetos · Eventos · Imagens · Relações. Rola para o lado até a aba atual. */
export function AbasFichas({ livroId, atual }: { livroId: string; atual: string }) {
  const fila = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = fila.current, on = el?.querySelector<HTMLElement>('.on');
    // a anterior fica à vista, para mostrar que há mais dos dois lados
    if (el && on && on.offsetLeft + on.offsetWidth > el.offsetLeft + el.clientWidth) el.scrollLeft = on.offsetLeft - el.offsetLeft - 90;
  }, [atual]);
  return (
    <div className="row abas-fichas" role="tablist" ref={fila}>
      {ABAS.map(([a, l]) => <button key={a} role="tab" aria-selected={atual === a} className={`chip${atual === a ? ' on' : ''}`} onClick={() => atual !== a && ir({ tela: 'area', id: livroId, area: a }, true)}>{l}</button>)}
    </div>
  );
}

/** Quadrinho da ficha: a foto ou, sem ela, a inicial do nome. */
export function Inicial({ ficha }: { ficha: Ficha }) {
  const foto = fotoDe(useApp().dados, ficha);
  if (foto) return <span className="av foto" aria-hidden="true"><Figura imagem={foto} enfeite /></span>;
  return <span className="av" aria-hidden="true" style={{ background: CORES_FICHA[ficha.cor % CORES_FICHA.length] }}>{[...ficha.nome.trim()][0]?.toUpperCase() ?? '?'}</span>;
}

/** Antes, durante ou depois da história (eventos). */
export function EscolherFase({ fase, mudar }: { fase: Fase; mudar: (f: Fase) => void }) {
  return <div className="fases" role="group" aria-label="Quando, em relação à história">{FASES.map((x) => <button key={x.v} type="button" aria-label={x.titulo} aria-pressed={fase === x.v} className={fase === x.v ? 'on' : ''} onClick={() => mudar(x.v)}>{x.l}</button>)}</div>;
}

/** Folha para criar: nome e função/categoria (e a fase, no evento). Abre a ficha pronta para completar; com `aoCriar` (editor), quem chamou decide. */
export function NovaFicha({ livroId, tipo, nome: sugerido = '', aoCriar, onClose }: { livroId: string; tipo: TipoFicha; nome?: string; aoCriar?: (f: Ficha) => void; onClose: () => void }) {
  const { dados, mudar } = useApp();
  const info = tipoInfo(tipo);
  const [nome, setNome] = useState(sugerido);
  const [cat, setCat] = useState(() => categoria({ tipo, categoria: '' }).v);
  const [fase, setFase] = useState<Fase>('durante');
  const criar = () => {
    if (!nome.trim()) return;
    const f = novaFicha(dados.fichas, livroId, tipo, Date.now(), novoId(), { nome, categoria: cat, fase });
    mudar((d) => ({ ...d, fichas: [...d.fichas, f] }));
    if (aoCriar) return aoCriar(f);
    onClose();
    ir({ tela: 'ficha', id: livroId, area: info.area, ficha: f.id });
  };
  return (
    <Sheet titulo={info.novo} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); criar(); }}>
        <div className="field"><label htmlFor="nf">Nome</label><input id="nf" className="inp grande" autoFocus autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
        <div className="field"><span>{info.rotulo}</span><div className="wrapchips">{CATEGORIAS[tipo].map((c) => <button key={c.v} type="button" aria-pressed={cat === c.v} className={`chip${cat === c.v ? ' on' : ''}`} onClick={() => setCat(c.v)}>{c.l}</button>)}</div></div>
        {tipo === 'evento' && <div className="field"><span>Quando, em relação à história</span><EscolherFase fase={fase} mudar={setFase} /></div>}
        <button className="btn full" disabled={!nome.trim()}>Criar ficha</button>
      </form>
    </Sheet>
  );
}

/** Lista de fichas (prévia P5): personagens agrupados por função e eventos por fase; os outros tipos, por nome. Filtro por categoria. */
export function Fichas({ livroId, area }: { livroId: string; area: string }) {
  const { dados, mudar } = useApp();
  const tipo = tipoDaArea(area) ?? 'personagem';
  const info = tipoInfo(tipo);
  const livro = dados.livros.find((l) => l.id === livroId);
  const [filtro, setFiltro] = useState('');
  const [q, setQ] = useState<string | null>(null);
  const [nova, setNova] = useState(false);
  const [reordenar, setReordenar] = useState(false);
  const [verArquivadas, setVerArquivadas] = useState(false);
  const todas = fichasDoLivro(dados.fichas, livroId, tipo);
  const onde = useMemo(() => contarLugares({ capitulos: dados.capitulos, cenas: dados.cenas, rascunhos: dados.rascunhos }, livroId), [dados.capitulos, dados.cenas, dados.rascunhos, livroId]);
  const arquivadas = fichasArquivadas(dados.fichas, livroId, tipo);
  const usadas = tipo === 'personagem' ? [] : CATEGORIAS[tipo].filter((c) => todas.some((f) => categoria(f).v === c.v));
  const temFicticio = todas.some((f) => f.ficticio);
  // se a última ficha da categoria saiu, o filtro volta para "Todos"
  const ativo = (filtro === 'ficticio' && temFicticio) || usadas.some((c) => c.v === filtro) ? filtro : '';
  const divisoes: [string, (f: Ficha) => boolean][] = tipo === 'personagem' ? GRUPOS.map((g) => [g, (f) => categoria(f).pl === g]) : tipo === 'evento' ? FASES.map((x) => [x.titulo, (f) => f.fase === x.v]) : [['', () => true]];
  const porGrupo = (fs: Ficha[]) => divisoes.map(([g, cabe]) => [g, fs.filter(cabe)] as const).filter(([, xs]) => xs.length);
  const daParaReordenar = tipo === 'evento' && porGrupo(todas).some(([, fs]) => fs.length > 1);
  const arrumando = reordenar && daParaReordenar;
  const alternarOrdem = () => { setReordenar(!arrumando); setFiltro(''); setQ(null); if (arrumando) avisar('Ordem salva'); };
  const lista = buscarFichas(todas, q ?? '').filter((f) => !ativo || (ativo === 'ficticio' ? f.ficticio : categoria(f).v === ativo));
  const grupos = porGrupo(lista);
  const temFiltros = usadas.length + (temFicticio ? 1 : 0) > 1;
  return (
    <>
      <Topo
        cima={livro?.titulo ?? 'Livro'}
        tela="Fichas"
        menu={[...(daParaReordenar ? [{ ic: 'ordem' as const, t: arrumando ? 'Terminar de reordenar' : 'Reordenar', fn: alternarOrdem }] : []), { ic: 'arquivo', t: arquivadas.length ? `Ver arquivadas (${arquivadas.length})` : 'Ver arquivadas', off: !arquivadas.length, fn: () => setVerArquivadas(true) }]}
        busca={{ ic: 'busca', t: 'Buscar fichas', off: !todas.length, fn: () => { setQ(q ?? ''); setReordenar(false); } }}
      />
      {q !== null && <div className="busca"><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar em ${info.pl.toLowerCase()}`} aria-label="Buscar" /><button className="ib" aria-label="Fechar busca" onClick={() => setQ(null)}><Icon n="fechar" /></button></div>}
      <main className={`scroll${q !== null ? ' com-busca' : ''}`}>
        <AbasFichas livroId={livroId} atual={info.area} />
        <CartaoGuia id="fichas" />
        {(temFiltros || arrumando) && (
          <div className="barra-filtro" style={{ marginBottom: 10 }}>
            <div className="row">
              {temFiltros && [{ v: '', pl: 'Todos' }, ...usadas, ...(temFicticio ? [{ v: 'ficticio', pl: 'Fictícios' }] : [])].map((c) => <button key={c.v} aria-pressed={ativo === c.v} className={`chip${ativo === c.v ? ' on' : ''}`} onClick={() => { setFiltro(c.v); setReordenar(false); }}>{c.pl}</button>)}
            </div>
            {arrumando && <button className="chip fixo on" onClick={alternarOrdem}>Pronto</button>}
          </div>
        )}
        {todas.length === 0 ? (
          <div className="vazio">
            <div className="ic"><Icon n={ICONE_FICHA[tipo]} /></div>
            <b>Nenhum {info.l.toLowerCase()} ainda</b>
            {DICA[tipo]}
            <div style={{ marginTop: 16 }}><button className="btn" onClick={() => setNova(true)}><Icon n="mais" /> {info.novo}</button></div>
          </div>
        ) : (
          grupos.map(([g, fs]) => (
            <section key={g}>
              {g && <div className="lbl">{g}</div>}
              <div className="stack">
                {fs.map((f, i) => {
                  const cartao = (
                    <>
                      <Inicial ficha={f} />
                      <span className="info"><b>{f.nome || 'Sem nome'}</b><span className="meta">{[f.tipo === 'evento' && f.campos.quando?.trim(), categoria(f).l, f.resumo.trim()].filter(Boolean).join(' · ')}</span>{onde.has(f.id) && <span className="refs">{emLugares(onde.get(f.id)!)}</span>}</span>
                    </>
                  );
                  if (!arrumando) return <button key={f.id} className="card ficha" onClick={() => ir({ tela: 'ficha', id: livroId, area: info.area, ficha: f.id })}>{cartao}</button>;
                  const mover = (delta: -1 | 1) => mudar((d) => ({ ...d, fichas: moverEvento(d.fichas, f.id, delta) }));
                  return (
                    <div key={f.id} className="card ficha reord">
                      {cartao}
                      <span className="mv">
                        <button aria-label={`Subir ${f.nome}`} disabled={i === 0} onClick={() => mover(-1)}>▲</button>
                        <button aria-label={`Descer ${f.nome}`} disabled={i === fs.length - 1} onClick={() => mover(1)}>▼</button>
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
        {todas.length > 0 && lista.length === 0 && <div className="vazio">Nenhuma ficha com essa busca.</div>}
      </main>
      {nova && <NovaFicha livroId={livroId} tipo={tipo} onClose={() => setNova(false)} />}
      {verArquivadas && (
        <Sheet titulo="Fichas arquivadas" onClose={() => setVerArquivadas(false)}>
          <div className="menu">
            {arquivadas.map((f) => (
              <button key={f.id} onClick={() => { mudar((d) => ({ ...d, fichas: atualizarFicha(d.fichas, f.id, { arquivada: false }, Date.now()) })); avisar('Ficha de volta à lista'); if (arquivadas.length === 1) setVerArquivadas(false); }}>
                <span className="ic"><Icon n="arquivo" /></span>{f.nome || 'Sem nome'}<span className="meta" style={{ marginLeft: 'auto' }}>desarquivar</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}
