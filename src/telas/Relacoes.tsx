import { useState } from 'react';
import { TIPOS_RELACAO, type Ficha, type Relacao, type TipoRelacao } from '../data.ts';
import { fichasDoLivro, tipoInfo } from '../fichas.ts';
import { novoId } from '../livros.ts';
import { alternarLigacao, ligadasA, relacaoRepetida, relacoesDe, relacoesDoLivro, tipoRelacao } from '../relacoes.ts';
import { ir, useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { avisar, Icon, Sheet } from '../ui.tsx';
import { AbasFichas, Inicial } from './Fichas.tsx';

const nomeDe = (f: Ficha) => f.nome.trim() || 'Sem nome';
const abrirFicha = (f: Ficha) => ir({ tela: 'ficha', id: f.livroId, area: tipoInfo(f.tipo).area, ficha: f.id });
const Tipo = ({ r }: { r: Relacao }) => <span className={`pill t-${tipoRelacao(r).tom}`}>{tipoRelacao(r).l}</span>;

/** Folha de criar ou mudar uma relação. `de`: personagem de onde se partiu (na aba Relações, escolhe-se os dois). */
export function FolhaRelacao({ livroId, de, relacao, onClose }: { livroId: string; de?: string; relacao?: Relacao; onClose: () => void }) {
  const { dados, mudar } = useApp();
  const vivos = fichasDoLivro(dados.fichas, livroId, 'personagem');
  const fixo = dados.fichas.find((f) => f.id === de);
  // quem está na relação aparece na lista mesmo se a ficha estiver arquivada
  const pessoas = [...vivos, ...dados.fichas.filter((f) => f.excluidoEm === null && !vivos.includes(f) && (f.id === relacao?.deId || f.id === relacao?.paraId))];
  const livreCom = (a: string) => {
    const outros = pessoas.filter((p) => p.id !== a);
    return (outros.find((p) => !relacoesDe(dados, a).some((x) => x.outro.id === p.id)) ?? outros[0])?.id ?? '';
  };
  const [a, setA] = useState(() => de ?? relacao?.deId ?? pessoas[0]?.id ?? '');
  const [b, setB] = useState(() => (relacao ? (relacao.deId === a ? relacao.paraId : relacao.deId) : livreCom(a)));
  const [tipo, setTipo] = useState<TipoRelacao>(relacao?.tipo ?? 'familia');
  const [descricao, setDescricao] = useState(relacao?.descricao ?? '');
  const [excluir, setExcluir] = useState(false);
  const outro = pessoas.find((p) => p.id === b);

  if (!outro) return (
    <Sheet titulo="Nova relação" onClose={onClose}>
      <div className="vazio" style={{ padding: '16px 10px 24px' }}><b>Faltam personagens</b>Uma relação liga dois personagens. Crie {pessoas.length ? 'mais um' : 'pelo menos dois'} para começar.</div>
    </Sheet>
  );
  if (excluir && relacao) return (
    <Sheet onClose={onClose}>
      <div className="confirm">
        <h4>Excluir esta relação?</h4>
        <p>Ela sai das duas fichas. Os personagens continuam. Isso não pode ser desfeito.</p>
        <div className="row2">
          <button className="btn ghost" onClick={() => setExcluir(false)}>Cancelar</button>
          <button className="btn danger" onClick={() => { mudar((d) => ({ ...d, relacoes: d.relacoes.filter((r) => r.id !== relacao.id) })); onClose(); avisar('Relação excluída'); }}>Excluir</button>
        </div>
      </div>
    </Sheet>
  );

  const repetida = relacaoRepetida(dados.relacoes, { id: relacao?.id ?? '', deId: a, paraId: b, tipo });
  const salvar = () => {
    const agora = Date.now();
    // ao mudar uma relação, os lados (de/para) ficam como estavam
    const lados = relacao && relacao.paraId === a ? { deId: b, paraId: a } : { deId: a, paraId: b };
    const campos = { ...lados, tipo, descricao: descricao.trim(), editadoEm: agora };
    mudar((d) => ({ ...d, relacoes: relacao ? d.relacoes.map((r) => (r.id === relacao.id ? { ...r, ...campos } : r)) : [...d.relacoes, { id: novoId(), livroId, criadoEm: agora, ...campos }] }));
    onClose();
    avisar(relacao ? 'Relação salva' : 'Relação criada (aparece nas duas fichas)');
  };
  const chips = (sel: string, lista: Ficha[], escolher: (id: string) => void) => (
    <div className="wrapchips">{lista.map((p) => <button key={p.id} aria-pressed={sel === p.id} className={`chip${sel === p.id ? ' on' : ''}`} onClick={() => escolher(p.id)}>{nomeDe(p)}</button>)}</div>
  );
  return (
    <Sheet titulo={`${relacao ? 'Relação' : 'Nova relação'}${fixo ? ` de ${nomeDe(fixo)}` : ''}`} onClose={onClose}>
      {!fixo && <><div className="lbl" style={{ marginTop: 4 }}>De</div>{chips(a, pessoas, (id) => { setA(id); if (id === b) setB(relacao ? a : livreCom(id)); })}</>}
      <div className="lbl" style={fixo && { marginTop: 4 }}>Com</div>
      {chips(b, pessoas.filter((p) => p.id !== a), setB)}
      <div className="lbl">Tipo</div>
      <div className="wrapchips">{TIPOS_RELACAO.map((t) => <button key={t.v} aria-pressed={tipo === t.v} className={`chip${tipo === t.v ? ' on' : ''}`} onClick={() => setTipo(t.v)}>{t.l}</button>)}</div>
      <label className="lbl" htmlFor="rel-desc">Descrição</label>
      <textarea id="rel-desc" className="inp" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: avó e neta; cria a menina desde os 4 anos" />
      {repetida && <div className="meta" role="status" style={{ marginTop: 8 }}>Esses dois já têm uma relação deste tipo. Escolha outro tipo ou toque nela na lista para mudar.</div>}
      <button className="btn full" style={{ marginTop: 12 }} disabled={repetida} onClick={salvar}>Salvar</button>
      {relacao && (
        <div className="menu" style={{ marginTop: 8 }}>
          {(fixo ? [outro] : pessoas.filter((p) => p.id === a || p.id === b)).map((p) => <button key={p.id} onClick={() => abrirFicha(p)}><span className="ic"><Icon n="pessoa" /></span>Abrir a ficha de {nomeDe(p)}</button>)}
          <button className="danger" onClick={() => setExcluir(true)}><span className="ic"><Icon n="lixo" /></span>Excluir relação</button>
        </div>
      )}
    </Sheet>
  );
}

/** Aba Relações (prévia P5): lista de pares; o mapa fica para a F9. */
export function Relacoes({ livroId }: { livroId: string }) {
  const { dados } = useApp();
  const [folha, setFolha] = useState<null | 'nova' | Relacao>(null);
  const lista = relacoesDoLivro(dados, livroId);
  return (
    <>
      <Topo cima={dados.livros.find((l) => l.id === livroId)?.titulo ?? 'Livro'} tela="Fichas" />
      <main className="scroll">
        <AbasFichas livroId={livroId} atual="relacoes" />
        {lista.length === 0 ? (
          <div className="vazio">
            <div className="ic"><Icon n="ligar" /></div>
            <b>Nenhuma relação ainda</b>
            Quem é quem para quem: família, amizade, rivalidade… A relação aparece nas duas fichas.
            <div style={{ marginTop: 16 }}><button className="btn" onClick={() => setFolha('nova')}><Icon n="mais" /> Nova relação</button></div>
          </div>
        ) : (
          <>
            <div className="mapa-breve">
              <svg viewBox="0 0 300 120" aria-hidden="true"><circle cx="60" cy="60" r="16" /><circle cx="150" cy="30" r="16" /><circle cx="150" cy="92" r="16" /><circle cx="240" cy="60" r="16" /><path d="M75 54l60-18M75 66l60 20M165 34l60 20M165 88l60-22" /></svg>
              <span className="pill t-azul">Depois</span>
              <div className="meta" style={{ marginTop: 6 }}>Mapa de relações (fase F9). Por enquanto, em lista.</div>
            </div>
            <div className="card rels">
              {lista.map(({ r, de, para }) => <button key={r.id} className="rel" onClick={() => setFolha(r)}><span className="par"><b>{nomeDe(de)}</b> <span className="meta" aria-label="com">↔</span> <b>{nomeDe(para)}</b></span><Tipo r={r} /></button>)}
            </div>
          </>
        )}
      </main>
      {folha && <FolhaRelacao livroId={livroId} relacao={folha === 'nova' ? undefined : folha} onClose={() => setFolha(null)} />}
    </>
  );
}

/** Relações dentro da ficha do personagem. */
export function RelacoesDaFicha({ ficha }: { ficha: Ficha }) {
  const { dados } = useApp();
  const [folha, setFolha] = useState<null | 'nova' | Relacao>(null);
  const lista = relacoesDe(dados, ficha.id);
  return (
    <>
      <div className="lbl"><span>Relações{lista.length > 0 && ` · ${lista.length}`}</span><button className="link-btn toque" onClick={() => setFolha('nova')}>+ relação</button></div>
      {lista.length > 0 ? (
        <div className="card rels">
          {lista.map(({ r, outro }) => <button key={r.id} className="rel" onClick={() => setFolha(r)}><Inicial ficha={outro} /><span className="par"><b>{nomeDe(outro)}</b>{r.descricao && <span className="meta">{r.descricao}</span>}</span><Tipo r={r} /></button>)}
        </div>
      ) : <div className="meta" style={{ margin: '0 2px' }}>Família, amizade, rivalidade… Aparece nas duas fichas.</div>}
      {folha && <FolhaRelacao livroId={ficha.livroId} de={ficha.id} relacao={folha === 'nova' ? undefined : folha} onClose={() => setFolha(null)} />}
    </>
  );
}

/** "Ligado a", na ficha do local: personagens, climas e outros locais. */
export function LigadoA({ ficha }: { ficha: Ficha }) {
  const { dados, mudar } = useApp();
  const [aberta, setAberta] = useState(false);
  const ligadas = ligadasA(dados, ficha.id);
  // as ligadas que estão arquivadas também aparecem, para dar para desligar
  const opcoes = [...fichasDoLivro(dados.fichas, ficha.livroId), ...ligadas.filter((f) => f.arquivada)].filter((f) => f.id !== ficha.id);
  const grupos = (['personagem', 'clima', 'local'] as const).map((t) => [tipoInfo(t).pl, opcoes.filter((f) => f.tipo === t)] as const).filter(([, fs]) => fs.length);
  return (
    <>
      <div className="lbl">Ligado a</div>
      <div className="peo">
        {ligadas.map((f) => <button key={f.id} onClick={() => abrirFicha(f)}><Inicial ficha={f} />{nomeDe(f)}</button>)}
        <button className="add" onClick={() => setAberta(true)}>+ ligar</button>
      </div>
      {aberta && (
        <Sheet titulo={`Ligar ${nomeDe(ficha)} a`} onClose={() => setAberta(false)}>
          {opcoes.length === 0 && <div className="meta" style={{ margin: '4px 6px 12px' }}>Crie personagens, climas ou outros locais para ligar aqui.</div>}
          {grupos.map(([g, fs]) => (
            <section key={g}>
              <div className="lbl" style={{ marginTop: 10 }}>{g}</div>
              <div className="wrapchips">
                {fs.map((f) => { const on = ligadas.includes(f); return <button key={f.id} aria-pressed={on} className={`chip${on ? ' on' : ''}`} onClick={() => { const id = novoId(); mudar((d) => ({ ...d, ligacoes: alternarLigacao(d.ligacoes, ficha.livroId, ficha.id, f.id, id) })); }}>{on && '✓ '}{nomeDe(f)}</button>; })}
              </div>
            </section>
          ))}
          <button className="btn full" style={{ marginTop: 18 }} onClick={() => setAberta(false)}>Pronto</button>
        </Sheet>
      )}
    </>
  );
}

/** "Usado em", na ficha do clima: os locais ligados a ele (capítulos e cenas entram na parte 3). */
export function UsadoEm({ ficha }: { ficha: Ficha }) {
  const { dados } = useApp();
  const locais = ligadasA(dados, ficha.id).filter((f) => f.tipo === 'local');
  if (!locais.length) return null;
  return (
    <>
      <div className="lbl">Usado em</div>
      <div className="card rels">{locais.map((f) => <button key={f.id} className="rel" onClick={() => abrirFicha(f)}><span className="k">Local</span>{nomeDe(f)}</button>)}</div>
    </>
  );
}
