import { useState, type ReactNode } from 'react';
import type { Ficha, TipoFicha } from '../data.ts';
import { ativo } from '../editorAtivo.ts';
import { categoria, fichaRestaurar, fichasDoLivro, tipoInfo } from '../fichas.ts';
import { apareceEm, lugaresEmLinha, nomeLugar, resumoFicha, type Lugar } from '../referencias.ts';
import { ir, useApp } from '../store.tsx';
import { avisar, Sheet } from '../ui.tsx';
import { Inicial } from './Fichas.tsx';

export const nomeDe = (f: Ficha) => f.nome.trim() || 'Sem nome';
export const abrirFicha = (f: Ficha) => ir({ tela: 'ficha', id: f.livroId, area: tipoInfo(f.tipo).area, ficha: f.id });
export const emLugares = (n: number) => `Aparece em ${n} ${n === 1 ? 'lugar' : 'lugares'}`;

const TIPO_LUGAR: Record<Lugar['tipo'], string> = { capitulo: 'Capítulo', cena: 'Cena', rascunho: 'Rascunho' };
/** Leva ao lugar; se a ficha é citada no texto, abre já no ponto da primeira citação. */
function abrirLugar(l: Lugar, f: Ficha) {
  if (l.vezes) ativo.alvo = { chave: l.id, ficha: f.id };
  if (l.tipo === 'cena') ir({ tela: 'cena', id: f.livroId, cap: l.cap, cena: l.id });
  else if (l.tipo === 'rascunho') ir({ tela: 'rascunho', id: f.livroId, rasc: l.id });
  else ir({ tela: l.vezes ? 'editor' : 'capitulo', id: f.livroId, cap: l.id });
}

/** "Aparece em" (prévia P5): capítulos com quantas vezes, cenas e rascunhos. No clima, "Usado em" começa pelos locais ligados. */
export function ApareceEm({ ficha, locais = [] }: { ficha: Ficha; locais?: Ficha[] }) {
  const { dados } = useApp();
  const [todos, setTodos] = useState(false);
  const linhas: [k: string, nome: string, vezes: number, abrir: () => void][] = [
    ...locais.map((f): [string, string, number, () => void] => ['Local', nomeDe(f), 0, () => abrirFicha(f)]),
    ...apareceEm(dados, ficha).map((l): [string, string, number, () => void] => [TIPO_LUGAR[l.tipo], nomeLugar(l), l.vezes, () => abrirLugar(l, ficha)]),
  ];
  const mostra = todos || linhas.length <= 7 ? linhas : linhas.slice(0, 6);
  return (
    <>
      <div className="lbl">{ficha.tipo === 'clima' ? 'Usado em' : 'Aparece em'}{linhas.length > 0 && ` · ${linhas.length}`}</div>
      {linhas.length ? (
        <div className="card rels">
          {mostra.map(([k, nome, vezes, abrir], i) => <button key={i} className="rel" onClick={abrir}><span className="k">{k}</span><span className="par">{nome}</span>{vezes > 1 && <small className="vezes">{vezes}×</small>}</button>)}
          {mostra.length < linhas.length && <button className="rel" onClick={() => setTodos(true)}><span className="link-btn">ver os {linhas.length}</span></button>}
        </div>
      ) : <div className="meta" style={{ margin: '0 2px' }}>Em nenhum lugar ainda. Escrevendo um capítulo ou rascunho, digite / para citar esta ficha.</div>}
    </>
  );
}

/**
 * Fichas ligadas em etiquetas, com "+ ligar" (capítulo, cena e "Ligado a" do local).
 * `fixas`: as que já estão por outro motivo (citadas no texto) e não dá para desligar aqui.
 */
