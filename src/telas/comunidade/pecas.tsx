/** Peças que as telas da Comunidade dividem: o que se vê (`useCom`), a prévia do feed, o cartão de livro e a denúncia. */
import { createContext, useContext, useState } from 'react';
import { alternar, bloquear, contagem, haQuanto, plural, type AutorCom, type ListaCom, type LivroCom, type PostCom, type Vitrine } from '../../comunidade.ts';
import { CLASSES, type Classe, type Comunidade, type FontePrevia } from '../../data.ts';
import { ativo } from '../../editorAtivo.ts';
import { rotuloCap } from '../../leitura.ts';
import { com } from '../../router.ts';
import { ir } from '../../store.tsx';
import { avisar, Capa, Icon, Sheet } from '../../ui.tsx';

export interface Com {
  c: Comunidade;
  v: Vitrine;
  agora: number;
  /** De 12 a 17 anos. */
  protegido: boolean;
  mudarCom: (fn: (c: Comunidade) => Comunidade) => void;
}
export const CtxCom = createContext<Com | null>(null);
export function useCom(): Com {
  const x = useContext(CtxCom);
  if (!x) throw new Error('fora da Comunidade');
  return x;
}

/** Curtir, salvar ou seguir, com o aviso. */
export function useAlternar() {
  const { c, mudarCom } = useCom();
  return (k: ListaCom, id: string, sim: string, nao: string) => { avisar(c[k].includes(id) ? nao : sim); mudarCom((x) => alternar(x, k, id)); };
}

/** Abre a leitura num capítulo; sem `cap`, onde a pessoa parou. */
export function abrirLeitura(livroId: string, cap?: string) {
  ativo.ler = cap ? { cap, pos: 0 } : null;
  ir(com('ler', livroId));
}
export const capCurto = (cap: { n: number; titulo: string }) => rotuloCap(cap.n, cap.n ? '' : cap.titulo);
export const quantosCaps = (l: LivroCom) => plural(l.caps.length, 'capítulo', 'capítulos');

export const Avatar = ({ a, tam = '' }: { a: AutorCom; tam?: '' | 'mini' | 'grande' }) => <span className={`c-av ${tam}`} style={{ background: `linear-gradient(160deg,${a.cores})` }} aria-hidden="true">{[...a.nome][0].toUpperCase()}</span>;
export const SeloClasse = ({ classe }: { classe: Classe }) => <span className={`c-classe c-${classe}`} aria-label={`Classificação: ${CLASSES.find((x) => x.v === classe)!.l}`}>{CLASSES.find((x) => x.v === classe)!.l}</span>;

export function Seguir({ a }: { a: AutorCom }) {
  const { c } = useCom(), alterna = useAlternar();
  const sigo = c.seguindo.includes(a.id);
  return <button className={`c-seguir${sigo ? ' on' : ''}`} aria-pressed={sigo} onClick={() => alterna('seguindo', a.id, `Você segue ${a.nome}: as prévias aparecem em “Seguindo”, no Feed`, `Você deixou de seguir ${a.nome}`)}>{sigo ? 'Seguindo' : 'Seguir'}</button>;
}

/** Fundo da prévia: a cor da capa ou a foto dela, escurecida para o texto aparecer. */
export const fundoDe = (l: Pick<LivroCom, 'cores' | 'capaImg'>) => (l.capaImg ? `linear-gradient(rgb(0 0 0 / .3), rgb(0 0 0 / .62)), url(${l.capaImg}) center / cover` : `linear-gradient(160deg,${l.cores})`);
/** O texto por cima do fundo: quanto mais comprido, menor a letra. */
export const classeQuadro = (fonte: FontePrevia, texto: string) => `c-quadro f-${fonte}${texto.length > 170 ? ' longo' : texto.length > 90 ? ' medio' : ''}`;

/* ---------- prévia ---------- */

/** `antes`: fecha a folha em que a prévia está, antes de sair dela. */
export function Post({ p, antes = () => {} }: { p: PostCom; antes?: () => void }) {
  const { c, agora } = useCom(), alterna = useAlternar();
  const [menu, setMenu] = useState(false);
  const l = p.livro, curti = c.curtidas.includes(p.id), salvei = c.salvos.includes(p.id);
  const vai = (fn: () => void) => () => { antes(); fn(); };
  return (
    <article className="c-post" aria-label={`Prévia de ${l.titulo}`}>
      <div className="c-cab">
        <button className="c-quem" onClick={vai(() => ir(l.meu ? com('perfil') : com('autor', l.autor.id)))} aria-label={`Página de ${l.autor.nome}`}><Avatar a={l.autor} /></button>
        <button className="c-de" onClick={vai(() => ir(com('livro', l.id)))}><b>{l.autor.nome}</b><span className="meta">{l.titulo}{p.cap && ` · ${capCurto(p.cap)}`} · {haQuanto(p.em, agora)}</span></button>
        <button className="ib" aria-label="Opções da prévia" onClick={() => setMenu(true)}><Icon n="pontos" /></button>
      </div>
      <div className={classeQuadro(p.fonte, p.texto)} style={{ background: fundoDe(l) }}><p>{p.texto}</p></div>
      <div className="c-acoes">
        <button className={`c-lk${curti ? ' on' : ''}`} aria-pressed={curti} aria-label={`Curtir (${contagem(p.curtidas)})`} onClick={() => alterna('curtidas', p.id, '', '')}><Icon n="coracao" /><span>{contagem(p.curtidas)}</span></button>
        <button className={`c-lk${salvei ? ' on' : ''}`} aria-pressed={salvei} aria-label="Salvar a prévia" onClick={() => alterna('salvos', p.id, 'Prévia salva', 'Saiu dos salvos')}><Icon n="marcador" /></button>
        <button className="c-ler" onClick={vai(() => (p.cap ? abrirLeitura(l.id, p.cap.id) : ir(com('livro', l.id))))}>{p.cap ? `Ler ${capCurto(p.cap)}` : 'Ver o livro'}</button>
      </div>
      {menu && <MenuPost p={p} onClose={() => setMenu(false)} antes={antes} />}
    </article>
  );
}

