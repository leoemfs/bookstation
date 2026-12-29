/** Tutoriais de uso (prévia P9): o balão do tutorial da barra, a janela dos guias e os cartões que convidam. Textos em tutoriais.ts. */
import { useEffect, useRef, useState } from 'react';
import { livrosRecentes } from './navegacao.ts';
import type { Rota } from './router.ts';
import { fatos, ordens, pedidos } from './sinais.ts';
import { ir, useApp } from './store.tsx';
import { comDispensado, comVisto, convida, depoisDe, GUIAS, guiaDaTela, PASSOS, sinalDaRota, type IdGuia, type IdTutorial } from './tutoriais.ts';
import { avisar, Icon, Sheet, type IconName } from './ui.tsx';

/** Texto com **negrito**. */
const rico = (t: string) => t.split('**').map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x));

/** Fica no App: mostra o tutorial ou o guia que alguém pediu. */
export function Tutoriais({ rota }: { rota: Rota }) {
  const { mudar } = useApp();
  const [passo, setPasso] = useState<number | null>(null);
  const [guia, setGuia] = useState<IdGuia | null>(null);
  /** Livro em que o tutorial da barra começou. */
  const livro = useRef('');
  const agora = useRef({ rota, passo });
  agora.current = { rota, passo };
  const visto = (id: IdTutorial) => mudar((d) => ({ ...d, ajustes: comVisto(d.ajustes, id) }));

  useEffect(() => pedidos.ouve((p) => {
    // no meio do tutorial, "Como usar" não abre outra coisa por cima
    if (agora.current.passo !== null) return;
    if (p === 'desta-tela') {
      const id = guiaDaTela(agora.current.rota);
      return id ? setGuia(id) : ir({ tela: 'ajuda' });
    }
    if ('guia' in p) return setGuia(p.guia);
    livro.current = p.barra;
    setPasso(0);
    ir({ tela: 'livro', id: p.barra });
  }), []);

  // o passo avança quando a pessoa faz o que ele pede
  useEffect(() => fatos.ouve((s) => setPasso((p) => (p === null ? p : depoisDe(p, s)))), []);
  useEffect(() => setPasso((p) => (p === null ? p : depoisDe(p, sinalDaRota(rota)))), [rota, passo]);
  // o guia é da tela em que foi aberto
  useEffect(() => setGuia(null), [rota]);

  // a Comunidade tem outra barra: o tutorial espera a pessoa voltar
  const fora = rota.tela === 'novo' || rota.tela === 'comunidade';
  const alvo = passo === null || fora ? null : PASSOS[passo].alvo;
  useEffect(() => {
    if (!alvo) return;
    document.body.dataset.tutorial = alvo;
    return () => { delete document.body.dataset.tutorial; };
  }, [alvo]);

  const terminar = () => { setPasso(null); ordens.avisa('fechar'); visto('barra'); };
  /** "Próximo" faz o passo pela pessoa. */
  const proximo = () => {
    const espera = PASSOS[passo!].espera;
    if (!espera) return terminar();
    setPasso(passo! + 1);
    if (espera === 'ir:capitulos') ir({ tela: 'area', id: livro.current, area: 'capitulos' });
    else if (espera === 'ir:biblioteca') ir({ tela: 'biblioteca' });
    else ordens.avisa(espera === 'abre:gaveta' ? 'gaveta' : espera === 'abre:mais' ? 'mais' : 'fechar');
  };

  return (
    <>
      {passo !== null && !fora && <Balao passo={passo} foraDoLivro={!('id' in rota)} proximo={proximo} pular={terminar} />}
      {guia && <JanelaGuia id={guia} naLista={rota.tela === 'ajuda'} fechar={() => { setGuia(null); visto(guia); }} key={guia} />}
    </>
  );
}

