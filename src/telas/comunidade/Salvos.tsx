/** Salvos (prévia P1): o que a pessoa está lendo, a estante e as prévias guardadas. */
import { useState } from 'react';
import { continuarLeitura, haQuanto } from '../../comunidade.ts';
import { andamentoLeitura } from '../../leitura.ts';
import { com } from '../../router.ts';
import { ir } from '../../store.tsx';
import { Topo } from '../../Topo.tsx';
import { Icon } from '../../ui.tsx';
import { capCurto, CartaoLivro, GradePrevias, quantosCaps, useCom } from './pecas.tsx';

const SEM_FICHAS = new Map();

export function Salvos() {
  const { c, v, agora } = useCom();
  const [aba, setAba] = useState<'livros' | 'previas'>('livros');
  const lendo = v.livros.filter((l) => c.lendo[l.id]?.onde && continuarLeitura(l.caps, c.lendo[l.id]).estado === 'meio').sort((a, b) => c.lendo[b.id].em - c.lendo[a.id].em);
  // na estante, o salvo por último vem primeiro
  const daLista = <T extends { id: string }>(xs: T[]) => xs.filter((x) => c.salvos.includes(x.id)).sort((a, b) => c.salvos.indexOf(b.id) - c.salvos.indexOf(a.id));
  const estante = daLista(v.livros), previas = daLista(v.posts);
  const nada = (t: string, x: string) => (
    <div className="vazio"><div className="ic"><Icon n="marcador" /></div><b>{t}</b>{x}<div style={{ marginTop: 16 }}><button className="btn ghost" onClick={() => ir(aba === 'livros' ? com('descobrir') : com())}>{aba === 'livros' ? 'Descobrir livros' : 'Ver o Feed'}</button></div></div>
  );
  return (
    <>
      <Topo cima="Comunidade" tela="Salvos" />
      <main className="scroll">
        <div className="row" role="group" aria-label="O que mostrar">
          {([['livros', 'Livros'], ['previas', 'Prévias']] as const).map(([k, l]) => <button key={k} className={`chip${aba === k ? ' on' : ''}`} aria-pressed={aba === k} onClick={() => setAba(k)}>{l}</button>)}
        </div>
        {aba === 'previas' ? (previas.length ? <div style={{ marginTop: 14 }}><GradePrevias posts={previas} /></div> : nada('Nenhuma prévia salva', 'No Feed, toque no marcador de uma prévia e ela fica aqui.')) : (
          <>
            {lendo.length > 0 && <div className="lbl">Continuar lendo</div>}
            <div className="stack">
              {lendo.map((l) => {
                const x = continuarLeitura(l.caps, c.lendo[l.id]), a = andamentoLeitura(l.caps, c.lendo[l.id].onde, SEM_FICHAS);
                return (
                  <CartaoLivro key={l.id} l={l} detalhe={`${l.generos.join(' · ')} · ${l.autor.nome}`}>
                    <div className="meta">{x.doComeco ? 'A seguir' : 'Parou em'}: {capCurto(x.cap)}{a.estado === 'meio' && ` · ${a.pct}% do livro`}</div>
                    <div className="meta c-fraco">leu {haQuanto(c.lendo[l.id].em, agora)}</div>
                    <span className="pill t-verde">Lendo</span>
                  </CartaoLivro>
                );
              })}
            </div>
            {estante.length > 0 && <div className="lbl">Na estante</div>}
            <div className="stack">
              {estante.map((l) => <CartaoLivro key={l.id} l={l} detalhe={`${l.generos.join(' · ')} · ${l.autor.nome}`}><div className="meta c-fraco">{quantosCaps(l)} · último {haQuanto(l.em, agora)}</div></CartaoLivro>)}
            </div>
            {!lendo.length && !estante.length && nada('Sua estante está vazia', 'Na página de um livro, toque em Salvar na estante. O que você começar a ler também aparece aqui.')}
          </>
        )}
      </main>
    </>
  );
}
