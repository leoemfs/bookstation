/** Descobrir (prévia P1): busca, os mais lidos e os que têm capítulo novo. */
import { useState } from 'react';
import { buscar, haQuanto, maisLidos } from '../../comunidade.ts';
import { com } from '../../router.ts';
import { ir } from '../../store.tsx';
import { Topo } from '../../Topo.tsx';
import { Capa } from '../../ui.tsx';
import { Avatar, capCurto, CartaoLivro, PillLivro, quantosCaps, useCom } from './pecas.tsx';

export function Descobrir() {
  const { v, agora } = useCom();
  const [q, setQ] = useState('');
  const achou = q.trim() ? buscar(v, q) : null;
  return (
    <>
      <Topo cima="Comunidade" tela="Descobrir" />
      <main className="scroll">
        <input className="inp" type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar livros, autores, gêneros…" aria-label="Buscar na Comunidade" />
        {achou ? (
          <div className="stack" style={{ marginTop: 14 }} aria-live="polite">
            {achou.autores.map((a) => <button key={a.id} className="card c-autor" onClick={() => ir(com('autor', a.id))}><Avatar a={a} /><span><b>{a.nome}</b><span className="meta">{a.bio}</span></span></button>)}
            {achou.livros.map((l) => <CartaoLivro key={l.id} l={l} detalhe={`${l.generos.join(' · ')} · ${l.autor.nome}`}><PillLivro l={l} /></CartaoLivro>)}
            {!achou.autores.length && !achou.livros.length && <div className="vazio">Nada com “{q.trim()}”.</div>}
          </div>
        ) : (
          <>
            <div className="lbl">Em alta</div>
            <div className="c-prateleira">
              {maisLidos(v).slice(0, 4).map((l) => (
                <button key={l.id} onClick={() => ir(com('livro', l.id))} aria-label={`${l.titulo}, de ${l.autor.nome}`}>
                  <Capa livro={l} w="100%" h={190} fonte={17} /><b>{l.titulo}</b><small>{l.autor.nome}</small>
                </button>
              ))}
            </div>
            <div className="lbl">Novos capítulos</div>
            <div className="stack">
              {v.livros.slice(0, 5).map((l) => (
                <CartaoLivro key={l.id} l={l} detalhe={`${[...l.generos, l.autor.nome].join(' · ')}`}>
                  <div className="meta c-duas">{l.sinopse}</div>
                  <div className="meta c-fraco">{capCurto(l.caps.reduce((a, b) => (b.publicadoEm >= a.publicadoEm ? b : a)))} {haQuanto(l.em, agora)} · {quantosCaps(l)}</div>
                  <PillLivro l={l} />
                </CartaoLivro>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  );
}
