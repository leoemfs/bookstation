/** Publicar capítulos (prévia P7): sempre uma cópia, guardada só neste aparelho. `tudo`: "Publicar livro", com tudo o que falta já marcado. */
import { useState } from 'react';
import { doLivro, numero } from '../../capitulos.ts';
import { classesAte, livroMudou, plural, publicacoesNoAr, publicar, situacaoPub, type Escolhas } from '../../comunidade.ts';
import { AVISOS, type Classe, type Livro } from '../../data.ts';
import { livrosRecentes } from '../../navegacao.ts';
import { mapaFichas } from '../../refsDoc.ts';
import { com } from '../../router.ts';
import { ir, useApp } from '../../store.tsx';
import { Topo } from '../../Topo.tsx';
import { avisar, Capa, Icon } from '../../ui.tsx';
import { useCom } from './pecas.tsx';

export function Publicar({ livroId, tudo }: { livroId: string; tudo: boolean }) {
  const { dados } = useApp();
  const tela = tudo ? 'Publicar livro' : 'Publicar capítulo', sub = tudo ? 'publicar-livro' : 'publicar';
  const livros = livrosRecentes(dados);
  const livro = dados.livros.find((l) => l.excluidoEm === null && l.id === (livroId || (livros.length === 1 ? livros[0].id : '')));
  return (
    <>
      <Topo cima="Comunidade" tela={tela} />
      <main className="scroll">
        <p className="sub" style={{ marginTop: 0 }}>Publicar guarda uma <b>cópia</b> do capítulo como ele está agora. O seu texto de trabalho continua privado, e nada sai deste aparelho.</p>
        {livro ? <Escolher livro={livro} tudo={tudo} outros={livros.some((l) => l.id !== livro.id)} trocar={() => ir(com(sub))} key={livro.id} /> : livros.length ? (
          <>
            <div className="lbl">De qual livro?</div>
            <div className="stack">
              {livros.map((l) => {
                const n = publicacoesNoAr(dados).find((p) => p.id === l.id)?.caps.length ?? 0;
                return <button key={l.id} className="card livro" onClick={() => ir(com(sub, l.id), true)}><Capa livro={l} w={54} h={78} fonte={9} /><div className="info"><h3>{l.titulo}</h3><div className="meta">{n ? plural(n, 'capítulo publicado', 'capítulos publicados') : 'Nada publicado ainda'}</div></div></button>;
              })}
            </div>
          </>
        ) : (
          <div className="vazio">
            <div className="ic"><Icon n="livro" /></div>
            <b>Você ainda não tem um livro</b>
            Crie um livro na Biblioteca, escreva um capítulo e volte aqui.
            <div style={{ marginTop: 16 }}><button className="btn" onClick={() => ir({ tela: 'novo' })}>Novo livro</button></div>
          </div>
        )}
      </main>
    </>
  );
}

