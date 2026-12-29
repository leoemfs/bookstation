/** Página de um livro na Comunidade (prévia P7). No livro da própria pessoa, só fatos: sem leituras nem curtidas inventadas. */
import { useState } from 'react';
import { bloquear, contagem, continuarLeitura, desbloquear, minutos, plural, situacaoLeitura, type LivroCom } from '../../comunidade.ts';
import { com } from '../../router.ts';
import { ir } from '../../store.tsx';
import { Topo } from '../../Topo.tsx';
import { avisar, Capa, Icon, type ItemMenu } from '../../ui.tsx';
import { abrirLeitura, Avatar, capCurto, FolhaDenuncia, GradePrevias, Seguir, SeloClasse, useAlternar, useCom } from './pecas.tsx';

export async function copiarLink() {
  try { await navigator.clipboard.writeText(location.href); avisar('Link copiado. Ele abre em qualquer BookStation.'); } catch { avisar('Não deu para copiar o link.'); }
}

/** Livro ou autor que não aparece para esta pessoa. */
export function NaoAparece({ o }: { o: string }) {
  return (
    <>
      <Topo cima="Comunidade" tela={o} noCima={() => ir(com())} />
      <main className="scroll">
        <div className="vazio">
          <div className="ic"><Icon n="globo" /></div>
          <b>Não dá para mostrar</b>
          Pode ter saído da Comunidade, ser de alguém que você bloqueou ou ter uma classificação que não aparece para você.
          <div style={{ marginTop: 16 }}><button className="btn ghost" onClick={() => ir(com('descobrir'))}>Descobrir livros</button></div>
        </div>
      </main>
    </>
  );
}

export function LivroPublicado({ id }: { id: string }) {
  const { v } = useCom();
  const l = v.livros.find((x) => x.id === id);
  return l ? <Pagina l={l} /> : <NaoAparece o="Livro" />;
}

function Pagina({ l }: { l: LivroCom }) {
  const { c, v, agora } = useCom(), alterna = useAlternar();
  const [denuncia, setDenuncia] = useState(false);
  const lendo = c.lendo[l.id], x = continuarLeitura(l.caps, lendo);
  const salvo = c.salvos.includes(l.id), previas = v.posts.filter((p) => p.livro.id === l.id);
  const palavras = l.caps.reduce((s, k) => s + k.palavras, 0);
  const numeros: [string, string][] = l.meu
    ? [[contagem(l.caps.length), l.caps.length === 1 ? 'capítulo' : 'capítulos'], [contagem(palavras), palavras === 1 ? 'palavra' : 'palavras'], [`${contagem(minutos(palavras))} min`, 'de leitura']]
    : [[contagem(l.leituras), 'leituras'], [contagem(l.curtidas), 'curtidas'], [contagem(l.caps.length), `${l.caps.length === 1 ? 'capítulo' : 'capítulos'} · ${l.concluido ? 'concluído' : 'em andamento'}`]];
  const menu: ItemMenu[] = l.meu
    ? [
        { ic: 'enviar', t: 'Publicar capítulo', fn: () => ir(com('publicar', l.id)) },
        { ic: 'imagem', t: 'Nova prévia', fn: () => ir(com('previa', l.id)) },
        { ic: 'livro', t: 'Abrir o livro na Biblioteca', fn: () => ir({ tela: 'livro', id: l.id }) },
      ]
    : [{ ic: 'ligar', t: 'Copiar link', fn: copiarLink }, { ic: 'evento', t: 'Denunciar', fn: () => setDenuncia(true) }];
  return (
    <>
      <Topo cima={l.meu ? 'Perfil' : 'Descobrir'} tela={l.titulo} menu={menu} />
      <main className="scroll">
        <div className="c-topo">
          <Capa livro={l} w={110} h={160} fonte={14} />
          <div>
            <h1>{l.titulo}</h1>
            <button className="c-au" onClick={() => ir(l.meu ? com('perfil') : com('autor', l.autor.id))}><Avatar a={l.autor} tam="mini" />{l.autor.nome}</button>
            {!l.meu && <Seguir a={l.autor} />}
          </div>
        </div>
        <div className="c-selos">
          <SeloClasse classe={l.classe} />
          {l.avisos.map((a) => <span key={a} className="c-aviso">{a}</span>)}
          {l.generos.map((g) => <span key={g} className="pill t-cinza">{g}</span>)}
          {l.ia && <span className="pill t-violeta">Feito com IA</span>}
        </div>
        {l.sinopse && <p className="c-bio">{l.sinopse}</p>}
        <div className="c-numeros">{numeros.map(([n, t]) => <div key={t}><b>{n}</b><small>{t}</small></div>)}</div>
        <div className="row2">
          <button className="btn" onClick={() => abrirLeitura(l.id, x.doComeco ? x.cap.id : undefined)}>{x.estado === 'nunca' ? 'Começar a ler' : x.estado === 'fim' ? 'Ler de novo' : `Continuar · ${capCurto(x.cap)}`}</button>
          {l.meu
            ? <button className="btn ghost" onClick={() => ir(com('publicar', l.id))}>Publicar capítulo</button>
            : <button className="btn ghost" aria-pressed={salvo} onClick={() => alterna('salvos', l.id, 'Salvo na estante', 'Saiu da estante')}>{salvo ? '✓ Na estante' : 'Salvar na estante'}</button>}
        </div>
        <div className="lbl">Capítulos publicados</div>
        <div className="card c-caps">
          {l.caps.map((k) => {
            const s = situacaoLeitura(k, lendo, agora, l.meu);
            return (
              <button key={k.id} onClick={() => abrirLeitura(l.id, s === 'lendo' ? undefined : k.id)}>
                <span className="n">{k.n || ''}</span><span className="tx"><b>{k.titulo || (k.n ? `Capítulo ${k.n}` : 'Sem título')}</b><small>{minutos(k.palavras)} min de leitura</small></span>
                {s === 'novo' ? <span className="pill t-ambar">novo</span> : <em>{s}</em>}
              </button>
            );
          })}
        </div>
        {(previas.length > 0 || l.meu) && <div className="lbl">Prévias deste livro</div>}
        {previas.length > 0 ? <GradePrevias posts={previas} /> : l.meu && <button className="card c-convite" onClick={() => ir(com('previa', l.id))}>Criar uma prévia para o Feed ›</button>}
        <div className="card c-depois"><span className="pill t-azul">Depois</span><b>Comentários por capítulo</b><div className="meta">Só numa Comunidade de verdade, com moderação.</div></div>
      </main>
      {denuncia && <FolhaDenuncia o={`o livro ${l.titulo}`} onClose={() => setDenuncia(false)} />}
    </>
  );
}

