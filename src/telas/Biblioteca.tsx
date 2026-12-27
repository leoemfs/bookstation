import { useEffect, useState } from 'react';
import { SITUACOES } from '../data.ts';
import { contagens, filtrar, naLixeira, ordenar, quando, type Filtro, type Ordem } from '../livros.ts';
import { ir, useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { ConviteBarra } from '../Tutoriais.tsx';
import { Capa, Icon, PillSituacao, Sheet } from '../ui.tsx';
import { useImportar } from '../Importar.tsx';
import { capsNaLixeira, totais } from '../capitulos.ts';
import { fichasNaLixeira } from '../fichas.ts';
import { imagensNaLixeira } from '../imagens.ts';

const ORDENS: { v: Ordem; l: string }[] = [
  { v: 'edicao', l: 'Última edição' },
  { v: 'titulo', l: 'Título' },
  { v: 'criacao', l: 'Mais novos' },
];

export function Biblioteca({ buscando, setBuscando }: { buscando: boolean; setBuscando: (v: boolean) => void }) {
  const { dados } = useApp();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [ordem, setOrdem] = useState<Ordem>(() => (localStorage.getItem('bookstation:ordem') as Ordem) || 'edicao');
  const [q, setQ] = useState('');
  const [ordenando, setOrdenando] = useState(false);
  const importar = useImportar();
  useEffect(() => { if (!buscando) setQ(''); }, [buscando]);
  const c = contagens(dados.livros);
  const lixo = naLixeira(dados.livros).length + capsNaLixeira(dados.capitulos).length + fichasNaLixeira(dados.fichas).length + imagensNaLixeira(dados.imagens).length;
  const temLivros = dados.livros.some((l) => l.excluidoEm === null);
  const lista = ordenar(filtrar(dados.livros, filtro, q), ordem);
  const agora = Date.now();
  const chips: { v: Filtro; l: string }[] = [{ v: 'todos', l: 'Todos' }, ...SITUACOES.filter((s) => c[s.v] > 0).map((s) => ({ v: s.v as Filtro, l: s.l })), ...(c.arquivados ? [{ v: 'arquivados' as Filtro, l: 'Arquivados' }] : [])];

  return (
    <>
      <Topo
        tela="BookStation"
        menu={[
          { ic: 'ordem', t: 'Ordenar livros', off: !temLivros, fn: () => setOrdenando(true) },
          { ic: 'lixo', t: lixo ? `Lixeira (${lixo})` : 'Lixeira', fn: () => ir({ tela: 'lixeira' }) },
          { ic: 'enviar', t: 'Importar backup', fn: importar.escolher },
        ]}
        busca={{ ic: 'busca', t: 'Buscar livros', off: !temLivros, fn: () => setBuscando(true) }}
      />
      {buscando && (
        <div className="busca">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por título, gênero ou descrição" aria-label="Buscar" />
          <button className="ib" aria-label="Fechar busca" onClick={() => setBuscando(false)}><Icon n="fechar" /></button>
        </div>
      )}
      <main className={`scroll${buscando ? ' com-busca' : ''}`}>
        {!buscando && <ConviteBarra />}
        <h1 className="h">Biblioteca</h1>
        {temLivros ? (
          <>
            <div className="row">
              {chips.map((x) => (
                <button key={x.v} className={`chip${filtro === x.v ? ' on' : ''}`} onClick={() => setFiltro(x.v)}>
                  {x.l} {c[x.v]}
                </button>
              ))}
            </div>
            <div className="stack" style={{ marginTop: 12 }}>
              {lista.map((l) => (
                <button key={l.id} className="card livro" onClick={() => ir({ tela: 'livro', id: l.id })}>
                  <Capa livro={l} w={70} h={100} fonte={11} />
                  <div className="info">
                    <h3>{l.titulo}</h3>
                    {l.generos.length > 0 && <div className="meta">{l.generos.join(' · ')}</div>}
                    {l.descricao && <div className="meta" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{l.descricao}</div>}
                    <div className="meta" style={{ color: 'var(--faint)' }}>editado {quando(l.editadoEm, agora)} · {totais(dados.capitulos, l.id).capitulos} {totais(dados.capitulos, l.id).capitulos === 1 ? 'capítulo' : 'capítulos'}</div>
                    <PillSituacao s={l.situacao} livro={l} />
                  </div>
                </button>
              ))}
              {lista.length === 0 && <div className="vazio">{q ? 'Nenhum livro com essa busca.' : 'Nenhum livro neste filtro.'}</div>}
            </div>
          </>
        ) : (
          <div className="vazio">
            <div className="ic"><Icon n="livro" /></div>
            <b>Sua biblioteca está vazia</b>
            Comece com uma ideia simples. Só o título é necessário.
            <div style={{ marginTop: 18 }}><button className="btn" onClick={() => ir({ tela: 'novo' })}><Icon n="mais" /> Novo livro</button></div>
            {lixo > 0 && <div style={{ marginTop: 14 }}><button className="link-btn toque" onClick={() => ir({ tela: 'lixeira' })}>Ver a lixeira ({lixo})</button></div>}
          </div>
        )}
      </main>
      {ordenando && (
        <Sheet titulo="Ordenar livros por" onClose={() => setOrdenando(false)}>
          <div className="menu">
            {ORDENS.map((o) => <button key={o.v} className={ordem === o.v ? 'on' : ''} aria-pressed={ordem === o.v} onClick={() => { setOrdem(o.v); try { localStorage.setItem('bookstation:ordem', o.v); } catch { /* ignora */ } setOrdenando(false); }}>{o.l}</button>)}
          </div>
        </Sheet>
      )}
      {importar.janela}
    </>
  );
}
