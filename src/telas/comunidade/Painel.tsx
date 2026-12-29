/** Meu painel (prévia P7): números de exemplo, o que está publicado, privacidade e a saída da Comunidade. */
import { useState } from 'react';
import { contagem, despublicar, desbloquear, haQuanto, leiturasDeExemplo, publicacoesNoAr, publicar, sair, situacaoPub } from '../../comunidade.ts';
import type { CapPublicado, Publicacao, QuemVe } from '../../data.ts';
import { AUTORES } from '../../exemplos.ts';
import { rotuloCap } from '../../leitura.ts';
import { mapaFichas } from '../../refsDoc.ts';
import { com } from '../../router.ts';
import { ir, useApp } from '../../store.tsx';
import { Topo } from '../../Topo.tsx';
import { avisar, Icon, Sheet } from '../../ui.tsx';
import { abrirLeitura, capCurto, Post, useCom } from './pecas.tsx';

const QUEM: { v: QuemVe; l: string }[] = [{ v: 'todos', l: 'Todos' }, { v: 'seguidores', l: 'Seguidores' }, { v: 'ninguem', l: 'Ninguém' }];
type Aberto = null | 'quem' | 'bloqueados' | 'sair' | { livro: Publicacao; cap?: CapPublicado; tirar?: boolean } | { previa: string };

