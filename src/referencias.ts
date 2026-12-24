/** Onde cada ficha aparece ("Aparece em", "Quem e onde", "Participam"), resumo da ficha e o menu do "/". Sem tela, sem banco. */
import type { Capitulo, Cena, Dados, Ficha, TipoFicha } from './data.ts';
import { doLivro, todosDoLivro } from './capitulos.ts';
import { doCapitulo } from './cenas.ts';
import { fichasDoLivro, porTipoENome, SECOES, TIPOS } from './fichas.ts';
import { semAcento } from './livros.ts';
import { refsDoDoc, type MapaFichas } from './refsDoc.ts';

const vivas = (fichas: MapaFichas, ids: Iterable<string>) => [...new Set(ids)].flatMap((id) => { const f = fichas.get(id); return f && f.excluidoEm === null ? [f] : []; }).sort(porTipoENome);

/** "Quem e onde" do capítulo: as fichas citadas no texto e as ligadas à mão (sem repetir). */
export function fichasDoCapitulo(c: Capitulo, fichas: MapaFichas): { doTexto: Ficha[]; ligadas: Ficha[] } {
  const refs = refsDoDoc(c.conteudo);
  return { doTexto: vivas(fichas, refs.keys()), ligadas: vivas(fichas, c.fichas.filter((id) => !refs.has(id))) };
}
export const fichasDaCena = (s: Cena, fichas: MapaFichas) => vivas(fichas, s.fichas);
export const alternarFicha = (lista: string[], id: string) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);

export interface Lugar {
  tipo: 'capitulo' | 'cena' | 'rascunho';
  id: string;
  /** Capítulo da cena (ou o próprio). */
  cap: string;
  /** Número do capítulo; 0 se estiver arquivado. */
  numero: number;
  titulo: string;
  /** Vezes citada no texto (0 = só ligada à mão). */
  vezes: number;
}
type Textos = Pick<Dados, 'capitulos' | 'cenas' | 'rascunhos'>;

/** Onde as fichas do livro aparecem: capítulos na ordem, cenas e rascunhos. Lixeira não conta. */
function lugares(d: Textos, livroId: string, achou: (fichaId: string, l: Lugar) => void) {
  const numeros = new Map(doLivro(d.capitulos, livroId).map((c, i) => [c.id, i + 1]));
  const caps = todosDoLivro(d.capitulos, livroId);
  for (const c of caps) {
    const refs = refsDoDoc(c.conteudo);
    for (const id of new Set([...refs.keys(), ...c.fichas])) achou(id, { tipo: 'capitulo', id: c.id, cap: c.id, numero: numeros.get(c.id) ?? 0, titulo: c.titulo.trim(), vezes: refs.get(id) ?? 0 });
  }
  for (const c of caps) for (const s of doCapitulo(d.cenas, c.id)) for (const id of new Set(s.fichas)) achou(id, { tipo: 'cena', id: s.id, cap: c.id, numero: numeros.get(c.id) ?? 0, titulo: s.titulo.trim(), vezes: 0 });
  for (const r of d.rascunhos.filter((x) => x.livroId === livroId).sort((a, b) => b.editadoEm - a.editadoEm)) for (const [id, vezes] of refsDoDoc(r.conteudo)) achou(id, { tipo: 'rascunho', id: r.id, cap: '', numero: 0, titulo: r.titulo.trim(), vezes });
}

export function apareceEm(d: Textos, f: Pick<Ficha, 'id' | 'livroId'>): Lugar[] {
  const out: Lugar[] = [];
  lugares(d, f.livroId, (id, l) => { if (id === f.id) out.push(l); });
  return out;
}
/** Em quantos lugares cada ficha do livro aparece (para a lista). */
export function contarLugares(d: Textos, livroId: string): Map<string, number> {
  const out = new Map<string, number>();
  lugares(d, livroId, (id) => out.set(id, (out.get(id) ?? 0) + 1));
  return out;
}

export function nomeLugar(l: Lugar): string {
  if (l.tipo === 'capitulo') return l.numero ? `Cap. ${l.numero}${l.titulo && ` · ${l.titulo}`}` : `${l.titulo || 'Sem título'} (arquivado)`;
  if (l.tipo === 'cena') return `${l.titulo || 'Cena sem título'}${l.numero ? ` (cap. ${l.numero})` : ''}`;
  return l.titulo || 'Sem título';
}

