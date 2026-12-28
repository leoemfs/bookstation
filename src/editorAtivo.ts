import type { Editor } from '@tiptap/react';
import type { Imagem, TipoFicha } from './data.ts';

/** O editor aberto agora (o + da barra de baixo insere nele). Fica fora do Editor.tsx para o editor carregar só quando abrir. */
export const ativo: {
  editor: Editor | null;
  /** Abre o menu "/" no cursor, já no tipo pedido. */
  citar: ((tipo?: TipoFicha) => void) | null;
  /** Põe uma imagem da galeria no texto, no lugar do cursor. */
  porImagem: ((i: Pick<Imagem, 'id' | 'titulo'>) => void) | null;
  /** Desmarca a imagem do texto (o cursor vai para depois dela). */
  soltarImagem: (() => void) | null;
  /** Onde o cursor estava no último texto fechado. */
  cursor: { chave: string; pos: number } | null;
  /** O que fazer quando o texto `chave` (capítulo ou rascunho) abrir: rolar até a 1ª vez que a ficha é citada, um ponto exato ou a letra que se lia, ou pôr uma imagem. */
  alvo: { chave: string; ficha?: string; pos?: number; letra?: number; imagem?: Pick<Imagem, 'id' | 'titulo'> } | null;
  /** Onde o leitor abre (capítulo e letras antes). Null: onde a leitura parou. */
  ler: { cap: string; pos: number } | null;
} = { editor: null, citar: null, porImagem: null, soltarImagem: null, cursor: null, alvo: null, ler: null };
