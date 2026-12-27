import { useState } from 'react';
import type { CategoriaImagem } from '../data.ts';
import { Figura, nomeImagem } from '../Figura.tsx';
import { buscarImagens, espacoDasImagens, imagensDoLivro, tamanhoEmTexto } from '../imagens.ts';
import { ir, useApp } from '../store.tsx';
import { Topo } from '../Topo.tsx';
import { CartaoGuia } from '../Tutoriais.tsx';
import { avisar, Icon } from '../ui.tsx';
import { FiltroImagens, useNovaImagem, useVariasImagens } from './EscolherImagem.tsx';
import { AbasFichas } from './Fichas.tsx';

/** Galeria do livro (prévia P11): grade, filtro por categoria e a referência marcada. */
export function Imagens({ livroId }: { livroId: string }) {
  const { dados } = useApp();
  const livro = dados.livros.find((l) => l.id === livroId);
  const [filtro, setFiltro] = useState<CategoriaImagem | ''>('');
  const [q, setQ] = useState<string | null>(null);
  const todas = imagensDoLivro(dados.imagens, livroId);
  // se a última imagem da categoria saiu, o filtro volta para "Todas"
  const ativo = todas.some((i) => i.categoria === filtro) ? filtro : '';
  const lista = buscarImagens(todas, q ?? '').filter((i) => !ativo || i.categoria === ativo);
  const nova = useNovaImagem({ livroId, categoria: ativo || undefined, aoGuardar: () => avisar('Imagem guardada') });
  const varias = useVariasImagens(livroId, ativo || 'referencia');
  return (
    <>
      <Topo
        cima={livro?.titulo ?? 'Livro'}
        tela="Fichas"
        menu={[{ ic: 'imagem', t: 'Escolher várias imagens', fn: varias.escolher }]}
        busca={{ ic: 'busca', t: 'Buscar imagens', off: !todas.length, fn: () => setQ(q ?? '') }}
      />
      {q !== null && <div className="busca"><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar em imagens" aria-label="Buscar" /><button className="ib" aria-label="Fechar busca" onClick={() => setQ(null)}><Icon n="fechar" /></button></div>}
      <main className={`scroll${q !== null ? ' com-busca' : ''}`}>
        <AbasFichas livroId={livroId} atual="imagens" />
        <CartaoGuia id="imagens" />
        <FiltroImagens imagens={todas} valor={ativo} mudar={setFiltro} />
        {todas.length === 0 ? (
          <div className="vazio">
            <div className="ic"><Icon n="imagem" /></div>
            <b>Nenhuma imagem ainda</b>
            Rostos, lugares, roupas, mapas: o que ajudar você a enxergar a história.
            <div style={{ marginTop: 16 }}><button className="btn" onClick={nova.escolher}><Icon n="mais" /> Nova imagem</button></div>
          </div>
        ) : (
          <>
            {lista.length > 0 && (
              <div className="galeria">
                {lista.map((i) => <button key={i.id} onClick={() => ir({ tela: 'imagem', id: livroId, img: i.id })}><Figura imagem={i} enfeite /><span>{nomeImagem(i)}</span>{livro?.referencia === i.id && <i className="pin" role="img" aria-label="Referência ao escrever"><Icon n="marcador" /></i>}</button>)}
              </div>
            )}
            {lista.length === 0 && <div className="vazio">Nenhuma imagem com essa busca.</div>}
            <div className="meta" style={{ margin: '12px 4px' }}>
              {todas.length} {todas.length === 1 ? 'imagem' : 'imagens'}, {tamanhoEmTexto(espacoDasImagens(todas))} neste aparelho.
              {todas.some((i) => i.id === livro?.referencia) && ' O marcador dourado é a referência ao escrever.'}
            </div>
          </>
        )}
      </main>
      {nova.janela}
      {varias.campo}
    </>
  );
}
