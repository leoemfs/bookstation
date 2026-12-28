import type { CSSProperties } from 'react';
import type { Imagem } from './data.ts';
import { useArquivo } from './arquivos.ts';
import { Icon } from './ui.tsx';

export const nomeImagem = (i: Pick<Imagem, 'titulo'>) => i.titulo.trim() || 'Sem título';

/** Para a imagem no texto já ocupar o lugar certo antes de o arquivo abrir (`.notexto` em styles.css). */
export const proporcao = (i: Pick<Imagem, 'largura' | 'altura'>) => (i.largura && i.altura ? ({ '--r': i.largura / i.altura } as CSSProperties) : undefined);

/** A imagem guardada no aparelho. `inteira`: a grande (a miniatura aparece antes, enquanto ela abre). `pronta`: abre mesmo fora da tela (as páginas do leitor). */
export function Figura({ imagem, inteira, enfeite, pronta }: { imagem: Imagem; inteira?: boolean; /** O nome já está escrito ao lado. */ enfeite?: boolean; pronta?: boolean }) {
  const mini = useArquivo(imagem.arquivo, 'mini');
  const src = useArquivo(inteira ? imagem.arquivo : undefined, 'img') ?? mini;
  if (!src) return <span className={`fig${src === null ? ' faltou' : ''}`} role={src === null ? 'img' : undefined} aria-label={src === null ? 'Arquivo não encontrado' : undefined}>{src === null && <Icon n="imagem" />}</span>;
  return <img className="fig" src={src} alt={enfeite ? '' : nomeImagem(imagem)} width={imagem.largura || undefined} height={imagem.altura || undefined} loading={pronta ? 'eager' : 'lazy'} decoding={pronta ? 'sync' : 'async'} draggable={false} />;
}