export function FichasLigadas({ livroId, titulo, fixas = [], ligadas, exceto, ordem = ['personagem', 'local', 'clima'], aviso, alternar }: {
  livroId: string;
  titulo: string;
  fixas?: Ficha[];
  ligadas: Ficha[];
  exceto?: string;
  ordem?: TipoFicha[];
  aviso?: ReactNode;
  alternar: (f: Ficha) => void;
}) {
  const { dados } = useApp();
  const [aberta, setAberta] = useState(false);
  // as ligadas que estão arquivadas também aparecem, para dar para desligar
  const opcoes = [...fichasDoLivro(dados.fichas, livroId), ...ligadas.filter((f) => f.arquivada)].filter((f) => f.id !== exceto && !fixas.includes(f));
  const grupos = ordem.map((t) => [tipoInfo(t).pl, opcoes.filter((f) => f.tipo === t)] as const).filter(([, fs]) => fs.length);
  return (
    <>
      <div className="peo">
        {[...fixas, ...ligadas].map((f) => <button key={f.id} onClick={() => abrirFicha(f)}><Inicial ficha={f} />{nomeDe(f)}</button>)}
        <button className="add" onClick={() => setAberta(true)}>+ ligar</button>
      </div>
      {aberta && (
        <Sheet titulo={titulo} onClose={() => setAberta(false)}>
          {opcoes.length === 0 && <div className="meta" style={{ margin: '4px 6px 12px' }}>{fixas.length ? 'Todas as fichas do livro já estão aqui.' : exceto ? 'Crie personagens, climas ou outros locais para ligar aqui.' : 'Crie personagens, locais ou climas para ligar aqui.'}</div>}
          {grupos.map(([g, fs]) => (
            <section key={g}>
              <div className="lbl" style={{ marginTop: 10 }}>{g}</div>
              <div className="wrapchips">
                {fs.map((f) => { const on = ligadas.includes(f); return <button key={f.id} aria-pressed={on} className={`chip${on ? ' on' : ''}`} onClick={() => alternar(f)}>{on && '✓ '}{nomeDe(f)}</button>; })}
              </div>
            </section>
          ))}
          {fixas.length > 0 && aviso && <div className="meta" style={{ margin: '14px 4px 0' }}>{aviso}</div>}
          <button className="btn full" style={{ marginTop: 18 }} onClick={() => setAberta(false)}>Pronto</button>
        </Sheet>
      )}
    </>
  );
}

/** Resumo da ficha ao tocar na referência (prévia P3), sem sair do texto. */
export function ResumoFicha({ ficha: f, onAbrir, onClose }: { ficha: Ficha; onAbrir: () => void; onClose: () => void }) {
  const { dados, mudar } = useApp();
  const campos = resumoFicha(f), onde = lugaresEmLinha(apareceEm(dados, f));
  const naLixeira = f.excluidoEm !== null;
  const sub = f.tipo === 'personagem' ? [categoria(f).l, f.campos.ocupacao?.trim()] : [tipoInfo(f.tipo).l, categoria(f).v !== f.tipo && categoria(f).l.toLowerCase()];
  return (
    <Sheet onClose={onClose}>
      <div className="fic"><Inicial ficha={f} /><div><h4>{nomeDe(f)}</h4><div className="meta">{sub.filter(Boolean).join(' · ')}</div></div></div>
      {naLixeira ? <p className="fic-frase">Esta ficha está na lixeira. O nome continua no texto.</p> : (
        <>
          {f.resumo.trim() && <p className="fic-frase">{f.resumo.trim()}</p>}
          {campos.length > 0 && <dl className="kv">{campos.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          {!campos.length && !f.resumo.trim() && <div className="meta" style={{ marginBottom: 10 }}>Ficha ainda com poucos dados.</div>}
          {onde && <div className="refs" style={{ marginBottom: 14 }}>{f.tipo === 'clima' ? 'Usado' : 'Aparece'} em: {onde}</div>}
        </>
      )}
      <div className="row2">
        <button className="btn ghost" onClick={onClose}>Fechar</button>
        {naLixeira
          ? <button className="btn" onClick={() => { mudar((d) => ({ ...d, fichas: fichaRestaurar(d.fichas, f.id) })); avisar('Ficha recuperada'); }}>Recuperar ficha</button>
          : <button className="btn" onClick={onAbrir}>Abrir ficha</button>}
      </div>
    </Sheet>
  );
}
