/**
 * Imagens dentro do texto (F7 parte 2). É um nó `imagem` do documento, sempre entre parágrafos, com o id da imagem da galeria,
 * o tamanho na página e a legenda. O arquivo e o formato vêm da galeria: trocar o arquivo lá troca aqui.
 */
import type { Doc } from './data.ts';

export type TamanhoImagem = 'pequena' | 'media' | 'inteira';
export const TAMANHOS_IMAGEM: { v: TamanhoImagem; l: string }[] = [
  { v: 'pequena', l: 'Pequena' },
  { v: 'media', l: 'Média' },
  { v: 'inteira', l: 'Inteira' },
];
export interface NoImagem { id: string; tamanho: TamanhoImagem; legenda: string }

/** Nas contas de letras do leitor e do editor, a imagem vale uma: assim uma página só com imagem também tem lugar. */
export const LETRA_IMAGEM = '\uFFFC';

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
export const ehImagem = (n: Doc) => n?.type === 'imagem';
export const lerImagem = (n: Doc): NoImagem => ({ id: texto(n.attrs?.id), tamanho: TAMANHOS_IMAGEM.find((t) => t.v === n.attrs?.tamanho)?.v ?? 'media', legenda: texto(n.attrs?.legenda) });

/** Troca o id de cada imagem; a que fica sem id (undefined) sai do texto. Devolve o mesmo documento se nada mudou. */
export function mapearImagens<T extends Doc | null>(doc: T, novoId: (id: string) => string | undefined): T {
  if (!Array.isArray(doc?.content) || !doc.content.some(ehImagem)) return doc;
  let mudou = false;
  const content = doc.content.flatMap((n): Doc[] => {
    if (!ehImagem(n)) return [n];
    const i = lerImagem(n), id = novoId(i.id);
    if (id && id === n.attrs?.id && i.tamanho === n.attrs.tamanho && i.legenda === n.attrs.legenda) return [n];
    mudou = true;
    return id ? [{ type: 'imagem', attrs: { ...i, id } }] : [];
  });
  return mudou ? { ...doc, content: content.length ? content : [{ type: 'paragraph' }] } : doc;
}
/** Tira do texto as imagens que não existem mais neste livro (as da lixeira contam: podem voltar). */
export const conferirImagens = <T extends Doc | null>(doc: T, existe: (id: string) => boolean): T => mapearImagens(doc, (id) => (existe(id) ? id : undefined));
/** Ao copiar para outro livro: troca os ids. A imagem que não foi junto sai do texto. */
export const trocarImagens = <T extends Doc | null>(doc: T, ids: ReadonlyMap<string, string>): T => mapearImagens(doc, (id) => ids.get(id));

const NENHUMA: ReadonlySet<string> = new Set();
const guardadas = new WeakMap<Doc, ReadonlySet<string>>();
/** Imagens usadas no documento (o documento nunca é alterado no lugar, então dá para guardar a resposta). */
export function imagensDoDoc(doc: Doc | null): ReadonlySet<string> {
  if (!doc) return NENHUMA;
  let ids = guardadas.get(doc);
  if (!ids) {
    const achadas = Array.isArray(doc.content) ? doc.content.filter(ehImagem).map((n) => lerImagem(n).id) : [];
    guardadas.set(doc, (ids = achadas.length ? new Set(achadas) : NENHUMA));
  }
  return ids;
}
