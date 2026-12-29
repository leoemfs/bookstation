/**
 * Regras da Comunidade de exemplo (F12x, prévias P1 e P7), sem tela: idade, o que cada um pode ver, publicar (sempre uma cópia),
 * curtir, salvar, seguir e bloquear. Não há servidor nem conta: tudo fica em `Dados.comunidade`, neste aparelho.
 */
import { contar, doLivro } from './capitulos.ts';
import { CAPAS, CLASSES, COMUNIDADE_PADRAO, type Capitulo, type CapPublicado, type Classe, type Comunidade, type Dados, type Doc, type FontePrevia, type LendoPublicado, type Livro, type Parada, type Publicacao } from './data.ts';
import { textoDoc } from './ideias.ts';
import { conferirImagens, imagensDoDoc } from './imagensDoc.ts';
import { legivel } from './leitura.ts';
import { semAcento } from './livros.ts';
import { mapaFichas, trocarIds, type MapaFichas } from './refsDoc.ts';

const DIA = 86_400_000;

/** Livros, autores e prévias de exemplo têm este começo no id; os da pessoa, nunca. */
export const ehExemplo = (id: string) => id.startsWith('ex-');
/** O autor que é a própria pessoa. */
export const EU = 'eu';

export interface AutorEx { id: string; nome: string; bio: string; cores: string; seguidores: number; seguindo: number }
export interface LivroEx { id: string; autorId: string; titulo: string; generos: string[]; cores: string; sinopse: string; classe: Classe; avisos: string[]; concluido: boolean; leituras: number; curtidas: number; caps: (Omit<CapPublicado, 'publicadoEm'> & { dias: number })[] }
export interface PreviaEx { id: string; livroId: string; cap: string; texto: string; fonte: FontePrevia; dias: number; curtidas: number }
export interface Exemplos { autores: AutorEx[]; livros: LivroEx[]; previas: PreviaEx[] }

/* ---------- idade ---------- */

