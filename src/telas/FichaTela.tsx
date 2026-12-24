import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Ficha } from '../data.ts';
import { atualizarFicha, caminho, categoria, CATEGORIAS, CORES_FICHA, duplicarFicha, fichaParaLixeira, PERGUNTAS, podeConter, preenchidos, SECOES, tipoInfo, type Secao } from '../fichas.ts';
import { novoId } from '../livros.ts';
import { apareceEm } from '../referencias.ts';
import { ir, useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { avisar, Icon, Sheet } from '../ui.tsx';
import { EscolherFase, Inicial } from './Fichas.tsx';
import { ApareceEm, emLugares } from './Aparece.tsx';
import { LigadoA, RelacoesDaFicha } from './Relacoes.tsx';

/** Caixa de texto que cresce com o que se escreve. */
function Texto({ id, valor, mudar, placeholder, rotulo, className = '' }: { id?: string; valor: string; mudar: (v: string) => void; placeholder: string; rotulo?: string; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ajustar = () => { el.style.height = '0'; el.style.height = `${el.scrollHeight}px`; };
    ajustar();
    addEventListener('resize', ajustar);
    return () => removeEventListener('resize', ajustar);
  }, [valor]);
  return <textarea ref={ref} id={id} rows={1} className={`txt-livre ${className}`} value={valor} placeholder={placeholder} aria-label={rotulo} onChange={(e) => mudar(e.target.value)} />;
}

function Linha({ nome, valor, mudar, placeholder = '—' }: { nome: string; valor: string; mudar: (v: string) => void; placeholder?: string }) {
  const id = useId();
  return <div className="fld"><label htmlFor={id}>{nome}</label><Texto id={id} valor={valor} mudar={mudar} placeholder={placeholder} /></div>;
}

/** Seção que abre e fecha, com contador ("6 de 8"). */
function SecaoAbre({ titulo, n, de, inicio, children }: { titulo: string; n: number; de: number; inicio: boolean; children: ReactNode }) {
  const [aberta, setAberta] = useState(inicio);
  return (
    <div className="sec">
      <button aria-expanded={aberta} onClick={() => setAberta(!aberta)}><span>{titulo}</span><small>{n} de {de} {aberta ? '▴' : '▾'}</small></button>
      {aberta && <div className="body">{children}</div>}
    </div>
  );
}