/** Página de um autor (prévia P7). */
export function Autor({ id, nome }: { id: string; /** De quem foi bloqueado: some da vitrine, mas dá para desfazer aqui. */ nome?: string }) {
  const { v, mudarCom } = useCom();
  const [denuncia, setDenuncia] = useState(false);
  const a = v.autores.find((x) => x.id === id);
  if (!a && nome) {
    return (
      <>
        <Topo cima="Comunidade" tela={nome} />
        <main className="scroll"><div className="vazio"><div className="ic"><Icon n="pessoa" /></div><b>Você bloqueou {nome}</b>Os livros e as prévias não aparecem para você.<div style={{ marginTop: 16 }}><button className="btn ghost" onClick={() => mudarCom((c) => desbloquear(c, id))}>Desbloquear</button></div></div></main>
      </>
    );
  }
  if (!a) return <NaoAparece o="Autor" />;
  const livros = v.livros.filter((l) => l.autor.id === id), previas = v.posts.filter((p) => p.livro.autor.id === id);
  return (
    <>
      <Topo cima="Comunidade" tela={a.nome} menu={[{ ic: 'ligar', t: 'Copiar link', fn: copiarLink }, { ic: 'evento', t: 'Denunciar', fn: () => setDenuncia(true) }, { ic: 'fechar', t: 'Bloquear', tom: 'perigo', fn: () => { mudarCom((c) => bloquear(c, id)); avisar(`${a.nome} não aparece mais para você`); } }]} />
      <main className="scroll">
        <div className="c-perfil"><Avatar a={a} tam="grande" /><div><h1>{a.nome}</h1><div className="meta">{a.bio}</div><Seguir a={a} /></div></div>
        <div className="c-numeros"><div><b>{livros.length}</b><small>{livros.length === 1 ? 'livro' : 'livros'}</small></div><div><b>{contagem(a.seguidores)}</b><small>seguidores</small></div><div><b>{contagem(a.seguindo)}</b><small>seguindo</small></div></div>
        <div className="lbl">Livros</div>
        <div className="stack">
          {livros.map((l) => (
            <button key={l.id} className="card livro" onClick={() => ir(com('livro', l.id))}>
              <Capa livro={l} w={70} h={100} fonte={11} />
              <div className="info"><h3>{l.titulo}</h3><div className="meta">{l.generos.join(' · ')} · {plural(l.caps.length, 'capítulo', 'capítulos')} · {l.concluido ? 'concluído' : 'em andamento'}</div><div className="meta c-duas">{l.sinopse}</div></div>
            </button>
          ))}
          {!livros.length && <div className="meta">Nenhum livro que apareça para você.</div>}
        </div>
        {previas.length > 0 && <><div className="lbl">Prévias</div><GradePrevias posts={previas} /></>}
      </main>
      {denuncia && <FolhaDenuncia o={`o perfil de ${a.nome}`} onClose={() => setDenuncia(false)} />}
    </>
  );
}
