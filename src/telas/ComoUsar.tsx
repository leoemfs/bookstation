import { livrosRecentes } from '../navegacao.ts';
import { pedidos } from '../sinais.ts';
import { ir, useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { GUIAS, IDS_GUIAS, type IdTutorial } from '../tutoriais.ts';
import { Icon } from '../ui.tsx';

/** "Como usar" (prévia P9): o tutorial da barra e o guia de cada área. Abre pelo ⋮ de qualquer tela. */
export function ComoUsar() {
  const { dados } = useApp();
  const visto = (id: IdTutorial) => dados.ajustes.tutoriaisVistos.includes(id);
  const selo = (id: IdTutorial) => <span className={`pill t-${visto(id) ? 'cinza' : 'azul'}`}>{visto(id) ? 'Visto' : 'Novo'}</span>;
  const livro = livrosRecentes(dados)[0];
  return (
    <>
      <Topo cima="Biblioteca" tela="Como usar" />
      <main className="scroll">
        <section className="card convite destaque">
          <div className="convite-cab">
            <span className="ic"><Icon n="barra" /></span>
            <div><b>A barra e os menus</b><div className="meta">{livro ? 'Andar pelo app, criar, fechar menus e voltar à Biblioteca.' : 'Crie o primeiro livro para fazer os passos de verdade.'}</div></div>
            {selo('barra')}
          </div>
          {livro
            ? <button className="btn full" onClick={() => pedidos.avisa({ barra: livro.id })}>{visto('barra') ? 'Fazer de novo' : 'Começar'}</button>
            : <button className="btn full" onClick={() => ir({ tela: 'novo' })}>Novo livro</button>}
        </section>
        <div className="lbl">Guia de cada área</div>
        <div className="set guias">
          {IDS_GUIAS.map((id) => (
            <button key={id} className="srow" onClick={() => pedidos.avisa({ guia: id })}>
              <span className="ic"><Icon n={GUIAS[id].ic} /></span>
              <span>{GUIAS[id].n}<small>{GUIAS[id].p.length} passos</small></span>
              {selo(id)}
            </button>
          ))}
        </div>
      </main>
    </>
  );
}
