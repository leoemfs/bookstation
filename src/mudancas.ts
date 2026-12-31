/**
 * Preparo para sincronizar (F10, parte 1): a data de cada mudança e o registro do que foi excluído de vez. Sem tela, sem banco.
 * Toda mudança do app passa por `carimbar()` (em App.tsx), que compara o antes e o depois: quem muda os dados não precisa se lembrar de nada.
 */
import { capsNaLixeira, limparCapsLixeira } from './capitulos.ts';
import { TABELAS, type ComDatas, type Dados, type Datas, type Excluido, type Tabela } from './data.ts';
import { fichasNaLixeira, limparFichasLixeira } from './fichas.ts';
import { imagensNaLixeira, limparImagensLixeira } from './imagens.ts';
import { limparLixeira, naLixeira } from './livros.ts';

type Registro = ComDatas & { id: string; livroId?: string | null; excluidoEm?: number | null };
const tabela = (d: Dados, t: Tabela) => d[t] as Registro[];

/** De quem cada registro faz parte. Se o dono também saiu, basta o registro do dono. */
const DONOS: Record<Tabela, [campo: string, tabela: Tabela][]> = {
  livros: [],
  capitulos: [['livroId', 'livros']],
  cenas: [['capituloId', 'capitulos']],
  ideias: [['livroId', 'livros']],
  rascunhos: [['livroId', 'livros']],
  fichas: [['livroId', 'livros']],
  relacoes: [['deId', 'fichas'], ['paraId', 'fichas']],
  ligacoes: [['aId', 'fichas'], ['bId', 'fichas']],
  imagens: [['livroId', 'livros']],
};

/** Não têm data: ou nunca mudam, ou saem do texto (as contas e o trecho acompanham `conteudo`). */
const SEM_DATA = new Set(['id', 'criadoEm', 'editadoEm', 'mudou', 'palavras', 'caracteres', 'trecho']);
/** Têm uma data por item de dentro ("guia.premissa"): mudar dois campos do guia, um em cada aparelho, não é conflito. */
const POR_ITEM = new Set(['lendo', 'guia', 'campos', 'estrutura']);

function partes(x: Registro): Map<string, unknown> {
  return new Map(Object.entries(x).flatMap(([k, v]): [string, unknown][] => (SEM_DATA.has(k) ? [] : POR_ITEM.has(k) ? Object.entries((v ?? {}) as object).map(([i, y]) => [`${k}.${i}`, y]) : [[k, v]])));
}

function igual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].every((k) => igual(x[k], y[k]));
}

/** Quando esta parte do registro mudou ("conteudo", "ordem", "lendo.onde"…); 0 = não se sabe. */
export const dataDe = (x: ComDatas, parte: string): number => x.mudou?.[parte] ?? x.mudou?.tudo ?? 0;
/** A última mudança do registro, em qualquer parte. */
export const ultimaMudanca = (x: ComDatas): number => Math.max(0, ...Object.values(x.mudou ?? {}));

/** Uma mudança é sempre mais nova do que o que ela mudou, mesmo se o relógio do aparelho voltou ou se o do outro está adiantado. */
const depoisDe = (agora: number, data: number) => Math.max(agora, data + 1);

function datas(antes: Registro, depois: Registro, agora: number): Datas {
  const a = partes(antes), b = partes(depois), em = depoisDe(agora, ultimaMudanca(antes));
  const mudaram = [...new Set([...a.keys(), ...b.keys()])].filter((k) => !igual(a.get(k), b.get(k)));
  return { tudo: 0, ...antes.mudou, ...Object.fromEntries(mudaram.map((k) => [k, em])) };
}

/** O que estava em `antes` e não está em `depois`. O que saiu junto com o dono não entra. */
function saidas(antes: Dados, depois: Dados, em: (x: Registro) => number): Excluido[] {
  const ficou = new Map<Tabela, Set<string>>();
  const existe = (t: Tabela, id: string) => {
    if (!ficou.has(t)) ficou.set(t, new Set(tabela(depois, t).map((x) => x.id)));
    return ficou.get(t)!.has(id);
  };
  return TABELAS.flatMap((t) => (antes[t] === depois[t] ? [] : tabela(antes, t).filter((x) => !existe(t, x.id) && DONOS[t].every(([campo, dono]) => {
    const id = (x as unknown as Record<string, unknown>)[campo];
    return typeof id !== 'string' || existe(dono, id);
  })).map((x) => ({ tabela: t, id: x.id, livroId: x.livroId ?? null, em: em(x) }))));
}

/**
 * Põe as datas no que mudou de `antes` para `depois` e anota o que saiu de vez.
 * Chamar com a mudança que a pessoa fez, antes de o app tirar o que ficou solto (texto, listas e itens do que saiu): isso cada aparelho refaz sozinho.
 */
export function carimbar(antes: Dados, depois: Dados, agora: number): Dados {
  if (antes === depois) return depois;
  const excluidos = new Map(antes.excluidos.map((e) => [e.id, e]));
  // backup restaurado: o que já se sabia que saiu continua sabido
  if (depois.excluidos !== antes.excluidos) for (const e of depois.excluidos) if (e.em > (excluidos.get(e.id)?.em ?? 0)) excluidos.set(e.id, e);
  const novas: Partial<Record<Tabela, Registro[]>> = {};
  for (const t of TABELAS) {
    if (antes[t] === depois[t]) continue;
    const tinha = new Map(tabela(antes, t).map((x) => [x.id, x]));
    novas[t] = tabela(depois, t).map((x) => {
      const velho = tinha.get(x.id);
      if (velho === x) return x;
      if (velho) return { ...x, mudou: datas(velho, x, agora) };
      // novo, ou de volta por um backup: aí é mais novo que a exclusão
      const saiu = excluidos.get(x.id);
      excluidos.delete(x.id);
      return { ...x, mudou: { tudo: depoisDe(agora, saiu?.em ?? 0) } };
    });
  }
  for (const e of saidas(antes, depois, (x) => depoisDe(agora, ultimaMudanca(x)))) excluidos.set(e.id, e);
  return { ...depois, ...(novas as Partial<Dados>), excluidos: [...excluidos.values()] };
}

/**
 * Tira da Lixeira o que passou de 30 dias (ao abrir o app). A data da exclusão é a da última mudança que este aparelho conhece, e não a de hoje:
 * se a pessoa recuperou o item no outro aparelho nesse meio tempo, a recuperação é mais nova e vale.
 */
export function limparVencidos(d: Dados, agora: number): Dados {
  const n = { ...d, livros: limparLixeira(d.livros, agora), capitulos: limparCapsLixeira(d.capitulos, agora), fichas: limparFichasLixeira(d.fichas, agora), imagens: limparImagensLixeira(d.imagens, agora) };
  return { ...n, excluidos: [...d.excluidos, ...saidas(d, n, (x) => Math.max(x.excluidoEm ?? 0, ultimaMudanca(x)))] };
}

/** Tudo o que está na Lixeira: livros, capítulos, fichas e imagens. */
export const quantosNaLixeira = (d: Pick<Dados, 'livros' | 'capitulos' | 'fichas' | 'imagens'>) =>
  naLixeira(d.livros).length + capsNaLixeira(d.capitulos).length + fichasNaLixeira(d.fichas).length + imagensNaLixeira(d.imagens).length;
