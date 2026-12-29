/** Leitura de um livro da Comunidade: o mesmo leitor do app, com a leitura guardada à parte. */
import { useMemo } from 'react';
import { comLeitura } from '../../comunidade.ts';
import type { Imagem } from '../../data.ts';
import { imagensDoLivro } from '../../imagens.ts';
import { comTexto } from '../../leitura.ts';
import { com } from '../../router.ts';
import { ir, useApp } from '../../store.tsx';
import { Paginas } from '../Leitor.tsx';
import { NaoAparece } from './LivroPublicado.tsx';
import { useAlternar, useCom } from './pecas.tsx';

const SEM_FICHAS = new Map();
const SEM_IMAGENS: ReadonlyMap<string, Imagem> = new Map();

export function LerPublicado({ id }: { id: string }) {
  const { dados } = useApp();
  const { c, v, mudarCom } = useCom(), alterna = useAlternar();
  const l = v.livros.find((x) => x.id === id);
  // num livro da própria pessoa, as imagens do texto são as da galeria dele
  const imagens = useMemo(() => (l?.meu ? new Map(imagensDoLivro(dados.imagens, id).map((x) => [x.id, x])) : SEM_IMAGENS), [dados.imagens, id, !l?.meu]);
  const caps = l ? comTexto(l.caps) : [];
  if (!l || !caps.length) return <NaoAparece o="Ler" />;
  const salvo = c.salvos.includes(id);
  return (
    <Paginas
      titulo={l.titulo} todos={l.caps} caps={caps} numeroDe={(k) => k.n} fichas={SEM_FICHAS} imagens={imagens}
      lendo={c.lendo[id] ?? { onde: null, marcas: [] }}
      mudarLendo={(fn) => mudarCom((x) => comLeitura(x, id, fn, Date.now()))}
      fim={l.concluido ? undefined : 'Fim do que já foi publicado'}
      acoes={() => (
        <>
          <button className="btn ghost" onClick={() => ir(com('livro', id))}>Página do livro</button>
          {l.meu ? <button className="btn ghost" onClick={() => ir(com('publicar', id))}>Publicar capítulo</button>
            : <button className="btn ghost" aria-pressed={salvo} onClick={() => alterna('salvos', id, 'Salvo na estante', 'Saiu da estante')}>{salvo ? '✓ Na estante' : 'Salvar na estante'}</button>}
        </>
      )}
    />
  );
}