/** "AAAA-MM-DD" de uma data que existe, não está no futuro e tem menos de 120 anos. Senão, vazio. */
export function dataDeNascimento(dia: number, mes: number, ano: number, agora: number): string {
  const d = new Date(ano, mes - 1, dia);
  if (![dia, mes, ano].every(Number.isInteger) || ano < 1000 || d.getFullYear() !== ano || d.getMonth() !== mes - 1 || d.getDate() !== dia) return '';
  const iso = `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  return d.getTime() > agora || idade(iso, agora) >= 120 ? '' : iso;
}
/** Anos completos. Sem data que se entenda, -1. */
export function idade(nascimento: string, agora: number): number {
  const [a, m, d] = nascimento.split('-').map(Number), h = new Date(agora);
  if (!a || !m || !d) return -1;
  return h.getFullYear() - a - (h.getMonth() + 1 < m || (h.getMonth() + 1 === m && h.getDate() < d) ? 1 : 0);
}
/** Menos de 12: sem Comunidade. De 12 a 17: modo protegido. */
export type Faixa = 'menor' | 'protegido' | 'adulto';
export const faixaDe = (anos: number): Faixa => (anos < 12 ? 'menor' : anos < 18 ? 'protegido' : 'adulto');
export const entrou = (c: Comunidade, agora: number) => faixaDe(idade(c.nascimento, agora)) !== 'menor';

/** Entrar pela primeira vez. No modo protegido, o perfil já começa discreto. */
export function entrar(c: Comunidade, nascimento: string, agora: number): Comunidade {
  const adulto = faixaDe(idade(nascimento, agora)) === 'adulto';
  return { ...c, nascimento, quemVe: adulto ? 'todos' : 'seguidores', mostrarSeguindo: adulto, adulto: false };
}

/** Classificações que a pessoa pode ver e usar. 18+ só para adultos (e, para ver, só quem ligou). */
export const classesAte = (c: Comunidade, agora: number) => CLASSES.filter((x) => x.idade <= (faixaDe(idade(c.nascimento, agora)) === 'adulto' ? 18 : 14));
function podeVer(c: Comunidade, classe: Classe, agora: number): boolean {
  return classesAte(c, agora).some((x) => x.v === classe) && (classe !== '18' || c.adulto);
}

/* ---------- o que aparece ---------- */

export interface AutorCom { id: string; nome: string; bio: string; cores: string; seguidores: number; seguindo: number; meu: boolean }
export interface LivroCom {
  id: string;
  autor: AutorCom;
  titulo: string;
  generos: string[];
  sinopse: string;
  cores: string;
  capa: number;
  capaImg: string | null;
  classe: Classe;
  avisos: string[];
  ia: boolean;
  concluido: boolean;
  leituras: number;
  curtidas: number;
  caps: CapPublicado[];
  /** Quando saiu o último capítulo. */
  em: number;
  meu: boolean;
}
export interface PostCom { id: string; livro: LivroCom; cap: CapPublicado | null; texto: string; fonte: FontePrevia; em: number; curtidas: number; meu: boolean }
export interface Vitrine { autores: AutorCom[]; livros: LivroCom[]; posts: PostCom[] }

export const nomeMeu = (c: Pick<Comunidade, 'nome'>) => c.nome.trim() || 'Você';
const inicioDoDia = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
/** Do mais novo ao mais antigo; no mesmo dia, o que a pessoa publicou vem antes dos exemplos. */
const porData = <T extends { em: number; meu: boolean }>(xs: T[]) => xs.sort((a, b) => inicioDoDia(b.em) - inicioDoDia(a.em) || +b.meu - +a.meu || b.em - a.em);

/** Publicações da pessoa que estão no ar: o que foi para a Lixeira some, e volta se for recuperado. */
export function publicacoesNoAr(d: Pick<Dados, 'comunidade' | 'livros' | 'capitulos'>): Publicacao[] {
  const livros = new Set(d.livros.filter((l) => l.excluidoEm === null).map((l) => l.id)), caps = new Set(d.capitulos.filter((c) => c.excluidoEm === null).map((c) => c.id));
  return d.comunidade.publicacoes.filter((p) => livros.has(p.id)).map((p) => ({ ...p, caps: p.caps.filter((c) => caps.has(c.id)) })).filter((p) => p.caps.length);
}

/** Tudo o que esta pessoa vê, do mais novo ao mais antigo: os exemplos que a idade e os bloqueios deixam, e o que ela publicou. */
export function vitrine(d: Pick<Dados, 'comunidade' | 'livros' | 'capitulos'>, ex: Exemplos, agora: number): Vitrine {
  const c = d.comunidade, em = (dias: number) => agora - dias * DIA;
  const eu: AutorCom = { id: EU, nome: nomeMeu(c), bio: c.bio, cores: '#8a5a1e,#3d2709', seguidores: 0, seguindo: c.seguindo.length, meu: true };
  const autores = ex.autores.filter((a) => !c.bloqueados.includes(a.id)).map((a): AutorCom => ({ ...a, seguidores: a.seguidores + (c.seguindo.includes(a.id) ? 1 : 0), meu: false }));
  const autor = new Map(autores.map((a) => [a.id, a]));
  const deles = ex.livros.filter((l) => autor.has(l.autorId) && podeVer(c, l.classe, agora)).map((l): LivroCom => {
    const caps = l.caps.map(({ dias, ...x }) => ({ ...x, publicadoEm: em(dias) }));
    return { ...l, autor: autor.get(l.autorId)!, capa: 0, capaImg: null, ia: false, caps, em: Math.max(...caps.map((x) => x.publicadoEm)), meu: false };
  });
  const meus = publicacoesNoAr(d).map((p): LivroCom => ({ ...p, autor: eu, cores: CAPAS[p.capa], leituras: 0, curtidas: 0, em: Math.max(...p.caps.map((x) => x.publicadoEm)), meu: true }));
  const livros = porData([...meus, ...deles]), livro = new Map(livros.map((l) => [l.id, l]));
  const post = (p: { id: string; livroId: string; cap: string | null; texto: string; fonte: FontePrevia }, quando: number, curtidas: number): PostCom[] => {
    const l = livro.get(p.livroId), cap = l?.caps.find((x) => x.id === p.cap) ?? null;
    return l && (cap || !p.cap) ? [{ id: p.id, livro: l, cap, texto: p.texto, fonte: p.fonte, em: quando, curtidas: curtidas + (c.curtidas.includes(p.id) ? 1 : 0), meu: l.meu }] : [];
  };
  return { autores, livros, posts: porData([...c.previas.flatMap((p) => post(p, p.criadoEm, 0)), ...ex.previas.flatMap((p) => post(p, em(p.dias), p.curtidas))]) };
}

/** Busca por título, autor ou gênero, sem diferenciar acento. */
export function buscar(v: Vitrine, q: string): Pick<Vitrine, 'autores' | 'livros'> {
  const t = semAcento(q.trim());
  return { autores: v.autores.filter((a) => semAcento(a.nome).includes(t)), livros: v.livros.filter((l) => semAcento([l.titulo, l.autor.nome, ...l.generos].join('\n')).includes(t)) };
}
export const maisLidos = (v: Vitrine) => v.livros.filter((l) => !l.meu).sort((a, b) => b.leituras - a.leituras);
/** Gêneros que têm prévia no feed. */
export const generosDoFeed = (posts: PostCom[]) => [...new Set(posts.flatMap((p) => p.livro.generos))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

/* ---------- textos curtos ---------- */

/** "hoje", "ontem", "há 5 dias", "há 3 meses". */
export function haQuanto(em: number, agora: number): string {
  const n = Math.max(0, Math.round((inicioDoDia(agora) - inicioDoDia(em)) / DIA));
  if (n < 2) return n ? 'ontem' : 'hoje';
  return n < 60 ? `há ${n} dias` : n < 730 ? `há ${Math.round(n / 30)} meses` : `há ${Math.floor(n / 365)} anos`;
}
/** 1.302 e 12,4 mil. */
export const contagem = (n: number) => (n < 10_000 ? n.toLocaleString('pt-BR') : `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`);
export const plural = (n: number, um: string, varios: string) => `${contagem(n)} ${n === 1 ? um : varios}`;
/** Minutos de leitura, a 200 palavras por minuto. */
export const minutos = (palavras: number) => Math.max(1, Math.round(palavras / 200));

/* ---------- leitura ---------- */

export type SituacaoLeitura = 'lido' | 'lendo' | 'novo' | '';
const NOVO = 7 * DIA;
export function situacaoLeitura(cap: CapPublicado, l: LendoPublicado | undefined, agora: number, meu = false): SituacaoLeitura {
  if (l?.onde?.cap === cap.id && !l.lidos.includes(cap.id)) return 'lendo';
  if (l?.lidos.includes(cap.id)) return 'lido';
  return !meu && agora - cap.publicadoEm < NOVO ? 'novo' : '';
}
/** Por onde continuar: o capítulo onde parou ou, se ele acabou, o seguinte (`doComeco`). `fim`: leu tudo, e recomeça do primeiro. */
export function continuarLeitura(caps: CapPublicado[], l: LendoPublicado | undefined): { estado: 'nunca' | 'meio' | 'fim'; cap: CapPublicado; doComeco: boolean } {
  const o = l?.onde, i = caps.findIndex((c) => c.id === o?.cap);
  if (!o || i < 0) return { estado: 'nunca', cap: caps[0], doComeco: true };
  if (!chegouAoFim(o)) return { estado: 'meio', cap: caps[i], doComeco: false };
  return caps[i + 1] ? { estado: 'meio', cap: caps[i + 1], doComeco: true } : { estado: 'fim', cap: caps[0], doComeco: true };
}
const chegouAoFim = (o: Parada) => o.de !== undefined && (o.ate ?? 0) >= o.de;
/** Guarda a leitura de um livro. O capítulo cuja última página apareceu conta como lido. */
export function comLeitura(c: Comunidade, livroId: string, fn: (l: LendoPublicado) => Pick<LendoPublicado, 'onde' | 'marcas'>, agora: number): Comunidade {
  const antes = c.lendo[livroId] ?? { onde: null, marcas: [], lidos: [], em: 0 }, l = fn(antes), o = l.onde;
  const acabou = !!o && chegouAoFim(o) && !antes.lidos.includes(o.cap);
  return { ...c, lendo: { ...c.lendo, [livroId]: { onde: o, marcas: l.marcas, lidos: acabou ? [...antes.lidos, o.cap] : antes.lidos, em: agora } } };
}

/* ---------- curtir, salvar, seguir, bloquear ---------- */

export type ListaCom = 'curtidas' | 'salvos' | 'seguindo';
export const alternar = (c: Comunidade, k: ListaCom, id: string): Comunidade => ({ ...c, [k]: c[k].includes(id) ? c[k].filter((x) => x !== id) : [...c[k], id] });
/** Bloquear também deixa de seguir. */
export const bloquear = (c: Comunidade, id: string): Comunidade => ({ ...c, bloqueados: [...new Set([...c.bloqueados, id])], seguindo: c.seguindo.filter((x) => x !== id) });
export const desbloquear = (c: Comunidade, id: string): Comunidade => ({ ...c, bloqueados: c.bloqueados.filter((x) => x !== id) });

/* ---------- publicar ---------- */

const NENHUM: ReadonlyMap<string, string> = new Map();
/** O texto como vai para a Comunidade: as fichas nunca vão, fica só o nome escrito. */
export const textoPublico = (doc: Doc | null, fichas: MapaFichas) => trocarIds(doc, NENHUM, fichas);

/** `mudou`: o texto ou o título já não são os da cópia publicada. */
export type SituacaoPub = 'inedito' | 'publicado' | 'mudou' | 'vazio';
export function situacaoPub(cap: Capitulo, p: Publicacao | undefined, fichas: MapaFichas): SituacaoPub {
  const copia = p?.caps.find((c) => c.id === cap.id);
  if (!legivel(cap)) return copia ? 'publicado' : 'vazio';
  if (!copia) return 'inedito';
  return copia.titulo === cap.titulo && JSON.stringify(copia.conteudo) === JSON.stringify(textoPublico(cap.conteudo, fichas)) ? 'publicado' : 'mudou';
}

const dadosDoLivro = (l: Livro) => ({ titulo: l.titulo, generos: l.generos, sinopse: (l.guia.sinopse ?? '').trim() || l.descricao.trim(), capa: l.capa, capaImg: l.capaImg, concluido: l.situacao === 'concluido' });
export type Escolhas = Pick<Publicacao, 'classe' | 'avisos' | 'ia'>;
/** Capa, título, sinopse, classificação ou avisos diferentes do que está publicado. */
export function livroMudou(l: Livro, p: Publicacao, e: Escolhas): boolean {
  const novo = { ...dadosDoLivro(l), classe: e.classe, ia: e.ia };
  return (Object.keys(novo) as (keyof typeof novo)[]).some((k) => JSON.stringify(novo[k]) !== JSON.stringify(p[k])) || [...e.avisos].sort().join() !== [...p.avisos].sort().join();
}

/** Publica (ou atualiza) os capítulos escolhidos: vai uma cópia do texto de agora. Os já publicados ficam como estavam. */
export function publicar(d: Dados, livroId: string, capIds: string[], e: Escolhas, agora: number): Dados {
  const livro = d.livros.find((l) => l.id === livroId);
  if (!livro) return d;
  const fichas = mapaFichas(d.fichas), caps = doLivro(d.capitulos, livroId), antes = d.comunidade.publicacoes.find((p) => p.id === livroId);
  const numeros = new Map(caps.map((c, i) => [c.id, i + 1]));
  const novos = caps.filter((c) => capIds.includes(c.id) && legivel(c)).map((c): CapPublicado => ({
    id: c.id, n: 0, titulo: c.titulo, conteudo: textoPublico(c.conteudo, fichas), palavras: c.palavras, caracteres: c.caracteres, publicadoEm: antes?.caps.find((x) => x.id === c.id)?.publicadoEm ?? agora,
  }));
  const vao = new Set(novos.map((c) => c.id));
  // a ordem dos capítulos pode ter mudado: o número é sempre o de agora
  const todos = [...(antes?.caps ?? []).filter((c) => !vao.has(c.id)), ...novos].map((c) => ({ ...c, n: numeros.get(c.id) ?? c.n })).sort((a, b) => a.n - b.n || a.publicadoEm - b.publicadoEm);
  if (!todos.length) return d;
  const p: Publicacao = { id: livroId, ...dadosDoLivro(livro), ...e, caps: todos };
  return { ...d, comunidade: { ...d.comunidade, publicacoes: [...d.comunidade.publicacoes.filter((x) => x.id !== livroId), p] } };
}

/** Tira um capítulo (ou, sem `cap`, o livro todo) da Comunidade, com as prévias dele. O livro da pessoa não muda. */
export function despublicar(c: Comunidade, livroId: string, cap?: string): Comunidade {
  const publicacoes = c.publicacoes.flatMap((p) => {
    if (p.id !== livroId) return [p];
    const caps = p.caps.filter((x) => cap && x.id !== cap);
    return caps.length ? [{ ...p, caps }] : [];
  });
  const fica = publicacoes.some((p) => p.id === livroId);
  return { ...c, publicacoes, previas: c.previas.filter((p) => p.livroId !== livroId || (fica && p.cap !== cap)) };
}

/** Começo do capítulo, para a prévia: as primeiras frases que cabem em `max` letras. */
export function comeco(doc: Doc | null, max = 140): string {
  const t = textoDoc(doc).replace(/⁂/g, ' ').replace(/\s+/g, ' ').trim();
  let fim = '';
  for (const frase of t.match(/[^.!?…]+(?:[.!?…]+[”"’')]*|$)\s*/g) ?? []) {
    if ((fim + frase).trimEnd().length > max) break;
    fim += frase;
  }
  if (fim.trim() || t.length <= max) return (fim || t).trim();
  const corte = t.slice(0, max);
  return `${corte.slice(0, Math.max(1, corte.lastIndexOf(' ')))}…`;
}

/** Tira o que ficou sem dono: publicação de livro ou capítulo apagado de vez, prévia sem destino, imagem que saiu da galeria. */
export function arrumarComunidade(d: Dados): Dados {
  const c = d.comunidade;
  if (!c.publicacoes.length && !c.previas.length) return d;
  const livros = new Set(d.livros.map((l) => l.id)), livroDoCap = new Map(d.capitulos.map((x) => [x.id, x.livroId])), livroDaImagem = new Map(d.imagens.map((i) => [i.id, i.livroId]));
  let mudou = false;
  const publicacoes = c.publicacoes.flatMap((p) => {
    const existe = (id: string) => livroDaImagem.get(id) === p.id;
    const caps = p.caps.filter((x) => livroDoCap.get(x.id) === p.id).map((x) => {
      if ([...imagensDoDoc(x.conteudo)].every(existe)) return x;
      const conteudo = conferirImagens(x.conteudo, existe);
      return { ...x, conteudo, ...contar(textoDoc(conteudo)) };
    });
    if (livros.has(p.id) && caps.length === p.caps.length && caps.every((x, i) => x === p.caps[i]) && caps.length) return [p];
    mudou = true;
    return livros.has(p.id) && caps.length ? [{ ...p, caps }] : [];
  });
  const previas = c.previas.filter((x) => publicacoes.some((p) => p.id === x.livroId && (!x.cap || p.caps.some((k) => k.id === x.cap))));
  return mudou || previas.length !== c.previas.length ? { ...d, comunidade: { ...c, publicacoes, previas } } : d;
}

/** Sair: apaga a idade, o perfil, as publicações e o que curtiu. Os livros da Biblioteca não mudam. */
export const sair = (d: Dados): Dados => ({ ...d, comunidade: COMUNIDADE_PADRAO });

/* ---------- Meu painel ---------- */

/** Números inventados para mostrar como o painel vai funcionar: quantos chegaram a cada capítulo publicado. */
export function leiturasDeExemplo(n: number): number[] {
  const base = [1240, 880, 690, 470, 200];
  return Array.from({ length: n }, (_, i) => base[i] ?? Math.max(10, Math.round((200 * 0.85 ** (i - 4)) / 10) * 10));
}
