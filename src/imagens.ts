/** Imagens do livro: galeria, ligações, foto das fichas, referência ao escrever, lixeira e cópia para outro livro. Sem tela, sem banco.
 * Imagem na lixeira só some da tela: a foto, a referência e as ligações ficam guardadas e voltam com ela. */
import type { CategoriaImagem, Dados, Doc, Ficha, Imagem, Livro, TipoFicha } from './data.ts';
import { conferirImagens, imagensDoDoc } from './imagensDoc.ts';
import { DIAS_LIXEIRA, semAcento } from './livros.ts';

/** A que uma imagem pode ser ligada. */
export type Alvo = 'fichas' | 'capitulos' | 'cenas';
type ComImagens = Pick<Dados, 'imagens'>;

/** Arquivo já diminuído, pronto para virar imagem do livro. */
export interface NovoArquivo { arquivo: string; largura: number; altura: number; bytes: number }

export function novaImagem(livroId: string, a: NovoArquivo, agora: number, id: string, e: { titulo?: string; categoria?: CategoriaImagem } & Partial<Record<Alvo, string[]>> = {}): Imagem {
  return { id, livroId, ...a, titulo: (e.titulo ?? '').trim(), categoria: e.categoria ?? 'referencia', descricao: '', tags: [], fichas: e.fichas ?? [], capitulos: e.capitulos ?? [], cenas: e.cenas ?? [], excluidoEm: null, criadoEm: agora, editadoEm: agora };
}

/** "IMG_2034.jpg" não diz nada; "cais-velho.png" vira "cais velho". */
export function tituloDoArquivo(nome: string): string {
  const t = nome.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return /^(img|image|imagem|foto|photo|dsc|pxl|screenshot|captura de tela|whatsapp image|wa)?[\s\d:.()]*(wa\d+)?$/i.test(t) || /^[0-9a-f\s]{16,}$/i.test(t) ? '' : t.slice(0, 60);
}

export const categoriaDaFicha = (t: TipoFicha): CategoriaImagem => (t === 'personagem' || t === 'local' || t === 'objeto' ? t : 'referencia');

/** Imagens do livro fora da lixeira, da mais nova para a mais antiga. */
export const imagensDoLivro = (imagens: Imagem[], livroId: string) => imagens.filter((i) => i.livroId === livroId && i.excluidoEm === null).sort((a, b) => b.criadoEm - a.criadoEm);
export const imagemViva = (d: ComImagens, id: string | null) => (id ? d.imagens.find((i) => i.id === id && i.excluidoEm === null) : undefined);
export const fotoDe = (d: ComImagens, f: Pick<Ficha, 'foto'>) => imagemViva(d, f.foto);
export const referenciaDe = (d: ComImagens, l: Pick<Livro, 'referencia'>) => imagemViva(d, l.referencia);

