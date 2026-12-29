/** Backup em arquivo: exportar tudo (ou um livro) e importar de volta. Os arquivos das imagens vão no fim, em texto (`comArquivos`). */
import { normalize, normalizeLivro, type Capitulo, type Cena, type Dados, type Ficha, type Ideia, type Imagem, type Ligacao, type Livro, type Rascunho, type Relacao } from './data.ts';
import { copiarImagens } from './imagens.ts';
import { trocarImagens } from './imagensDoc.ts';
import { trocarCaps } from './leitura.ts';
import { mapaFichas, trocarIds, trocarLista } from './refsDoc.ts';
import { copiarUniverso } from './relacoes.ts';

export const APP = 'bookstation';

export function exportar(dados: Dados, agora: number): string {
  return JSON.stringify({ app: APP, tipo: 'tudo', exportadoEm: new Date(agora).toISOString(), dados }, null, 1);
}

/** Arquivo de uma imagem em texto (data URL): inteira e miniatura. */
export interface ArquivoTexto { cheia: string; mini: string }

/** Junta os arquivos das imagens ao texto do backup. Em pedaços, para não montar um texto gigante na memória. */
export function comArquivos(json: string, arquivos: [string, ArquivoTexto][]): string[] {
  if (!arquivos.length) return [json];
  return [json.slice(0, json.lastIndexOf('}')).trimEnd(), ',\n "arquivos": {', ...arquivos.map(([id, a], i) => `${i ? ',' : ''}\n  ${JSON.stringify(id)}: ${JSON.stringify(a)}`), '\n }\n}'];
}

function lerArquivos(v: unknown, imagens: Imagem[]): Record<string, ArquivoTexto> {
  const r = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  const ok = (x: unknown): x is string => typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x);
  return Object.fromEntries([...new Set(imagens.map((i) => i.arquivo))].flatMap((id) => {
    const a = (Object.hasOwn(r, id) ? r[id] : null) as Partial<ArquivoTexto> | null;
    return a && ok(a.cheia) && ok(a.mini) ? [[id, { cheia: a.cheia, mini: a.mini }]] : [];
  }));
}

export function exportarLivro(livro: Livro, d: Pick<Dados, 'capitulos' | 'cenas' | 'ideias' | 'rascunhos' | 'fichas' | 'relacoes' | 'ligacoes' | 'imagens'>, agora: number): string {
  const doLivro = <T extends { livroId: string | null }>(xs: T[]) => xs.filter((x) => x.livroId === livro.id);
  const fichas = doLivro(d.fichas).filter((f) => f.excluidoEm === null);
  const vai = new Set(fichas.map((f) => f.id));
  // referência a ficha que não vai (na lixeira) sai como texto, com o nome dela
  const mesmos = new Map(fichas.map((f) => [f.id, f.id])), todas = mapaFichas(d.fichas);
  const relacoes = d.relacoes.filter((r) => vai.has(r.deId) && vai.has(r.paraId));
  const ligacoes = d.ligacoes.filter((l) => vai.has(l.aId) && vai.has(l.bId));
  // imagem na lixeira não vai: ela sai também do texto do arquivo
  const imagens = doLivro(d.imagens).filter((i) => i.excluidoEm === null), figuras = new Map(imagens.map((i) => [i.id, i.id]));
  return JSON.stringify({ app: APP, tipo: 'livro', exportadoEm: new Date(agora).toISOString(), livro, capitulos: doLivro(d.capitulos).filter((c) => c.excluidoEm === null).map((c) => ({ ...c, conteudo: trocarImagens(trocarIds(c.conteudo, mesmos, todas), figuras), fichas: trocarLista(c.fichas, mesmos) })), cenas: doLivro(d.cenas).map((s) => ({ ...s, fichas: trocarLista(s.fichas, mesmos) })), ideias: doLivro(d.ideias), rascunhos: doLivro(d.rascunhos).map((r) => ({ ...r, conteudo: trocarImagens(trocarIds(r.conteudo, mesmos, todas), figuras) })), fichas, relacoes, ligacoes, imagens }, null, 1);
}

export interface PacoteLivro { livro: Livro; capitulos: Capitulo[]; cenas: Cena[]; ideias: Ideia[]; rascunhos: Rascunho[]; fichas: Ficha[]; relacoes: Relacao[]; ligacoes: Ligacao[]; imagens: Imagem[] }
export type Importado = ({ tipo: 'tudo'; dados: Dados } | ({ tipo: 'livro' } & PacoteLivro)) & { arquivos: Record<string, ArquivoTexto> };

/** Lê um arquivo de backup. Erros vêm com mensagem para mostrar à pessoa. */
export function importar(texto: string, agora: number): Importado {
  let j: unknown;
  try {
    j = JSON.parse(texto);
  } catch {
    throw new Error('Este arquivo não é um backup do BookStation.');
  }
  const r = j as Record<string, unknown> | null;
  if (!r || r.app !== APP) throw new Error('Este arquivo não é um backup do BookStation.');
  if (r.tipo === 'livro') {
    const livro = normalizeLivro(r.livro, agora);
    if (!livro) throw new Error('O livro deste arquivo está incompleto.');
    // usa o normalize geral para validar capítulos, ideias e rascunhos do pacote
    const d = normalize({ livros: [livro], capitulos: r.capitulos, cenas: r.cenas, ideias: r.ideias, rascunhos: r.rascunhos, fichas: r.fichas, relacoes: r.relacoes, ligacoes: r.ligacoes, imagens: r.imagens }, agora);
    return { tipo: 'livro', livro: d.livros[0], capitulos: d.capitulos, cenas: d.cenas, ideias: d.ideias, rascunhos: d.rascunhos, fichas: d.fichas, relacoes: d.relacoes, ligacoes: d.ligacoes, imagens: d.imagens, arquivos: lerArquivos(r.arquivos, d.imagens) };
  }
  const dados = normalize(r.dados, agora);
  return { tipo: 'tudo', dados, arquivos: lerArquivos(r.arquivos, dados.imagens) };
}