function Escolher({ livro, tudo, outros, trocar }: { livro: Livro; tudo: boolean; outros: boolean; trocar: () => void }) {
  const { dados, mudar } = useApp();
  const { c, agora } = useCom();
  const p = publicacoesNoAr(dados).find((x) => x.id === livro.id), fichas = mapaFichas(dados.fichas);
  const caps = doLivro(dados.capitulos, livro.id), classes = classesAte(c, agora);
  const estado = new Map(caps.map((k) => [k.id, situacaoPub(k, p, fichas)]));
  const [marcados, setMarcados] = useState(() => new Set(tudo ? caps.filter((k) => ['inedito', 'mudou'].includes(estado.get(k.id)!)).map((k) => k.id) : []));
  const [classe, setClasse] = useState<Classe | null>(() => classes.find((x) => x.v === p?.classe)?.v ?? null);
  const [avisos, setAvisos] = useState(p?.avisos ?? []);
  const [ia, setIa] = useState(p?.ia ?? false), [meu, setMeu] = useState(false);

  const n = marcados.size, e: Escolhas | null = classe && { classe, avisos, ia };
  const soDados = !n && !!p && !!e && livroMudou(livro, p, e);
  const falta = [!n && !soDados && 'escolher um capítulo', !classe && 'a classificação', n > 0 && !meu && 'confirmar que o texto é seu'].filter(Boolean);
  const atualiza = n > 0 && [...marcados].every((id) => estado.get(id) === 'mudou');
  const marcar = (id: string) => setMarcados((m) => { const s = new Set(m); if (!s.delete(id)) s.add(id); return s; });
  function enviar() {
    mudar((d) => publicar(d, livro.id, [...marcados], e!, Date.now()));
    avisar(!n ? 'Livro atualizado na Comunidade' : atualiza ? 'Atualizado com a versão de agora' : 'Publicado neste aparelho');
    ir(com('livro', livro.id), true);
  }
  return (
    <>
      <div className="lbl">Livro{outros && <button className="link-btn" onClick={trocar}>trocar</button>}</div>
      <div className="card livro"><Capa livro={livro} w={54} h={78} fonte={9} /><div className="info"><h3>{livro.titulo}</h3><div className="meta">{p ? plural(p.caps.length, 'capítulo publicado', 'capítulos publicados') : 'Nada publicado ainda'}</div></div></div>

      <div className="lbl">Capítulos{caps.length > 0 && <span>{n ? plural(n, 'marcado', 'marcados') : ''}</span>}</div>
      {caps.length ? (
        <div className="card c-marcar">
          {caps.map((k) => {
            const s = estado.get(k.id)!, fixo = s === 'publicado' || s === 'vazio';
            return (
              <div key={k.id}><label className={fixo ? 'fixo' : ''}>
                <input type="checkbox" checked={s === 'publicado' || marcados.has(k.id)} disabled={fixo} onChange={() => marcar(k.id)} />
                <span>{numero(caps, k)} · {k.titulo || 'Sem título'}</span>
                {s === 'publicado' && <span className="pill t-verde">publicado</span>}
                {s === 'mudou' && <span className="pill t-ambar">mudou</span>}
                {s === 'vazio' && <small>sem texto</small>}
              </label></div>
            );
          })}
        </div>
      ) : <div className="card meta">Este livro ainda não tem capítulos. <button className="link-btn" onClick={() => ir({ tela: 'area', id: livro.id, area: 'capitulos' })}>Ir para Capítulos</button></div>}
      {[...estado.values()].includes('mudou') && <div className="meta" style={{ margin: '8px 4px 0' }}>“Mudou”: o texto já não é o que está publicado. Marque para pôr a versão de agora no lugar.</div>}

      <div className="lbl">Classificação do livro</div>
      <div className="wrapchips" role="group" aria-label="Classificação do livro">
        {classes.map((x) => <button key={x.v} className={`chip${classe === x.v ? ' on' : ''}`} aria-pressed={classe === x.v} onClick={() => setClasse(x.v)}>{x.l}</button>)}
      </div>
      <div className="lbl">Avisos de conteúdo</div>
      <div className="wrapchips" role="group" aria-label="Avisos de conteúdo">
        {[...new Set([...AVISOS, ...avisos])].map((a) => <button key={a} className={`chip${avisos.includes(a) ? ' on' : ''}`} aria-pressed={avisos.includes(a)} onClick={() => setAvisos((xs) => (xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a]))}>{a}</button>)}
      </div>
      <div className="card c-marcar" style={{ marginTop: 16 }}>
        <div><label><input type="checkbox" checked={meu} onChange={(x) => setMeu(x.target.checked)} /><span>O texto é meu (ou tenho direito de publicar)</span></label></div>
        <div><label><input type="checkbox" checked={ia} onChange={(x) => setIa(x.target.checked)} /><span>Boa parte foi feita com IA<small>aparece o selo “Feito com IA”</small></span></label></div>
      </div>
      <button className="btn full" style={{ marginTop: 14 }} disabled={falta.length > 0} onClick={enviar}>{n ? `${atualiza ? 'Atualizar' : 'Publicar'} ${plural(n, 'capítulo', 'capítulos')}` : soDados ? 'Guardar mudanças do livro' : 'Publicar'}</button>
      {falta.length > 0 && <p className="meta c-falta">Falta {falta.join(', ').replace(/, ([^,]*)$/, ' e $1')}.</p>}
      {p && <button className="btn ghost full" style={{ marginTop: 8 }} onClick={() => ir(com('previa', livro.id))}>Criar prévia para o Feed</button>}
    </>
  );
}
