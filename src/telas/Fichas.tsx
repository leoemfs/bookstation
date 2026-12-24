import { useMemo, useState } from 'react';
import type { Ficha, TipoFicha } from '../data.ts';
import { atualizarFicha, buscarFichas, categoria, CATEGORIAS, CORES_FICHA, fichasArquivadas, fichasDoLivro, GRUPOS, novaFicha, tipoDaArea, tipoInfo, TIPOS } from '../fichas.ts';
import { novoId } from '../livros.ts';
import { contarLugares } from '../referencias.ts';
import { ir, useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { avisar, Icon, Sheet, type IconName } from '../ui.tsx';
import { emLugares } from './Aparece.tsx';

export const ICONE_FICHA: Record<TipoFicha, IconName> = { personagem: 'pessoa', local: 'local', clima: 'clima' };
const DICA: Record<TipoFicha, string> = {
  personagem: 'Comece só com o nome. O resto você completa quando quiser.',
  local: 'Lugares da história, reais ou inventados.',
  clima: 'O tempo lá fora e o que a cena faz sentir.',
};

const ABAS: [string, string][] = [...TIPOS.map((t) => [t.area, t.pl] as [string, string]), ['imagens', 'Imagens'], ['relacoes', 'Relações']];

/** Seletor do topo: Personagens · Locais · Climas · Imagens · Relações. */
export function AbasFichas({ livroId, atual }: { livroId: string; atual: string }) {
  return (
    <div className="row abas-fichas" role="tablist" ref={(el) => { const on = el?.querySelector<HTMLElement>('.on'); if (el && on && on.offsetLeft + on.offsetWidth > el.offsetLeft + el.clientWidth) el.scrollLeft = el.scrollWidth; }}>
      {ABAS.map(([a, l]) => <button key={a} role="tab" aria-selected={atual === a} className={`chip${atual === a ? ' on' : ''}`} onClick={() => atual !== a && ir({ tela: 'area', id: livroId, area: a }, true)}>{l}</button>)}
    </div>
  );
}

export function Inicial({ ficha }: { ficha: Ficha }) {
  return <span className="av" aria-hidden="true" style={{ background: CORES_FICHA[ficha.cor % CORES_FICHA.length] }}>{[...ficha.nome.trim()][0]?.toUpperCase() ?? '?'}</span>;
}

/** Folha para criar: nome e função/categoria. Abre a ficha pronta para completar; com `aoCriar` (editor), quem chamou decide. */
export function NovaFicha({ livroId, tipo, nome: sugerido = '', aoCriar, onClose }: { livroId: string; tipo: TipoFicha; nome?: string; aoCriar?: (f: Ficha) => void; onClose: () => void }) {
  const { dados, mudar } = useApp();
  const info = tipoInfo(tipo);
  const [nome, setNome] = useState(sugerido);
  const [cat, setCat] = useState(() => categoria({ tipo, categoria: '' }).v);
  const criar = () => {
    if (!nome.trim()) return;
    const f = novaFicha(dados.fichas, livroId, tipo, Date.now(), novoId(), { nome, categoria: cat });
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
        <button className="btn full" disabled={!nome.trim()}>Criar ficha</button>
      </form>
    </Sheet>
  );
}

/** Lista de fichas (prévia P5): personagens agrupados; locais e climas com filtro por categoria. */
export function Fichas({ livroId, area }: { livroId: string; area: string }) {
  const { dados, mudar } = useApp();
  const tipo = tipoDaArea(area) ?? 'personagem';
  const info = tipoInfo(tipo);
  const livro = dados.livros.find((l) => l.id === livroId);
  const [filtro, setFiltro] = useState('');
  const [q, setQ] = useState<string | null>(null);
  const [nova, setNova] = useState(false);
  const [verArquivadas, setVerArquivadas] = useState(false);
  const todas = fichasDoLivro(dados.fichas, livroId, tipo);
  const onde = useMemo(() => contarLugares({ capitulos: dados.capitulos, cenas: dados.cenas, rascunhos: dados.rascunhos }, livroId), [dados.capitulos, dados.cenas, dados.rascunhos, livroId]);
  const arquivadas = fichasArquivadas(dados.fichas, livroId, tipo);
  const usadas = tipo === 'personagem' ? [] : CATEGORIAS[tipo].filter((c) => todas.some((f) => categoria(f).v === c.v));
  const temFicticio = todas.some((f) => f.ficticio);
  // se a última ficha da categoria saiu, o filtro volta para "Todos"
  const ativo = (filtro === 'ficticio' && temFicticio) || usadas.some((c) => c.v === filtro) ? filtro : '';
  const lista = buscarFichas(todas, q ?? '').filter((f) => !ativo || (ativo === 'ficticio' ? f.ficticio : categoria(f).v === ativo));
  const grupos: [string, Ficha[]][] = tipo === 'personagem' ? GRUPOS.map((g): [string, Ficha[]] => [g, lista.filter((f) => categoria(f).pl === g)]).filter(([, fs]) => fs.length) : lista.length ? [['', lista]] : [];
  return (
    <>
      <Topo cima={livro?.titulo ?? 'Livro'} tela="Fichas" direita={todas.length > 0 ? <button className="ib" aria-label={q === null ? 'Buscar fichas' : 'Fechar busca'} onClick={() => setQ(q === null ? '' : null)}><Icon n={q === null ? 'busca' : 'fechar'} /></button> : undefined} />
      {q !== null && <div className="busca"><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Buscar em ${info.pl.toLowerCase()}`} aria-label="Buscar" /></div>}
      <main className={`scroll${q !== null ? ' com-busca' : ''}`}>
        <AbasFichas livroId={livroId} atual={info.area} />
        {usadas.length + (temFicticio ? 1 : 0) > 1 && (
          <div className="row" style={{ marginBottom: 10 }}>
            {[{ v: '', pl: 'Todos' }, ...usadas, ...(temFicticio ? [{ v: 'ficticio', pl: 'Fictícios' }] : [])].map((c) => <button key={c.v} aria-pressed={ativo === c.v} className={`chip${ativo === c.v ? ' on' : ''}`} onClick={() => setFiltro(c.v)}>{c.pl}</button>)}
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
                {fs.map((f) => (
                  <button key={f.id} className="card ficha" onClick={() => ir({ tela: 'ficha', id: livroId, area: info.area, ficha: f.id })}>
                    <Inicial ficha={f} />
                    <span className="info"><b>{f.nome || 'Sem nome'}</b><span className="meta">{categoria(f).l}{f.resumo.trim() && ` · ${f.resumo.trim()}`}</span>{onde.has(f.id) && <span className="refs">{emLugares(onde.get(f.id)!)}</span>}</span>
                  </button>
                ))}
              </div>
            </section>
          ))
        )}
        {todas.length > 0 && lista.length === 0 && <div className="vazio">Nenhuma ficha com essa busca.</div>}
        {arquivadas.length > 0 && <div className="meta" style={{ margin: '12px 2px' }}>Arquivadas: {arquivadas.length} · <button className="link-btn" onClick={() => setVerArquivadas(true)}>ver</button></div>}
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
