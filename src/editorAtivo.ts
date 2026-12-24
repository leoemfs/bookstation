import type { Editor } from '@tiptap/react';
import type { TipoFicha } from './data.ts';

/** O editor aberto agora (o + da barra de baixo insere nele). Fica fora do Editor.tsx para o editor carregar só quando abrir. */
export const ativo: {
  editor: Editor | null;
  /** Abre o menu "/" no cursor, já no tipo pedido. */
  citar: ((tipo?: TipoFicha) => void) | null;
  /** Para onde rolar quando o texto `chave` (capítulo ou rascunho) abrir: a 1ª vez que a ficha é citada ou um ponto exato. */
  alvo: { chave: string; ficha?: string; pos?: number } | null;
} = { editor: null, citar: null, alvo: null };