/** Ficha de personagem, local ou clima (prévia P5), objeto ou evento (prévia da parte 4). Tudo opcional e salvo ao digitar. */
export function FichaTela({ livroId, fichaId }: { livroId: string; fichaId: string }) {
  const { dados, mudar } = useApp();
  const [folha, setFolha] = useState<null | 'menu' | 'excluir' | 'dentro'>(null);
  const [perg, setPerg] = useState(0);
  const f = dados.fichas.find((x) => x.id === fichaId && x.livroId === livroId && x.excluidoEm === null);
  // onde há muitas categorias, a que estava escolhida ao abrir vem primeiro, para não ficar escondida
  const [catInicial] = useState(() => (f ? categoria(f).v : ''));
  if (!f) return (<><Topo cima="Fichas" tela="Ficha" /><main className="scroll"><div className="vazio"><b>Ficha não encontrada</b>Ela pode ter ido para a lixeira.</div></main></>);
  const info = tipoInfo(f.tipo);
  const secoes = SECOES[f.tipo];
  const set = (p: Partial<Omit<Ficha, 'id' | 'livroId' | 'tipo'>>) => mudar((d) => ({ ...d, fichas: atualizarFicha(d.fichas, f.id, p, Date.now()) }));
  const setCampo = (k: string, v: string) => set({ campos: { ...f.campos, [k]: v } });
  const linhas = (s: Secao) => s.campos.map(([k, n]) => <Linha key={k} nome={n} valor={f.campos[k] ?? ''} mudar={(v) => setCampo(k, v)} />);
  const cor = CORES_FICHA[f.cor % CORES_FICHA.length];
  const cat = categoria(f);
  const dentro = caminho(dados.fichas, f);
  const lugares = f.tipo === 'local' || f.tipo === 'clima' ? 0 : apareceEm(dados, f).length;
  const perguntas = PERGUNTAS[f.tipo] ?? [];
  const nome = <Texto className="nome" valor={f.nome} mudar={(v) => set({ nome: v.replace(/\n/g, ' ') })} placeholder="Nome" rotulo="Nome" />;
  const chipsDe = (cs: typeof CATEGORIAS.local) => cs.map((c) => <button key={c.v} aria-pressed={cat.v === c.v} className={`chip${cat.v === c.v ? ' on' : ''}`} onClick={() => set({ categoria: c.v })}>{c.l}</button>);
  const chipsCategoria = <div className="row" style={{ marginBottom: 10 }}>{chipsDe([...CATEGORIAS[f.tipo].filter((c) => c.v === catInicial), ...CATEGORIAS[f.tipo].filter((c) => c.v !== catInicial)])}</div>;
  const descricao = (ph: string) => (
    <div className={`gf${f.resumo.trim() ? ' cheio' : ''}`}><div className="k">Descrição</div><Texto valor={f.resumo} mudar={(v) => set({ resumo: v })} placeholder={ph} rotulo="Descrição" /></div>
  );
  const cabeca = (...meta: (string | undefined)[]) => (
    <div className="fh"><Inicial ficha={f} /><div>{nome}<div className="meta">{meta.map((m) => m?.trim()).filter(Boolean).join(' · ')}</div>{lugares > 0 && <div className="refs">{emLugares(lugares)}</div>}</div></div>
  );
  const pensar = (
    <div className="qcard">
      <b>Perguntas para pensar (opcional)</b>
      <ul>{perguntas.slice(perg, perg + 3).map((p) => <li key={p}>{p}</li>)}</ul>
      <button className="link-btn" onClick={() => setPerg((perg + 3) % perguntas.length)}>mais perguntas</button>
    </div>
  );
  /** Cartões com ícone: perguntas sensoriais do local; causa e consequência do evento. */
  const cartoes = (s: Secao) => (
    <>
      <div className="lbl">{s.t}</div>
      <div className="stack" style={{ gap: 8, marginBottom: 12 }}>
        {s.campos.map(([k, n, ic]) => <div key={k} className="sn"><b aria-hidden="true">{ic}</b><div><small>{n}</small><Texto valor={f.campos[k] ?? ''} mudar={(v) => setCampo(k, v)} placeholder="Toque para descrever" rotulo={n} /></div></div>)}
      </div>
    </>
  );
  const abre = (s: Secao, inicio = false) => <SecaoAbre key={s.k} titulo={s.t} n={preenchidos(f, s)} de={s.campos.length} inicio={inicio}>{linhas(s)}</SecaoAbre>;
  const fechar = () => setFolha(null);

  return (
    <>
      <Topo cima={info.pl} tela={f.nome || 'Sem nome'} />
      <main className="scroll">
        {f.arquivada && <div className="card dica" style={{ padding: 14, marginBottom: 12 }}><span className="ic"><Icon n="arquivo" /></span><span>Ficha arquivada: fora da lista.</span><button className="link-btn" onClick={() => set({ arquivada: false })}>Desarquivar</button></div>}

        {f.tipo === 'personagem' && (
          <>
            {cabeca(cat.l, f.campos.ocupacao)}
            {pensar}
            {secoes.map((s) => s.k === 'bas' ? (
              <SecaoAbre key={s.k} titulo={s.t} n={preenchidos(f, s) + 1 + (f.resumo.trim() ? 1 : 0)} de={s.campos.length + 2} inicio>
                <Linha nome="Em uma frase" valor={f.resumo} mudar={(v) => set({ resumo: v })} placeholder="Aparece na lista" />
                {linhas(s)}
                <div className="fld"><label htmlFor="funcao">Função</label><select id="funcao" value={cat.v} onChange={(e) => set({ categoria: e.target.value })}>{CATEGORIAS.personagem.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}</select></div>
              </SecaoAbre>
            ) : abre(s, s.k === 'per'))}
            <RelacoesDaFicha ficha={f} />
            <LigadoA ficha={f} />
            <ApareceEm ficha={f} />
          </>
        )}

        {f.tipo === 'local' && (
          <>
            <div className="faixa" style={{ background: `linear-gradient(160deg, ${cor}, #101418)` }} aria-hidden="true"><Icon n="local" /></div>
            {nome}
            <button className="crumb" onClick={() => setFolha('dentro')}>Mundo do livro › {dentro.map((p) => `${p.nome || 'Sem nome'} › `).join('')}<b>{f.nome || 'Sem nome'}</b> <em>mudar</em></button>
            <div className="row" style={{ margin: '10px 0' }}>
              {chipsDe(CATEGORIAS.local.filter((c) => c.v === catInicial))}
              <button aria-pressed={f.ficticio} className={`chip${f.ficticio ? ' on' : ''}`} onClick={() => set({ ficticio: !f.ficticio })}>Fictício</button>
              {chipsDe(CATEGORIAS.local.filter((c) => c.v !== catInicial))}
            </div>
            {descricao('Como é este lugar, em poucas frases.')}
            {cartoes(secoes[0])}
            {abre(secoes[1])}
            <LigadoA ficha={f} />
            <ApareceEm ficha={f} />
          </>
        )}

        {f.tipo === 'clima' && (
          <>
            {nome}
            <div className="meta" style={{ margin: '4px 2px 12px' }}>Clima e atmosfera ficam separados: o tempo lá fora e o que a cena faz sentir.</div>
            <div className="row" style={{ marginBottom: 10 }}>{chipsDe(CATEGORIAS.clima)}</div>
            {descricao('Em uma frase, para reconhecer na lista.')}
            {secoes.map((s) => <div key={s.k} className="half"><h2>{s.k === 'cli' ? '☁' : '✦'} {s.t}</h2>{linhas(s)}</div>)}
            <LigadoA ficha={f} />
            <ApareceEm ficha={f} />
          </>
        )}

        {f.tipo === 'objeto' && (
          <>
            {cabeca(cat.l)}
            {chipsCategoria}
            {descricao('O que é, em poucas palavras.')}
            {pensar}
            {secoes.map((s) => abre(s, s.k !== 'his'))}
            <LigadoA ficha={f} />
            <ApareceEm ficha={f} />
          </>
        )}

        {f.tipo === 'evento' && (
          <>
            {cabeca(cat.l, f.campos.quando)}
            {chipsCategoria}
            <div className={`gf${f.campos.quando?.trim() ? ' cheio' : ''}`}>
              <div className="k">Quando</div>
              <EscolherFase fase={f.fase} mudar={(fase) => set({ fase })} />
              <Texto valor={f.campos.quando ?? ''} mudar={(v) => setCampo('quando', v)} placeholder="1958, Dia 3 de manhã, no inverno…" rotulo="Data ou momento" />
            </div>
            {descricao('O que é, em poucas palavras.')}
            {cartoes(secoes[1])}
            {pensar}
            {abre(secoes[2])}
            <LigadoA ficha={f} titulo="Quem e onde" />
            <ApareceEm ficha={f} />
          </>
        )}

        <div className="row2" style={{ marginTop: 16 }}>
          <button className="btn ghost" onClick={() => ir({ tela: 'ia', id: livroId, alvo: `ficha.${f.id}` })}>Copiar p/ IA</button>
          <button className="btn ghost" onClick={() => setFolha('menu')}>Mais opções</button>
        </div>
      </main>

      {folha === 'menu' && (
        <Sheet titulo={f.nome || 'Sem nome'} onClose={fechar}>
          <div className="menu">
            <button onClick={() => { const nid = novoId(); mudar((d) => ({ ...d, fichas: duplicarFicha(d.fichas, f.id, Date.now(), nid) })); fechar(); avisar('Ficha duplicada'); ir({ tela: 'ficha', id: livroId, area: info.area, ficha: nid }); }}><span className="ic"><Icon n="copia" /></span>Duplicar</button>
            <button onClick={() => { set({ arquivada: !f.arquivada }); fechar(); avisar(f.arquivada ? 'Ficha de volta à lista' : 'Ficha arquivada. Ela sai da lista, mas não é apagada.'); }}><span className="ic"><Icon n="arquivo" /></span>{f.arquivada ? 'Desarquivar' : 'Arquivar'}</button>
            <button className="danger" onClick={() => setFolha('excluir')}><span className="ic"><Icon n="lixo" /></span>Excluir</button>
          </div>
        </Sheet>
      )}
      {folha === 'dentro' && (
        <Sheet titulo="Este lugar fica dentro de" onClose={fechar}>
          <div className="menu">
            <button className={dentro.length ? '' : 'on'} onClick={() => { set({ dentroDe: null }); fechar(); }}><span className="ic"><Icon n="globo" /></span>Mundo do livro</button>
            {podeConter(dados.fichas, f).map((p) => <button key={p.id} className={f.dentroDe === p.id ? 'on' : ''} onClick={() => { set({ dentroDe: p.id }); fechar(); }}><span className="ic"><Icon n="local" /></span>{p.nome || 'Sem nome'}<span className="meta" style={{ marginLeft: 'auto' }}>{categoria(p).l}</span></button>)}
          </div>
          {podeConter(dados.fichas, f).length === 0 && <div className="meta" style={{ margin: '8px 6px' }}>Crie outros locais (uma cidade, por exemplo) para escolher aqui.</div>}
        </Sheet>
      )}
      {folha === 'excluir' && (
        <Sheet onClose={fechar}>
          <div className="confirm">
            <h4>Mover ficha para a lixeira?</h4>
            <p>O texto dos capítulos não muda: o nome citado continua lá. As relações e ligações dela somem das outras fichas e voltam se você recuperar (até 30 dias).</p>
            <div className="row2">
              <button className="btn ghost" onClick={fechar}>Cancelar</button>
              <button className="btn danger" onClick={() => { mudar((d) => ({ ...d, fichas: fichaParaLixeira(d.fichas, f.id, Date.now()) })); avisar('Ficha na lixeira'); ir({ tela: 'area', id: livroId, area: info.area }, true); }}>Excluir</button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  );
}
