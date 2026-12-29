/** Perfil da pessoa na Comunidade (prévia P1): o que publicou, as prévias e a entrada do Meu painel. */
import { useState } from 'react';
import { EU, haQuanto, nomeMeu, plural } from '../../comunidade.ts';
import { com } from '../../router.ts';
import { ir, useApp } from '../../store.tsx';
import { Topo } from '../../Topo.tsx';
import { avisar, Icon, Sheet } from '../../ui.tsx';
import { Avatar, CartaoLivro, GradePrevias, PillLivro, useCom } from './pecas.tsx';

export function Perfil() {
  const { dados } = useApp();
  const { c, v, agora } = useCom();
  const [editando, setEditando] = useState(false);
  const livros = v.livros.filter((l) => l.meu), previas = v.posts.filter((p) => p.meu);
  const sigo = v.autores.filter((a) => c.seguindo.includes(a.id)).length;
  const eu = { id: EU, nome: nomeMeu(c), bio: c.bio, cores: '#8a5a1e,#3d2709', seguidores: 0, seguindo: 0, meu: true };
  const total = (id: string) => dados.capitulos.filter((k) => k.livroId === id && k.excluidoEm === null).length;
  return (
    <>
      <Topo cima="Comunidade" tela="Perfil" menu={[{ ic: 'caneta', t: 'Editar perfil', fn: () => setEditando(true) }, { ic: 'ajustes', t: 'Meu painel', fn: () => ir(com('painel')) }]} />
      <main className="scroll">
        <div className="c-perfil">
          <Avatar a={eu} tam="grande" />
          <div>
            <h1>{eu.nome}</h1>
            <div className="meta">{c.bio || 'Conte em uma frase o que você escreve.'}</div>
            <button className="c-seguir" onClick={() => setEditando(true)}>Editar perfil</button>
          </div>
        </div>
        <div className="meta c-resumo">{livros.length ? plural(livros.length, 'livro publicado', 'livros publicados') : 'Nenhum livro publicado'} · {sigo ? `segue ${plural(sigo, 'autor', 'autores')}` : 'ainda não segue ninguém'}</div>
        <button className="card c-linha" onClick={() => ir(com('painel'))}><span className="ic"><Icon n="lista" /></span><span><b>Meu painel</b><span className="meta">Publicações, privacidade e quem você bloqueou</span></span><Icon n="avancar" /></button>
        <div className="lbl">Publicados</div>
        <div className="stack">
          {livros.map((l) => {
            const n = l.caps.length, t = Math.max(n, total(l.id));
            return (
              <CartaoLivro key={l.id} l={l} detalhe={l.generos.join(' · ')}>
                <div className="meta">{plural(n, 'capítulo publicado', 'capítulos publicados')} de {t}.{n < t && (t - n === 1 ? ' O outro continua privado.' : ' Os outros continuam privados.')}</div>
                <div className="meta c-fraco">última publicação: {haQuanto(l.em, agora)}</div>
                <PillLivro l={l} />
              </CartaoLivro>
            );
          })}
          {!livros.length && (
            <div className="vazio">
              <div className="ic"><Icon n="lib" /></div>
              <b>Você ainda não publicou</b>
              Escolha um livro e os capítulos que quer mostrar. Vai uma cópia; o seu texto continua privado.
              <div style={{ marginTop: 16 }}><button className="btn" onClick={() => ir(com('publicar'))}>Publicar capítulo</button></div>
            </div>
          )}
        </div>
        {previas.length > 0 && <><div className="lbl">Prévias</div><GradePrevias posts={previas} /></>}
      </main>
      {editando && <EditarPerfil onClose={() => setEditando(false)} />}
    </>
  );
}

function EditarPerfil({ onClose }: { onClose: () => void }) {
  const { c, protegido, mudarCom } = useCom();
  const [nome, setNome] = useState(c.nome), [bio, setBio] = useState(c.bio);
  return (
    <Sheet titulo="Editar perfil" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); mudarCom((x) => ({ ...x, nome: nome.trim(), bio: bio.trim() })); onClose(); avisar('Perfil guardado'); }}>
        <div className="field"><label htmlFor="c-nome">Nome que aparece</label><input id="c-nome" className="inp" value={nome} maxLength={40} placeholder="Pode ser um nome de autor" onChange={(e) => setNome(e.target.value)} /></div>
        <div className="field"><label htmlFor="c-bio">Sobre você, em uma frase</label><textarea id="c-bio" className="inp" value={bio} maxLength={160} placeholder="O que você escreve" onChange={(e) => setBio(e.target.value)} /></div>
        {protegido && <p className="meta" style={{ margin: '-4px 4px 14px' }}>Evite nome completo, escola, endereço ou telefone.</p>}
        <button className="btn full">Guardar</button>
      </form>
    </Sheet>
  );
}