/** Em uma linha, para o resumo no editor: "Cap. 1, 3 · cena “O leilão” · 2 rascunhos". */
export function lugaresEmLinha(ls: Lugar[]): string {
  const caps = ls.filter((l) => l.tipo === 'capitulo');
  const nums = caps.filter((l) => l.numero).map((l) => l.numero);
  const partes = nums.length ? [`Cap. ${nums.join(', ')}`] : [];
  if (caps.length > nums.length) partes.push(caps.length - nums.length === 1 ? '1 capítulo arquivado' : `${caps.length - nums.length} capítulos arquivados`);
  for (const [tipo, um, varios] of [['cena', 'cena', 'cenas'], ['rascunho', 'rascunho', 'rascunhos']] as const) {
    const xs = ls.filter((l) => l.tipo === tipo);
    if (xs.length) partes.push(xs.length === 1 ? `${um} “${xs[0].titulo || 'Sem título'}”` : `${xs.length} ${varios}`);
  }
  return partes.join(' · ');
}

/** O que ajuda a lembrar enquanto se escreve; o que não couber fica na ficha. */
const RESUMO: Record<TipoFicha, string[]> = {
  personagem: ['idade', 'olhos', 'desejos', 'medos', 'aparencia', 'cabelo', 'marcas', 'temperamento', 'objetivo', 'segredos', 'fala', 'bordoes', 'apelidos'],
  local: ['ve', 'sons', 'cheiros', 'temperatura', 'sensacao', 'historia', 'importancia'],
  clima: ['tipo', 'quando', 'temperatura', 'emocao', 'ritmo', 'palavras'],
  objeto: ['comQuem', 'aparencia', 'marcas', 'importancia', 'esconde'],
  evento: ['quando', 'acontece', 'depois', 'verdade'],
};
export function resumoFicha(f: Ficha, max = 5): [nome: string, valor: string][] {
  const nomes = new Map(SECOES[f.tipo].flatMap((s) => s.campos.map(([k, n]) => [k, n] as const)));
  return RESUMO[f.tipo].flatMap((k): [string, string][] => (f.campos[k]?.trim() ? [[nomes.get(k)!, f.campos[k].trim()]] : [])).slice(0, max);
}

/* ---------- menu do "/" ---------- */
export interface OpcoesBarra { tipo: TipoFicha; itens: Ficha[]; /** Nome sugerido para a ficha nova. */ criar: string }

const MAX_ITENS = 40;
/**
 * O que o menu mostra para o que foi digitado depois da "/".
 * "/per", "/local"… escolhe o tipo; "/local farol" escolhe e procura; "/farol" procura em todos, começando pelo tipo atual.
 */
export function opcoesBarra(fichas: Ficha[], livroId: string, q: string, escolhido: TipoFicha | null = null): OpcoesBarra {
  const todas = fichasDoLivro(fichas, livroId);
  const [primeira, ...resto] = q.split(' ');
  const pedido = TIPOS.find((t) => t.v === semAcento(primeira));
  // "/local farol": o tipo por inteiro e um espaço
  const porNome = pedido && q.includes(' ') ? resto.join(' ') : q;
  const t = semAcento(porNome.trim());
  const acha = (tipo: TipoFicha) => {
    const doTipo = todas.filter((f) => f.tipo === tipo);
    if (!t) return doTipo;
    const nome = (f: Ficha) => semAcento(f.nome);
    const nota = (f: Ficha) => (nome(f).startsWith(t) ? 0 : nome(f).split(/[^\p{L}\p{N}]+/u).some((p) => p.startsWith(t)) ? 1 : nome(f).includes(t) ? 2 : semAcento(f.campos.apelidos ?? '').includes(t) ? 3 : 9);
    return doTipo.map((f) => [nota(f), f] as const).filter(([n]) => n < 9).sort((a, b) => a[0] - b[0]).map(([, f]) => f);
  };
  // "/per" (3 letras ou mais do nome do tipo) mostra o tipo inteiro, com quem combina com a busca na frente
  const parcial = t.length >= 3 && !q.includes(' ') ? TIPOS.find((x) => x.v.startsWith(t)) : undefined;
  if (parcial && (!escolhido || escolhido === parcial.v)) {
    const antes = acha(parcial.v);
    return { tipo: parcial.v, itens: [...antes, ...todas.filter((f) => f.tipo === parcial.v && !antes.includes(f))].slice(0, MAX_ITENS), criar: '' };
  }
  const tipo = pedido && q.includes(' ') ? pedido.v : escolhido ?? TIPOS.find((x) => acha(x.v).length)?.v ?? 'personagem';
  return { tipo, itens: acha(tipo).slice(0, MAX_ITENS), criar: porNome.trim() };
}