export function buscarImagens(imagens: Imagem[], q: string): Imagem[] {
  const t = semAcento(q.trim());
  return t ? imagens.filter((i) => semAcento([i.titulo, i.descricao, ...i.tags].join('\n')).includes(t)) : imagens;
}
export const etiquetasDeImagens = (imagens: Imagem[]) => [...new Set(imagens.flatMap((i) => i.tags))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

export const atualizarImagem = (imagens: Imagem[], id: string, p: Partial<Omit<Imagem, 'id' | 'livroId'>>, agora: number) => imagens.map((i) => (i.id === id ? { ...i, ...p, editadoEm: agora } : i));

/* ---------- ligações, foto e referência ---------- */

export const imagensLigadas = (imagens: Imagem[], alvo: Alvo, id: string) => imagens.filter((i) => i.excluidoEm === null && i[alvo].includes(id)).sort((a, b) => b.criadoEm - a.criadoEm);
export const alternarLigada = (imagens: Imagem[], id: string, alvo: Alvo, com: string) => imagens.map((i) => (i.id === id ? { ...i, [alvo]: i[alvo].includes(com) ? i[alvo].filter((x) => x !== com) : [...i[alvo], com] } : i));

/** Põe (ou tira, com null) a foto da ficha. A foto também fica ligada à ficha; ao tirar, a ligação continua. */
export function porFoto(d: Dados, fichaId: string, imagemId: string | null, agora: number): Dados {
  return {
    ...d,
    fichas: d.fichas.map((f) => (f.id === fichaId ? { ...f, foto: imagemId, editadoEm: agora } : f)),
    imagens: d.imagens.map((i) => (i.id === imagemId && !i.fichas.includes(fichaId) ? { ...i, fichas: [...i.fichas, fichaId] } : i)),
  };
}
export const porReferencia = (d: Dados, livroId: string, imagemId: string | null): Dados => ({ ...d, livros: d.livros.map((l) => (l.id === livroId ? { ...l, referencia: imagemId } : l)) });

/* ---------- lixeira ---------- */

export const imagemParaLixeira = (imagens: Imagem[], id: string, agora: number) => imagens.map((i) => (i.id === id ? { ...i, excluidoEm: agora } : i));
export const imagemRestaurar = (imagens: Imagem[], id: string) => imagens.map((i) => (i.id === id ? { ...i, excluidoEm: null } : i));
export const imagensNaLixeira = (imagens: Imagem[]) => imagens.filter((i) => i.excluidoEm !== null).sort((a, b) => b.excluidoEm! - a.excluidoEm!);
export const limparImagensLixeira = (imagens: Imagem[], agora: number) => imagens.filter((i) => i.excluidoEm === null || agora - i.excluidoEm < DIAS_LIXEIRA * 86_400_000);

/* ---------- arquivos e espaço ---------- */

export const arquivosUsados = (imagens: Imagem[]) => new Set(imagens.map((i) => i.arquivo));
/** Arquivos que deixaram de ser usados entre um estado e outro (podem ser apagados). */
export function arquivosSoltos(antes: Imagem[], depois: Imagem[]): string[] {
  if (antes === depois) return [];
  const usados = arquivosUsados(depois);
  return [...arquivosUsados(antes)].filter((a) => !usados.has(a));
}
/** Espaço ocupado. O mesmo arquivo em dois livros conta uma vez. */
export const espacoDasImagens = (imagens: Imagem[]) => [...new Map(imagens.map((i) => [i.arquivo, i.bytes])).values()].reduce((s, b) => s + b, 0);
export const tamanhoEmTexto = (bytes: number) => (bytes < 1_048_576 ? `${Math.max(bytes ? 1 : 0, Math.round(bytes / 1024)).toLocaleString('pt-BR')} KB` : `${(bytes / 1_048_576).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`);

/* ---------- coerência ---------- */

type Lista = { id: string; livroId: string };
const doLivro = (xs: Lista[]) => { const m = new Map(xs.map((x) => [x.id, x.livroId])); return (id: string, livroId: string) => m.get(id) === livroId; };

/** Tira o que aponta para o que saiu de vez: imagem de livro apagado, ligação, foto, referência ou imagem no texto sem dono. Devolve o mesmo objeto se não há nada a tirar. */
export function arrumarImagens(d: Dados): Dados {
  return arrumarTextos(arrumarLigacoes(d));
}
function arrumarTextos(d: Dados): Dados {
  const existe = doLivro(d.imagens), livroDoCap = new Map(d.capitulos.map((c) => [c.id, c.livroId]));
  const limpa = <T extends { conteudo: Doc | null }>(xs: T[], livroDe: (x: T) => string): T[] => {
    const solto = (x: T) => { const ids = imagensDoDoc(x.conteudo); return ids.size > 0 && [...ids].some((id) => !existe(id, livroDe(x))); };
    return xs.some(solto) ? xs.map((x) => (solto(x) ? { ...x, conteudo: conferirImagens(x.conteudo, (id) => existe(id, livroDe(x))) } : x)) : xs;
  };
  const capitulos = limpa(d.capitulos, (c) => c.livroId), rascunhos = limpa(d.rascunhos, (r) => r.livroId), versoes = limpa(d.versoes, (v) => livroDoCap.get(v.capId) ?? '');
  return capitulos === d.capitulos && rascunhos === d.rascunhos && versoes === d.versoes ? d : { ...d, capitulos, rascunhos, versoes };
}
function arrumarLigacoes(d: Dados): Dados {
  if (!d.imagens.length && !d.fichas.some((f) => f.foto) && !d.livros.some((l) => l.referencia)) return d;
  const livros = new Set(d.livros.map((l) => l.id)), da = { fichas: doLivro(d.fichas), capitulos: doLivro(d.capitulos), cenas: doLivro(d.cenas) };
  let mudou = false;
  const troca = <T>(novo: T): T => { mudou = true; return novo; };
  let imagens = d.imagens.map((i) => {
    const solta = (['fichas', 'capitulos', 'cenas'] as const).filter((a) => !i[a].every((id) => da[a](id, i.livroId)));
    return solta.length ? troca({ ...i, ...Object.fromEntries(solta.map((a) => [a, i[a].filter((id) => da[a](id, i.livroId))])) }) : i;
  });
  if (!imagens.every((i) => livros.has(i.livroId))) imagens = troca(imagens.filter((i) => livros.has(i.livroId)));
  const existe = doLivro(imagens);
  const fichas = d.fichas.map((f) => (f.foto && !existe(f.foto, f.livroId) ? troca({ ...f, foto: null }) : f));
  const ls = d.livros.map((l) => (l.referencia && !existe(l.referencia, l.id) ? troca({ ...l, referencia: null }) : l));
  return mudou ? { ...d, livros: ls, fichas, imagens } : d;
}

/** Copia as imagens para outro livro, com ids novos (`ids`: antigo → novo) e as ligações refeitas. O arquivo é o mesmo. As da lixeira não vão. */
export function copiarImagens(imagens: Imagem[], paraLivro: string, de: Record<Alvo, ReadonlyMap<string, string>>, novoId: () => string, agora?: number): { imagens: Imagem[]; ids: Map<string, string> } {
  const vivas = imagens.filter((i) => i.excluidoEm === null);
  const ids = new Map(vivas.map((i) => [i.id, novoId()]));
  const troca = (i: Imagem, a: Alvo) => i[a].flatMap((x) => de[a].get(x) ?? []);
  return { ids, imagens: vivas.map((i) => ({ ...i, ...(agora ? { editadoEm: agora } : {}), id: ids.get(i.id)!, livroId: paraLivro, tags: [...i.tags], fichas: troca(i, 'fichas'), capitulos: troca(i, 'capitulos'), cenas: troca(i, 'cenas') })) };
}
