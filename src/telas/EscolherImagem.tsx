/** Trazer imagens do celular e escolher as que já estão na galeria. Usado pelo +, pela galeria, pelas fichas, pelas cenas e pelo editor. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { guardarArquivo, prepararImagem, type Preparado } from '../arquivos.ts';
import { CATEGORIAS_IMAGEM, type CategoriaImagem, type Imagem } from '../data.ts';
import { Figura, nomeImagem } from '../Figura.tsx';
import { alternarLigada, imagensDoLivro, imagensLigadas, novaImagem, tituloDoArquivo, type Alvo } from '../imagens.ts';
import { novoId } from '../livros.ts';
import { ir, useApp } from '../store.tsx';
import { avisar, Icon, Sheet } from '../ui.tsx';

/** Campo escondido que abre a galeria do celular e devolve a imagem já diminuída. `campo` precisa estar na tela. */
export function useArquivoDoCelular(aoAbrir: (p: Preparado, nome: string) => void): { escolher: () => void; campo: ReactNode } {
  const inp = useRef<HTMLInputElement>(null);
  const abriu = async (f: File | undefined) => {
    if (!f) return;
    avisar('Preparando a imagem…');
    try {
      aoAbrir(await prepararImagem(f), f.name);
      avisar('');
    } catch (e) {
      avisar((e as Error).message);
    }
  };
  return {
    escolher: () => inp.current?.click(),
    campo: <input ref={inp} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; abriu(f); }} />,
  };
}

/** Miniatura de uma imagem que ainda não foi guardada. */
export function PreviaArquivo({ de }: { de: Preparado }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(new Blob([de.cheia.bytes], { type: de.cheia.tipo }));
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [de]);
  return <div className="previa-img">{url && <img src={url} alt="" />}</div>;
}

export function EscolherCategoria({ valor, mudar }: { valor: CategoriaImagem; mudar: (c: CategoriaImagem) => void }) {
  return <div className="wrapchips">{CATEGORIAS_IMAGEM.map((c) => <button key={c.v} type="button" aria-pressed={valor === c.v} className={`chip${valor === c.v ? ' on' : ''}`} onClick={() => mudar(c.v)}>{c.l}</button>)}</div>;
}

/** Do celular para a galeria: escolher, conferir, dar nome e guardar. `ligar`: o que já fica ligado à imagem nova. */
export function useNovaImagem({ livroId, categoria = 'referencia', ligar, aoGuardar }: { livroId: string; categoria?: CategoriaImagem; ligar?: Partial<Record<Alvo, string[]>>; aoGuardar: (i: Imagem) => void }): { escolher: () => void; aberta: boolean; janela: ReactNode } {
  const { mudar } = useApp();
  const [nova, setNova] = useState<{ p: Preparado; titulo: string } | null>(null);
  const [cat, setCat] = useState(categoria);
  const [guardando, setGuardando] = useState(false);
  const { escolher, campo } = useArquivoDoCelular((p, nome) => { setCat(categoria); setNova({ p, titulo: tituloDoArquivo(nome) }); });
  const guardar = async () => {
    if (!nova || guardando) return;
    setGuardando(true);
    try {
      await guardarArquivo(nova.p);
      const { arquivo, largura, altura, bytes } = nova.p;
      const i = novaImagem(livroId, { arquivo, largura, altura, bytes }, Date.now(), novoId(), { titulo: nova.titulo, categoria: cat, ...ligar });
      mudar((d) => ({ ...d, imagens: [...d.imagens, i] }));
      setNova(null);
      aoGuardar(i);
    } catch (e) {
      avisar((e as Error).message);
    }
    setGuardando(false);
  };
  return {
    escolher,
    aberta: !!nova,
    janela: (
      <>
        {campo}
        {nova && (
          <Sheet titulo="Nova imagem" onClose={() => setNova(null)}>
            <form onSubmit={(e) => { e.preventDefault(); guardar(); }}>
              <PreviaArquivo de={nova.p} />
              <div className="field"><label htmlFor="ni">Título</label><input id="ni" className="inp" autoComplete="off" value={nova.titulo} placeholder="Ex.: O cais de manhã" onChange={(e) => setNova({ ...nova, titulo: e.target.value })} /></div>
              <div className="field"><span>Categoria</span><EscolherCategoria valor={cat} mudar={setCat} /></div>
              <button className="btn full" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
            </form>
          </Sheet>
        )}
      </>
    ),
  };
}

