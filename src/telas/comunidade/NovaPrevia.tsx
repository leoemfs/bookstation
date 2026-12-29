/** Nova prévia do Feed (prévia P1): um trecho por cima da cor ou da foto da capa, levando a um capítulo publicado ou ao livro. */
import { useState } from 'react';
import { comeco, type LivroCom } from '../../comunidade.ts';
import type { FontePrevia } from '../../data.ts';
import { novoId } from '../../livros.ts';
import { rotuloCap } from '../../leitura.ts';
import { com } from '../../router.ts';
import { ir } from '../../store.tsx';
import { Texto } from '../../Texto.tsx';
import { Topo } from '../../Topo.tsx';
import { avisar, Capa, Icon } from '../../ui.tsx';
import { classeQuadro, fundoDe, quantosCaps, useCom } from './pecas.tsx';

const FONTES: [FontePrevia, string][] = [['literaria', 'Literária'], ['manuscrita', 'Manuscrita'], ['simples', 'Simples']];
const MAX = 240;

export function NovaPrevia({ livroId }: { livroId: string }) {
  const { v } = useCom();
  const meus = v.livros.filter((l) => l.meu);
  const l = meus.find((x) => x.id === livroId) ?? (!livroId && meus.length === 1 ? meus[0] : undefined);
  return (
    <>
      <Topo cima="Comunidade" tela="Nova prévia" />
      <main className="scroll">
        <p className="sub" style={{ marginTop: 0 }}>Um trecho seu por cima da capa, que leva ao capítulo.</p>
        {l ? <Compor l={l} key={l.id} /> : meus.length ? (
          <>
            <div className="lbl">De qual livro?</div>
            <div className="stack">{meus.map((x) => <button key={x.id} className="card livro" onClick={() => ir(com('previa', x.id), true)}><Capa livro={x} w={54} h={78} fonte={9} /><div className="info"><h3>{x.titulo}</h3><div className="meta">{quantosCaps(x)}</div></div></button>)}</div>
          </>
        ) : (
          <div className="vazio">
            <div className="ic"><Icon n="imagem" /></div>
            <b>Publique um capítulo primeiro</b>
            A prévia leva a pessoa até ele.
            <div style={{ marginTop: 16 }}><button className="btn" onClick={() => ir(com('publicar', livroId), true)}>Publicar capítulo</button></div>
          </div>
        )}
      </main>
    </>
  );
}

function Compor({ l }: { l: LivroCom }) {
  const { mudarCom } = useCom();
  const ultimo = l.caps.reduce((a, b) => (b.publicadoEm >= a.publicadoEm ? b : a));
  const [cap, setCap] = useState<string | null>(ultimo.id);
  const [texto, setTexto] = useState(() => comeco(ultimo.conteudo));
  const [mexeu, setMexeu] = useState(false);
  const [fonte, setFonte] = useState<FontePrevia>('literaria');
  const levar = (id: string | null) => {
    setCap(id);
    const k = l.caps.find((x) => x.id === id);
    // enquanto a pessoa não escreve o dela, o trecho é o começo do capítulo escolhido
    if (k && !mexeu) setTexto(comeco(k.conteudo));
  };
  function publicar() {
    mudarCom((c) => ({ ...c, previas: [...c.previas, { id: novoId(), livroId: l.id, cap, texto: texto.trim(), fonte, criadoEm: Date.now() }] }));
    avisar('Prévia publicada neste aparelho');
    ir(com());
  }
  return (
    <>
      <div className={`${classeQuadro(fonte, texto)} compor`} style={{ background: fundoDe(l) }}>
        <Texto valor={texto} mudar={(t) => { setMexeu(true); setTexto(t.slice(0, MAX)); }} placeholder="Escreva o trecho" rotulo="Trecho da prévia" />
      </div>
      <div className="lbl">Fonte do texto<span>{texto.length} de {MAX}</span></div>
      <div className="wrapchips" role="group" aria-label="Fonte do texto">{FONTES.map(([f, n]) => <button key={f} className={`chip${fonte === f ? ' on' : ''}`} aria-pressed={fonte === f} onClick={() => setFonte(f)}>{n}</button>)}</div>
      <div className="lbl">Leva para</div>
      <div className="wrapchips" role="group" aria-label="Leva para">
        {[...l.caps].reverse().map((k) => <button key={k.id} className={`chip${cap === k.id ? ' on' : ''}`} aria-pressed={cap === k.id} onClick={() => levar(k.id)}>{rotuloCap(k.n, k.titulo)}</button>)}
        <button className={`chip${cap === null ? ' on' : ''}`} aria-pressed={cap === null} onClick={() => levar(null)}>Livro todo</button>
      </div>
      <button className="btn full" style={{ marginTop: 18 }} disabled={!texto.trim()} onClick={publicar}>Publicar prévia</button>
    </>
  );
}
