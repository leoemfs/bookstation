/** Feed da Comunidade (prévia P1): prévias de quem a pessoa segue, de todos ou de um gênero. */
import { generosDoFeed } from '../../comunidade.ts';
import { com } from '../../router.ts';
import { ir } from '../../store.tsx';
import { Topo } from '../../Topo.tsx';
import { CartaoGuia } from '../../Tutoriais.tsx';
import { Icon } from '../../ui.tsx';
import { Post, useCom } from './pecas.tsx';

const SEGUINDO = 'Seguindo', TODOS = 'Para você';

/** `filtro` vazio: o que faz sentido para a pessoa (Seguindo só depois de seguir alguém). */
export function Feed({ filtro, setFiltro }: { filtro: string; setFiltro: (f: string) => void }) {
  const { c, v } = useCom();
  const generos = generosDoFeed(v.posts);
  const padrao = c.seguindo.some((id) => v.autores.some((a) => a.id === id)) ? SEGUINDO : TODOS;
  const f = filtro === SEGUINDO || filtro === TODOS || generos.includes(filtro) ? filtro : padrao;
  const posts = v.posts.filter((p) => (f === TODOS ? true : f === SEGUINDO ? p.meu || c.seguindo.includes(p.livro.autor.id) : p.livro.generos.includes(f)));
  return (
    <>
      <Topo cima="Comunidade" tela="Feed" noCima={() => scrollTo({ top: 0, behavior: 'smooth' })} />
      <main className="scroll">
        <CartaoGuia id="comunidade" />
        <div className="row" role="group" aria-label="O que mostrar">
          {[SEGUINDO, TODOS, ...generos].map((g) => <button key={g} className={`chip${g === f ? ' on' : ''}`} aria-pressed={g === f} onClick={() => setFiltro(g)}>{g}</button>)}
        </div>
        <div className="stack c-feed">
          {posts.map((p) => <Post key={p.id} p={p} />)}
          {!posts.length && (
            <div className="vazio">
              <div className="ic"><Icon n="feed" /></div>
              <b>{f === SEGUINDO ? 'Nada de quem você segue' : 'Nada por aqui'}</b>
              Siga um autor na página dele, e as prévias que ele publica aparecem aqui.
              <div style={{ marginTop: 16 }}><button className="btn ghost" onClick={() => ir(com('descobrir'))}>Descobrir livros</button></div>
            </div>
          )}
        </div>
        {posts.length > 0 && <p className="meta c-rodape">Autores e livros de exemplo. Nada do que você faz aqui sai deste aparelho.</p>}
      </main>
    </>
  );
}
