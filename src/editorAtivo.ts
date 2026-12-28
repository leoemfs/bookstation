import type { Editor } from '@tiptap/react';
import type { TipoFicha } from './data.ts';

/** O editor aberto agora (o + da barra de baixo insere nele). Fica fora do Editor.tsx para o editor carregar só quando abrir. */
export const ativo: {
  editor: Editor | null;
  /** Abre o menu "/" no cursor, já no tipo pedido. */
  citar: ((tipo?: TipoFicha) => void) | null;
  /** Põe uma imagem da galeria onde está o cursor. */
  porImagem: ((id: string) => void) | null;
  /** Tira a seleção da imagem do texto. */
  soltarImagem: (() => void) | null;
  /** "Pôr no texto", na página da imagem: ela entra quando o texto `chave` abrir, onde o cursor estava. */
  por: { chave: string; imagem: string } | null;
  /** Para onde rolar quando o texto `chave` (capítulo ou rascunho) abrir: a 1ª vez que a ficha é citada, um ponto exato ou a letra que se lia. */
  alvo: { chave: string; ficha?: string; pos?: number; letra?: number } | null;
  /** Onde o leitor abre (capítulo e letras antes). Null: onde a leitura parou. */
  ler: { cap: string; pos: number } | null;
} = { editor: null, citar: null, porImagem: null, soltarImagem: null, por: null, alvo: null, ler: null };