/** Várias de uma vez: entram direto na galeria, com o nome do arquivo, para arrumar depois. */
export function useVariasImagens(livroId: string, categoria: CategoriaImagem): { escolher: () => void; campo: ReactNode } {
  const { mudar } = useApp();
  const inp = useRef<HTMLInputElement>(null);
  const trazer = async (arquivos: File[]) => {
    const novas: Imagem[] = [], agora = Date.now();
    let erro = '', falhas = 0;
    for (const [n, f] of arquivos.entries()) {
      avisar(`Guardando ${n + 1} de ${arquivos.length}…`);
      const p = await prepararImagem(f).catch(() => null);
      if (!p) { falhas++; continue; }
      try { await guardarArquivo(p); } catch (e) { erro = (e as Error).message; break; }
      const { arquivo, largura, altura, bytes } = p;
      novas.push(novaImagem(livroId, { arquivo, largura, altura, bytes }, agora - n, novoId(), { titulo: tituloDoArquivo(f.name), categoria }));
    }
    if (novas.length) mudar((d) => ({ ...d, imagens: [...d.imagens, ...novas] }));
    const n = novas.length;
    avisar(erro || [n ? `${n} ${n === 1 ? 'imagem guardada' : 'imagens guardadas'}.` : '', falhas ? `${falhas} não ${falhas === 1 ? 'abriu' : 'abriram'}.` : ''].filter(Boolean).join(' '));
  };
  return {
    escolher: () => inp.current?.click(),
    campo: <input ref={inp} type="file" accept="image/*" multiple hidden onChange={(e) => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) trazer(fs); }} />,
  };
}

/** Etiquetas de categoria, só das que têm imagem. */
export function FiltroImagens({ imagens, valor, mudar }: { imagens: Imagem[]; valor: CategoriaImagem | ''; mudar: (c: CategoriaImagem | '') => void }) {
  const usadas = CATEGORIAS_IMAGEM.filter((c) => imagens.some((i) => i.categoria === c.v));
  if (usadas.length < 2) return null;
  return <div className="row">{[{ v: '' as const, l: 'Todas' }, ...usadas].map((c) => <button key={c.v} type="button" aria-pressed={valor === c.v} className={`chip${valor === c.v ? ' on' : ''}`} onClick={() => mudar(c.v)}>{c.l}</button>)}</div>;
}

/** Folha com a galeria do livro para escolher. `varias`: liga e desliga, até tocar em Pronto; sem ela, a primeira escolhida fecha a folha. */
export function FolhaImagens({ livroId, titulo, marcadas, varias, categoria, aoEscolher, extra, onClose }: {
  livroId: string;
  titulo: string;
  marcadas: string[];
  varias?: boolean;
  categoria?: CategoriaImagem;
  aoEscolher: (id: string, imagem: Imagem) => void;
  extra?: ReactNode;
  onClose: () => void;
}) {
  const { dados } = useApp();
  const [filtro, setFiltro] = useState<CategoriaImagem | ''>('');
  const escolheu = (i: Imagem) => { aoEscolher(i.id, i); if (!varias) onClose(); };
  const nova = useNovaImagem({ livroId, categoria, aoGuardar: escolheu });
  const todas = imagensDoLivro(dados.imagens, livroId);
  const lista = todas.filter((i) => !filtro || i.categoria === filtro);
  return (
    <>
      {!nova.aberta && (
        <Sheet titulo={titulo} onClose={onClose}>
          {todas.length === 0 && <div className="meta" style={{ margin: '4px 6px 14px' }}>A galeria deste livro ainda está vazia. A imagem que você trouxer também fica lá.</div>}
          <FiltroImagens imagens={todas} valor={filtro} mudar={setFiltro} />
          {lista.length > 0 && (
            <div className="galeria na-folha">
              {lista.map((i) => { const on = marcadas.includes(i.id); return <button key={i.id} type="button" aria-pressed={on} className={on ? 'on' : ''} onClick={() => escolheu(i)}><Figura imagem={i} enfeite /><span>{nomeImagem(i)}</span>{on && <i className="pin" aria-hidden="true">✓</i>}</button>; })}
            </div>
          )}
          <div className="stack" style={{ gap: 8, marginTop: 14 }}>
            {varias && todas.length > 0 && <button type="button" className="btn full" onClick={onClose}>Pronto</button>}
            <button type="button" className={`btn full${todas.length ? ' ghost' : ''}`} onClick={nova.escolher}><Icon n="imagem" /> Escolher do celular</button>
            {extra}
          </div>
        </Sheet>
      )}
      {nova.janela}
    </>
  );
}

/** Linha "Imagens" das fichas, das cenas e dos capítulos: as ligadas e o + para ligar outra. */
export function TiraImagens({ livroId, alvo, id, titulo, categoria }: { livroId: string; alvo: Alvo; id: string; titulo: string; categoria?: CategoriaImagem }) {
  const { dados, mudar } = useApp();
  const [aberta, setAberta] = useState(false);
  const ligadas = imagensLigadas(dados.imagens, alvo, id);
  return (
    <>
      <div className="lbl">Imagens{ligadas.length > 0 && ` · ${ligadas.length}`}</div>
      <div className="tira">
        {ligadas.map((i) => <button key={i.id} aria-label={nomeImagem(i)} onClick={() => ir({ tela: 'imagem', id: livroId, img: i.id })}><Figura imagem={i} enfeite /></button>)}
        <button className="add" onClick={() => setAberta(true)}><Icon n="mais" />imagem</button>
      </div>
      {aberta && <FolhaImagens livroId={livroId} titulo={titulo} varias categoria={categoria} marcadas={ligadas.map((i) => i.id)} aoEscolher={(img) => mudar((d) => ({ ...d, imagens: alternarLigada(d.imagens, img, alvo, id) }))} onClose={() => setAberta(false)} />}
    </>
  );
}