/** Fala do que está com o anel. Com um menu aberto fica menor, para não cobrir o menu. */
function Balao({ passo, foraDoLivro, proximo, pular }: { passo: number; foraDoLivro: boolean; proximo: () => void; pular: () => void }) {
  const p = PASSOS[passo];
  const fim = !p.espera;
  // saiu do livro antes de tocar em Capítulos: "Próximo" volta a ele
  const faz = p.espera === 'ir:capitulos' && foraDoLivro ? 'Toque em Próximo para voltar ao livro' : p.faz;
  return (
    <div className="balao" role="dialog" aria-label="Tutorial da barra">
      <small>{passo + 1} de {PASSOS.length}</small>
      <div aria-live="polite">
        <h4>{p.t}</h4>
        <p>{rico((p.mouse && matchMedia('(pointer: fine)').matches && p.mouse) || p.x)}</p>
        {faz && <div className="faz"><Icon n="toque" />{faz}</div>}
      </div>
      <div className="bts">
        {!fim && <button className="btn ghost" onClick={pular}>Pular</button>}
        <button className="btn" onClick={proximo}>{fim ? 'Concluir' : 'Próximo'}</button>
      </div>
    </div>
  );
}

/** Guia de uma área, um passo por vez. */
function JanelaGuia({ id, naLista, fechar }: { id: IdGuia; naLista: boolean; fechar: () => void }) {
  const [i, setI] = useState(0);
  const g = GUIAS[id];
  const [ic, t, x] = g.p[i];
  const fim = i === g.p.length - 1;
  return (
    <Sheet titulo={<span className="guia-cab">Como usar: {g.n}<small>{i + 1} de {g.p.length}</small></span>} onClose={fechar}>
      <div className="guia-passo" aria-live="polite">
        <span className="ic"><Icon n={ic} /></span>
        <h4>{t}</h4>
        <p>{rico(x)}</p>
      </div>
      <div className="pontinhos" aria-hidden="true">{g.p.map((_, n) => <i key={n} className={n === i ? 'on' : ''} />)}</div>
      <div className="bts">
        <button className="btn ghost" disabled={i === 0} onClick={() => setI(i - 1)}>Voltar</button>
        <button className="btn" onClick={() => (fim ? fechar() : setI(i + 1))}>{fim ? 'Pronto' : 'Próximo'}</button>
      </div>
      {!naLista && <button className="link-btn guia-todos" onClick={() => { fechar(); ir({ tela: 'ajuda' }); }}>Ver todos os guias</button>}
    </Sheet>
  );
}

/* ---------- cartões que convidam ---------- */

function Cartao({ id, ic, t, sub, botao, abrir, destaque }: { id: IdTutorial; ic: IconName; t: string; sub: string; botao: string; abrir: () => void; destaque?: boolean }) {
  const { dados, mudar } = useApp();
  if (!convida(dados.ajustes, id)) return null;
  return (
    <section className={`card convite${destaque ? ' destaque' : ''}`} aria-label={t}>
      <div className="convite-cab">
        <span className="ic"><Icon n={ic} /></span>
        <div><b>{t}</b><div className="meta">{sub}</div></div>
        <button className="ib" aria-label="Dispensar" onClick={() => { mudar((d) => ({ ...d, ajustes: comDispensado(d.ajustes, id) })); avisar('Para ver depois: ⋮ › Como usar'); }}><Icon n="fechar" /></button>
      </div>
      <button className={`btn full${destaque ? '' : ' ghost'}`} onClick={abrir}>{botao}</button>
    </section>
  );
}

/** "Conheça a barra", na Biblioteca e no Painel. Na Biblioteca (sem `livroId`), só depois do primeiro livro. */
export function ConviteBarra({ livroId }: { livroId?: string }) {
  const { dados } = useApp();
  const id = livroId ?? livrosRecentes(dados)[0]?.id;
  if (!id) return null;
  return <Cartao id="barra" ic="barra" t="Conheça a barra" sub="Oito passos curtos, fazendo de verdade." botao="Começar" destaque abrir={() => pedidos.avisa({ barra: id })} />;
}

/** "Como usar", na primeira visita a uma área. */
export function CartaoGuia({ id }: { id: IdGuia }) {
  const g = GUIAS[id];
  return <Cartao id={id} ic="ajuda" t={`Como usar: ${g.n}`} sub={g.s} botao={`Ver em ${g.p.length} passos`} abrir={() => pedidos.avisa({ guia: id })} />;
}