function MenuPost({ p, onClose, antes }: { p: PostCom; onClose: () => void; antes: () => void }) {
  const { mudarCom } = useCom();
  const [denuncia, setDenuncia] = useState(false);
  const autor = p.livro.autor;
  if (denuncia) return <FolhaDenuncia o={`a prévia de ${p.livro.titulo}`} onClose={onClose} />;
  return (
    <Sheet titulo={p.livro.titulo} onClose={onClose}>
      <div className="menu">
        {p.meu
          ? <button className="danger" onClick={() => { onClose(); antes(); mudarCom((c) => ({ ...c, previas: c.previas.filter((x) => x.id !== p.id) })); avisar('Prévia excluída'); }}><span className="ic"><Icon n="lixo" /></span>Excluir a prévia</button>
          : (
            <>
              <button onClick={() => setDenuncia(true)}><span className="ic"><Icon n="evento" /></span>Denunciar</button>
              <button className="danger" onClick={() => { onClose(); antes(); mudarCom((c) => bloquear(c, autor.id)); avisar(avisoBloqueio(autor)); }}><span className="ic"><Icon n="fechar" /></span>Bloquear {autor.nome}</button>
            </>
          )}
      </div>
    </Sheet>
  );
}
export const avisoBloqueio = (a: AutorCom) => `${a.nome} não aparece mais para você. Para desfazer: Perfil › Meu painel.`;

/** Prévias em quadrinhos; o toque abre a prévia inteira. */
export function GradePrevias({ posts }: { posts: PostCom[] }) {
  const { v } = useCom();
  const [aberta, setAberta] = useState<string | null>(null);
  const p = v.posts.find((x) => x.id === aberta);
  return (
    <>
      <div className="c-grade">
        {posts.map((x) => <button key={x.id} className={classeQuadro(x.fonte, x.texto)} style={{ background: fundoDe(x.livro) }} aria-label={`Abrir a prévia: ${x.texto}`} onClick={() => setAberta(x.id)}><p>{x.texto}</p></button>)}
      </div>
      {p && <Sheet onClose={() => setAberta(null)}><Post p={p} antes={() => setAberta(null)} /></Sheet>}
    </>
  );
}

/* ---------- livros ---------- */

/** Cartão de livro: capa, título, uma linha de detalhe e, embaixo, o que a tela quiser. */
export function CartaoLivro({ l, detalhe, children }: { l: LivroCom; detalhe: string; children?: React.ReactNode }) {
  return (
    <button className="card livro" onClick={() => ir(com('livro', l.id))}>
      <Capa livro={l} w={70} h={100} fonte={11} />
      <div className="info"><h3>{l.titulo}</h3><div className="meta">{detalhe}</div>{children}</div>
    </button>
  );
}
export const PillLivro = ({ l }: { l: LivroCom }) => <span className={`pill ${l.concluido ? 't-verde' : 't-ambar'}`}>{l.concluido ? 'Concluído' : 'Em andamento'}</span>;

/* ---------- denúncia ---------- */

const MOTIVOS: [string, string?][] = [
  ['Plágio', 'o texto é de outra pessoa'],
  ['Ódio ou assédio'],
  ['Conteúdo sexual com menor', 'é removido na hora e comunicado às autoridades'],
  ['Classificação errada', 'ex.: 18+ marcado como livre'],
  ['Expõe dados de alguém'],
  ['Spam ou golpe'],
  ['Outro'],
];
/** `o`: "o livro Ferrugem". Nada é enviado a lugar nenhum, e a tela diz isso. */
export function FolhaDenuncia({ o, onClose }: { o: string; onClose: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [enviada, setEnviada] = useState(false);
  if (enviada) {
    return (
      <Sheet onClose={onClose}>
        <div className="confirm">
          <h4>Era só um exemplo</h4>
          <p>Nada foi enviado: aqui os livros e os autores são inventados. Na Comunidade de verdade, a denúncia seria analisada, você saberia o resultado, e quem foi denunciado não saberia quem denunciou.</p>
          <button className="btn full" onClick={onClose}>Entendi</button>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet titulo={`Denunciar ${o}`} onClose={onClose}>
      <div className="c-motivos" role="radiogroup" aria-label="O que está acontecendo?">
        {MOTIVOS.map(([t, sub]) => <label key={t}><span>{t}{sub && <small>{sub}</small>}</span><input type="radio" name="motivo" checked={motivo === t} onChange={() => setMotivo(t)} /></label>)}
      </div>
      {motivo && (
        <>
          <textarea className="inp" style={{ marginTop: 10 }} aria-label="Detalhes (opcional)" placeholder="Detalhes (opcional): onde está, link do original…" />
          <button className="btn full" style={{ marginTop: 12 }} onClick={() => setEnviada(true)}>Enviar denúncia</button>
        </>
      )}
    </Sheet>
  );
}