export function Painel() {
  const { dados, mudar } = useApp();
  const { c, v, agora, protegido, mudarCom } = useCom();
  const [aberto, setAberto] = useState<Aberto>(null);
  const fechar = () => setAberto(null);
  const previa = aberto && typeof aberto === 'object' && 'previa' in aberto ? v.posts.find((p) => p.id === aberto.previa) : undefined;
  const pubs = publicacoesNoAr(dados), fichas = mapaFichas(dados.fichas), minhas = v.posts.filter((p) => p.meu);
  const mudou = (p: Publicacao, id: string) => { const k = dados.capitulos.find((x) => x.id === id); return !!k && situacaoPub(k, p, fichas) === 'mudou'; };

  // os números são inventados: no lugar dos capítulos de exemplo, entram os publicados
  const graf = pubs[pubs.length - 1], nomes = graf ? graf.caps.slice(0, 12).map(capCurto) : ['Cap. 1', 'Cap. 2', 'Cap. 3', 'Cap. 4', 'Cap. 5'];
  const leituras = leiturasDeExemplo(nomes.length), total = leituras.reduce((s, x) => s + x, 0);

  function tirar(p: Publicacao, cap?: CapPublicado) {
    fechar();
    mudarCom((x) => despublicar(x, p.id, cap?.id));
    avisar(cap ? `${capCurto(cap)} saiu da Comunidade. No seu livro, nada mudou.` : 'O livro saiu da Comunidade. Na Biblioteca, nada mudou.');
  }
  const liga = (nome: string, dica: string, on: boolean, fn: (v: boolean) => void) => (
    <button type="button" className="srow" role="switch" aria-checked={on} aria-label={nome} onClick={() => fn(!on)}><span>{nome}{dica && <small>{dica}</small>}</span><i className={`tgl${on ? ' on' : ''}`} /></button>
  );
  return (
    <>
      <Topo cima="Perfil" tela="Meu painel" />
      <main className="scroll">
        <div className="lbl primeiro">Leituras<span className="pill t-azul">Números de exemplo</span></div>
        <div className="c-numeros" style={{ marginTop: 0 }}><div><b>{contagem(total)}</b><small>leituras</small></div><div><b>214</b><small>curtidas</small></div><div><b>48</b><small>seguidores</small></div></div>
        <div className="card c-barras">
          <b>Por capítulo · {graf?.titulo ?? 'livro de exemplo'}</b>
          {nomes.map((n, i) => <div key={i} className="c-br"><span>{n}</span><i><i style={{ width: `${(leituras[i] / leituras[0]) * 100}%` }} /></i><span>{contagem(leituras[i])}</span></div>)}
          <div className="meta">Mostra como vai ser: quantas pessoas chegaram a cada capítulo, para ver onde os leitores param. Por enquanto, ninguém além de você lê o que publica.</div>
        </div>

        <div className="lbl">Publicações</div>
        <div className="stack">
          {pubs.map((p) => (
            <div key={p.id} className="card c-pubs">
              <div className="cab"><button onClick={() => ir(com('livro', p.id))}><b>{p.titulo}</b></button><button className="ib" aria-label={`Opções de ${p.titulo}`} onClick={() => setAberto({ livro: p })}><Icon n="pontos" /></button></div>
              {p.caps.map((k) => (
                <button key={k.id} className="lin" onClick={() => setAberto({ livro: p, cap: k })}><span><b>{rotuloCap(k.n, k.titulo)}</b>{mudou(p, k.id) ? <small className="c-mudou">mudou desde a publicação</small> : <small>{haQuanto(k.publicadoEm, agora)}</small>}</span><Icon n="pontos" /></button>
              ))}
              {minhas.filter((x) => x.livro.id === p.id).map((x) => (
                <button key={x.id} className="lin" onClick={() => setAberto({ previa: x.id })}><span><b>Prévia: “{x.texto.length > 60 ? `${x.texto.slice(0, 60).trimEnd()}…` : x.texto}”</b><small>{haQuanto(x.em, agora)}</small></span><Icon n="avancar" /></button>
              ))}
            </div>
          ))}
          {!pubs.length && <button className="card c-convite" onClick={() => ir(com('publicar'))}>Nada publicado ainda. Publicar um capítulo ›</button>}
        </div>

        <div className="lbl">Privacidade</div>
        <div className="set">
          <button className="srow" onClick={() => setAberto('quem')}><span>Perfil visível para</span><span className="sv">{QUEM.find((x) => x.v === c.quemVe)!.l} ›</span></button>
          {liga('Mostrar quem eu sigo', '', c.mostrarSeguindo, (x) => mudarCom((y) => ({ ...y, mostrarSeguindo: x })))}
          {protegido
            ? <div className="srow"><span>Modo protegido<small>De 12 a 17 anos. Conteúdo 16+ e 18+ fica escondido.</small></span></div>
            : liga('Ver conteúdo 18+', 'Livros e prévias com essa classificação.', c.adulto, (x) => mudarCom((y) => ({ ...y, adulto: x })))}
          <button className="srow" onClick={() => setAberto('bloqueados')}><span>Pessoas bloqueadas</span><span className="sv">{c.bloqueados.length} ›</span></button>
        </div>
        <div className="meta" style={{ margin: '8px 4px' }}>As duas primeiras escolhas ficam guardadas, mas aqui ainda não há outras pessoas para ver o seu perfil.</div>
        <button className="btn ghost full c-sair" onClick={() => setAberto('sair')}>Sair da Comunidade</button>
      </main>

      {aberto === 'quem' && (
        <Sheet titulo="Perfil visível para" onClose={fechar}>
          <div className="menu">{QUEM.map((x) => <button key={x.v} className={c.quemVe === x.v ? 'on' : ''} aria-pressed={c.quemVe === x.v} onClick={() => { mudarCom((y) => ({ ...y, quemVe: x.v })); fechar(); }}>{x.l}</button>)}</div>
        </Sheet>
      )}
      {aberto === 'bloqueados' && (
        <Sheet titulo="Pessoas bloqueadas" onClose={fechar}>
          {c.bloqueados.map((id) => <div key={id} className="srow c-bloq"><span>{AUTORES.find((a) => a.id === id)?.nome ?? 'Autor'}</span><button className="c-seguir" onClick={() => mudarCom((y) => desbloquear(y, id))}>Desbloquear</button></div>)}
          {!c.bloqueados.length && <p className="meta" style={{ margin: '0 4px' }}>Ninguém. Para bloquear, abra a página do autor e toque em ⋮ › Bloquear.</p>}
        </Sheet>
      )}
      {aberto === 'sair' && (
        <Sheet onClose={fechar}>
          <div className="confirm">
            <h4>Sair da Comunidade?</h4>
            <p>Apaga deste aparelho a sua idade, o perfil, as publicações, as curtidas, os salvos e onde parou de ler. Os seus livros da Biblioteca não mudam.</p>
            <div className="row2"><button className="btn ghost" onClick={fechar}>Cancelar</button><button className="btn danger" onClick={() => { fechar(); ir({ tela: 'biblioteca' }); mudar(sair); avisar('Você saiu da Comunidade'); }}>Sair</button></div>
          </div>
        </Sheet>
      )}
      {previa && <Sheet onClose={fechar}><Post p={previa} antes={fechar} /></Sheet>}
      {aberto && typeof aberto === 'object' && 'livro' in aberto && (aberto.tirar ? (
        <Sheet onClose={fechar}>
          <div className="confirm">
            <h4>Tirar o livro da Comunidade?</h4>
            <p>{aberto.cap ? 'É o único capítulo publicado: o livro sai junto, com as prévias dele.' : `“${aberto.livro.titulo}” sai com todos os capítulos e prévias.`} O livro da Biblioteca não muda.</p>
            <div className="row2"><button className="btn ghost" onClick={fechar}>Cancelar</button><button className="btn danger" onClick={() => tirar(aberto.livro)}>Despublicar</button></div>
          </div>
        </Sheet>
      ) : (
        <Sheet titulo={aberto.cap ? rotuloCap(aberto.cap.n, aberto.cap.titulo) : aberto.livro.titulo} onClose={fechar}>
          <div className="menu">
            {aberto.cap ? (
              <>
                <button onClick={() => { const { livro: p, cap } = aberto; fechar(); abrirLeitura(p.id, cap!.id); }}><span className="ic"><Icon n="livro" /></span>Ler como está publicado</button>
                {mudou(aberto.livro, aberto.cap.id) && <button onClick={() => { const { livro: p, cap } = aberto; fechar(); mudar((d) => publicar(d, p.id, [cap!.id], { classe: p.classe, avisos: p.avisos, ia: p.ia }, Date.now())); avisar('Atualizado com a versão de agora'); }}><span className="ic"><Icon n="enviar" /></span>Atualizar com a versão atual</button>}
              </>
            ) : <button onClick={() => { const p = aberto.livro; fechar(); ir(com('publicar', p.id)); }}><span className="ic"><Icon n="enviar" /></span>Publicar ou atualizar capítulos</button>}
            <button className="danger" onClick={() => (aberto.cap && aberto.livro.caps.length > 1 ? tirar(aberto.livro, aberto.cap) : setAberto({ ...aberto, tirar: true }))}><span className="ic"><Icon n="lixo" /></span>{aberto.cap ? 'Despublicar' : 'Despublicar o livro todo'}</button>
          </div>
        </Sheet>
      ))}
    </>
  );
}
