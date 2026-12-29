import type { Imagem } from './data.ts';
import { useArquivo } from './arquivos.ts';
import { Icon } from './ui.tsx';

export const nomeImagem = (i: Pick<Imagem, 'titulo'>) => i.titulo.trim() || 'Sem título';

/** Largura sobre altura, para guardar o lugar da imagem na página antes de ela abrir. */
export const proporcao = (i: Pick<Imagem, 'largura' | 'altura'>) => (i.largura && i.altura ? i.largura / i.altura : 4 / 3);

/** A imagem guardada no aparelho. `inteira`: a grande (a miniatura aparece antes, enquanto ela abre). */
export function Figura({ imagem, inteira, enfeite }: { imagem: Imagem; inteira?: boolean; /** O nome já está escrito ao lado. */ enfeite?: boolean }) {
  const mini = useArquivo(imagem.arquivo, 'mini');
  const src = useArquivo(inteira ? imagem.arquivo : undefined, 'img') ?? mini;
  if (!src) return <span className={`fig${src === null ? ' faltou' : ''}`} role={src === null ? 'img' : undefined} aria-label={src === null ? 'Arquivo não encontrado' : undefined}>{src === null && <Icon n="imagem" />}</span>;
  return <img className="fig" src={src} alt={enfeite ? '' : nomeImagem(imagem)} width={imagem.largura || undefined} height={imagem.altura || undefined} loading={inteira ? 'eager' : 'lazy'} decoding="async" draggable={false} />;
}
