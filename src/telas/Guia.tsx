import { useState } from 'react';
import { GENEROS, ROTEIROS, type Livro } from '../data.ts';
import { ABAS_GUIA, faixas, marcosDoLivro, preenchido, SEM_TITULO, type AbaGuia, type CampoGuia } from '../guia.ts';
import { atualizar } from '../livros.ts';
import { ir, useApp } from '../store.tsx';
import { Texto } from '../Texto.tsx';
import { Topo } from '../Topo.tsx';
import { CartaoGuia } from '../Tutoriais.tsx';
import { Sheet } from '../ui.tsx';
import { LigarCapitulos } from './Estrutura.tsx';

/** Última aba aberta em cada livro, para voltar a ela depois de ir à Estrutura. */
const ultimaAba = new Map<string, AbaGuia>();

/** Guia do livro (prévia P2): 16 campos opcionais em 3 abas, salvos ao digitar, e os marcos da estrutura. */
export function Guia({ livroId }: { livroId: string }) {
  const { dados, mudar } = useApp();
  const livro = dados.livros.find((l) => l.id === livroId && l.excluidoEm === null);
  const [aba, setAba] = useState<AbaGuia>(ultimaAba.get(livroId) ?? 'identidade');
  const [ajuda, setAjuda] = useState<CampoGuia | null>(null);
  const [generos, setGeneros] = useState(false);
  const [ligar, setLigar] = useState<string | null>(null);
  // a pergunta escolhida na Ajuda fica no lugar do exemplo, até a pessoa escrever
  const [pergunta, setPergunta] = useState<Record<string, string>>({});
  // o livro nunca fica sem nome; aqui o campo pode ficar vazio enquanto se escreve
  const [titulo, setTitulo] = useState(livro && livro.titulo !== SEM_TITULO ? livro.titulo : '');
  if (!livro) return (<><Topo cima="Biblioteca" tela="Guia do livro" /><main className="scroll"><div className="vazio"><b>Livro não encontrado</b>Ele pode ter ido para a lixeira.</div></main></>);

  const set = (p: Partial<Livro>) => mudar((d) => ({ ...d, livros: atualizar(d.livros, livroId, p, Date.now()) }));
  const setCampo = (k: string, v: string) => set({ guia: { ...livro.guia, [k]: v } });
  const idDe = (k: string) => `guia-${k}`;
  const roteiro = ROTEIROS.find((r) => r.v === livro.roteiro)!;
  const trocar = (k: AbaGuia) => { ultimaAba.set(livroId, k); setAba(k); };

  const corpo = (c: CampoGuia) => {
    if (c.k === 'titulo') return <Texto id={idDe(c.k)} valor={titulo} placeholder={c.ph} mudar={(v) => { const t = v.replace(/\n/g, ' '); setTitulo(t); set({ titulo: t.trim() || SEM_TITULO }); }} />;
    if (c.k === 'genero') return (
      <>
        <button className="gf-genero" onClick={() => setGeneros(true)}>{livro.generos.length ? <>{livro.generos.join(' · ')} <em>mudar</em></> : <em>Escolher gênero</em>}</button>
        <Texto id={idDe(c.k)} valor={livro.guia.subgenero ?? ''} placeholder={c.ph} rotulo="Subgênero" mudar={(v) => setCampo('subgenero', v)} />
      </>
    );
    return (
      <>
        <Texto id={idDe(c.k)} valor={livro.guia[c.k] ?? ''} placeholder={pergunta[c.k] ?? c.ph} mudar={(v) => setCampo(c.k, v)} />
        {c.k === 'sinopse' && !preenchido(livro, c.k) && livro.descricao.trim() && <button className="link-btn gf-comeco" onClick={() => setCampo(c.k, livro.descricao.trim())}>Começar com a descrição do livro</button>}
      </>
    );
  };

  return (
    <>
      <Topo cima={livro.titulo} tela="Guia do livro" />
      <main className="scroll">
        <CartaoGuia id="guia" />
        <div className="sub" style={{ marginTop: 0 }}>A referência do livro. Tudo opcional; usado também no “Copiar para IA”.</div>
        <div className="abas" role="tablist">
          {ABAS_GUIA.map((a) => <button key={a.k} role="tab" aria-selected={aba === a.k} className={aba === a.k ? 'on' : ''} onClick={() => trocar(a.k)}>{a.l}</button>)}
        </div>
        {ABAS_GUIA.find((a) => a.k === aba)!.campos.map((c) => {
          const cheio = preenchido(livro, c.k);
          return (
            <div key={c.k} className={`gf${cheio ? ' cheio' : ''}`}>
              <div className="k"><label htmlFor={idDe(c.k)}>{c.l}</label>{!cheio && c.perguntas.length > 0 && <button className="link-btn toque" aria-label={`Ajuda: ${c.l}`} onClick={() => setAjuda(c)}>Ajuda</button>}</div>
              {corpo(c)}
            </div>
          );
        })}
        {aba === 'planejamento' && (
          <>
            <div className="lbl">Estrutura: {roteiro.l}</div>
            {roteiro.marcos.length > 0 ? (
              <div className="card rels">
                {marcosDoLivro(livro, dados.capitulos).map((m, i) => (
                  <button key={m.nome} className="rel marco" onClick={() => setLigar(m.nome)}>
                    <span className="n">{i + 1}</span><span className="par">{m.nome}</span><span className="vezes" aria-label={m.caps.length ? undefined : 'nenhum capítulo ligado'}>{m.caps.length ? `Cap. ${faixas(m.caps)}` : '—'}</span>
                  </button>
                ))}
              </div>
            ) : <div className="meta" style={{ margin: '0 2px' }}>No modelo livre não há marcos.</div>}
            <div className="meta" style={{ margin: '10px 2px' }}>{roteiro.marcos.length > 0 && 'Toque num marco para ligar capítulos. '}<button className="link-btn toque" onClick={() => ir({ tela: 'area', id: livroId, area: 'estrutura' })}>{roteiro.marcos.length > 0 ? 'Trocar de modelo' : 'Escolher um modelo'}</button></div>
          </>
        )}
      </main>

      {ajuda && (
        <Sheet titulo={`Perguntas para ajudar: ${ajuda.l}`} onClose={() => setAjuda(null)}>
          <div className="qs">
            {ajuda.perguntas.map((q) => <button key={q} onClick={() => { setPergunta({ ...pergunta, [ajuda.k]: q }); document.getElementById(idDe(ajuda.k))?.focus(); setAjuda(null); }}>{q}</button>)}
          </div>
          <div className="meta" style={{ margin: '10px 4px 0' }}>Toque numa pergunta para usá-la como ponto de partida.</div>
        </Sheet>
      )}
      {generos && (
        <Sheet titulo="Gênero" onClose={() => setGeneros(false)}>
          <div className="wrapchips">{GENEROS.map((g) => { const on = livro.generos.includes(g); return <button key={g} aria-pressed={on} className={`chip${on ? ' on' : ''}`} onClick={() => set({ generos: on ? livro.generos.filter((x) => x !== g) : [...livro.generos, g] })}>{g}</button>; })}</div>
          <button className="btn full" style={{ marginTop: 14 }} onClick={() => setGeneros(false)}>Pronto</button>
        </Sheet>
      )}
      {ligar && <LigarCapitulos livro={livro} marco={ligar} onClose={() => setLigar(null)} />}
    </>
  );
}