/** Junta um livro importado (com capítulos, ideias, rascunhos, fichas e relações) sem apagar nada: entra sempre com ids novos. */
export function juntarLivro(dados: Dados, p: PacoteLivro, novoId: () => string): Dados {
  const id = novoId();
  const capIds = new Map(p.capitulos.map((c) => [c.id, novoId()]));
  const mapaCap = new Map([...capIds].map(([a, b]) => [a, b]));
  const cenas = p.cenas.filter((c) => capIds.has(c.capituloId)), cenaIds = new Map(cenas.map((c) => [c.id, novoId()]));
  const novo = copiarUniverso(p, id, novoId), antigas = mapaFichas(p.fichas);
  const figuras = copiarImagens(p.imagens, id, { fichas: novo.ids, capitulos: capIds, cenas: cenaIds }, novoId);
  const estrutura = Object.fromEntries(Object.entries(p.livro.estrutura).map(([k, v]) => [k, v.map((c) => mapaCap.get(c)).filter((c): c is string => !!c)]));
  return {
    ...dados,
    livros: [{ ...p.livro, id, estrutura, lendo: trocarCaps(p.livro.lendo, capIds), referencia: figuras.ids.get(p.livro.referencia ?? '') ?? null, excluidoEm: null }, ...dados.livros],
    cenas: [...dados.cenas, ...cenas.map((c) => ({ ...c, id: cenaIds.get(c.id)!, livroId: id, capituloId: capIds.get(c.capituloId)!, fichas: trocarLista(c.fichas, novo.ids) }))],
    capitulos: [...dados.capitulos, ...p.capitulos.map((c) => ({ ...c, id: capIds.get(c.id)!, livroId: id, conteudo: trocarImagens(trocarIds(c.conteudo, novo.ids, antigas), figuras.ids), fichas: trocarLista(c.fichas, novo.ids) }))],
    ideias: [...dados.ideias, ...p.ideias.map((i) => ({ ...i, id: novoId(), livroId: id }))],
    rascunhos: [...dados.rascunhos, ...p.rascunhos.map((r) => ({ ...r, id: novoId(), livroId: id, conteudo: trocarImagens(trocarIds(r.conteudo, novo.ids, antigas), figuras.ids), capituloId: r.capituloId ? capIds.get(r.capituloId) ?? null : null }))],
    fichas: [...dados.fichas, ...comFotos(novo.fichas, figuras.ids)],
    relacoes: [...dados.relacoes, ...novo.relacoes],
    ligacoes: [...dados.ligacoes, ...novo.ligacoes],
    imagens: [...dados.imagens, ...figuras.imagens],
  };
}
const comFotos = (fichas: Ficha[], ids: ReadonlyMap<string, string>) => fichas.map((f) => (f.foto ? { ...f, foto: ids.get(f.foto) ?? null } : f));

export function nomeArquivo(base: string, agora: number): string {
  const d = new Date(agora);
  const p = (n: number) => String(n).padStart(2, '0');
  const limpo = base.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'livro';
  return `bookstation-${limpo}-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

/** Copia o conteúdo de um livro para outro (duplicar livro): capítulos, cenas, fichas, relações, ligações, imagens e a estrutura. */
export function copiarConteudo(dados: Dados, de: string, para: string, novoId: () => string, agora: number): Pick<Dados, 'capitulos' | 'cenas' | 'fichas' | 'relacoes' | 'ligacoes' | 'imagens'> & { estrutura: Record<string, string[]>; referencia: string | null } {
  const caps = dados.capitulos.filter((c) => c.livroId === de && c.excluidoEm === null);
  const ids = new Map(caps.map((c) => [c.id, novoId()]));
  const livro = dados.livros.find((l) => l.id === de);
  const novo = copiarUniverso({ ...dados, fichas: dados.fichas.filter((f) => f.livroId === de && f.excluidoEm === null) }, para, novoId, agora), antigas = mapaFichas(dados.fichas);
  const cenas = dados.cenas.filter((c) => ids.has(c.capituloId)), cenaIds = new Map(cenas.map((c) => [c.id, novoId()]));
  const figuras = copiarImagens(dados.imagens.filter((i) => i.livroId === de), para, { fichas: novo.ids, capitulos: ids, cenas: cenaIds }, novoId, agora);
  return {
    capitulos: [...dados.capitulos, ...caps.map((c) => ({ ...c, id: ids.get(c.id)!, livroId: para, conteudo: trocarImagens(trocarIds(c.conteudo, novo.ids, antigas), figuras.ids), fichas: trocarLista(c.fichas, novo.ids), criadoEm: agora, editadoEm: agora }))],
    cenas: [...dados.cenas, ...cenas.map((c) => ({ ...c, id: cenaIds.get(c.id)!, livroId: para, capituloId: ids.get(c.capituloId)!, fichas: trocarLista(c.fichas, novo.ids), criadoEm: agora, editadoEm: agora }))],
    fichas: [...dados.fichas, ...comFotos(novo.fichas, figuras.ids)],
    relacoes: [...dados.relacoes, ...novo.relacoes],
    ligacoes: [...dados.ligacoes, ...novo.ligacoes],
    imagens: [...dados.imagens, ...figuras.imagens],
    referencia: figuras.ids.get(livro?.referencia ?? '') ?? null,
    estrutura: Object.fromEntries(Object.entries(livro?.estrutura ?? {}).map(([k, v]) => [k, v.map((c) => ids.get(c)).filter((c): c is string => !!c)])),
  };
}
