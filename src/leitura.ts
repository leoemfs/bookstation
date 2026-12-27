/** Regras do leitor (F8, prévia P6), sem tela: o que entra na leitura, onde a pessoa parou, marcadores e quanto falta. */
import type { Capitulo, Doc, Lendo, Ponto } from './data.ts';

/** Quanto do texto vai junto com a posição, para achar o lugar de novo se o capítulo mudar. */
const TAMANHO_TRECHO = 40;

/** Só entra na leitura o capítulo que tem texto. */
export const comTexto = (caps: Capitulo[]) => caps.filter((c) => c.caracteres > 0);

export const ponto = (cap: string, texto: string, pos: number): Ponto => ({ cap, pos, trecho: texto.slice(pos, pos + TAMANHO_TRECHO) });

/** Posição atual de um ponto guardado: no mesmo lugar, onde o trecho foi parar, ou o mais perto que der. */
export function localizar(texto: string, p: { pos: number; trecho?: string }): number {
  const pos = Math.max(0, Math.min(p.pos, texto.length - 1));
  if (!p.trecho || texto.startsWith(p.trecho, p.pos)) return pos;
  const antes = texto.lastIndexOf(p.trecho, pos), depois = texto.indexOf(p.trecho, pos);
  if (antes < 0 && depois < 0) return pos;
  if (antes < 0) return depois;
  return depois < 0 || pos - antes <= depois - pos ? antes : depois;
}

/** Página que começa no meio de uma palavra partida: a próxima palavra inteira, se couber na página. */
export function inicioDePalavra(texto: string, ini: number, fim: number): number {
  const letra = /\p{L}/u;
  if (!ini || !letra.test(texto[ini - 1]) || !letra.test(texto[ini] ?? '')) return ini;
  const m = /\s+(?=\S)/.exec(texto.slice(ini, Math.min(fim, texto.length)));
  return m ? ini + m.index + m[0].length : ini;
}

/** Marcadores que estão entre `ini` e `fim` (a página à vista) deste capítulo. */
export const marcasEm = (marcas: Ponto[], cap: string, texto: string, ini: number, fim: number) =>
  marcas.filter((m) => { if (m.cap !== cap) return false; const p = localizar(texto, m); return p >= ini && p < fim; });

/** Quanto do livro já foi lido, em palavras. 100% só na última página. */
export function porcento(caps: Pick<Capitulo, 'palavras'>[], i: number, pagina: number, total: number): number {
  if (i === caps.length - 1 && pagina === total - 1) return 100;
  // capítulo só com pontuação também conta um pouco, para a conta nunca dividir por zero
  const peso = (c: Pick<Capitulo, 'palavras'>) => Math.max(1, c.palavras);
  const antes = caps.slice(0, i).reduce((s, c) => s + peso(c), 0);
  const tudo = caps.reduce((s, c) => s + peso(c), 0);
  return Math.min(99, Math.round(((antes + (peso(caps[i]) * (pagina + 1)) / total) / tudo) * 100));
}

/** Ao copiar o livro com ids novos (importar): a leitura acompanha os capítulos que foram junto. */
export function trocarCaps(l: Lendo, ids: ReadonlyMap<string, string>): Lendo {
  const um = (p: Ponto): Ponto[] => { const cap = ids.get(p.cap); return cap ? [{ ...p, cap }] : []; };
  return { onde: l.onde ? um(l.onde)[0] ?? null : null, marcas: l.marcas.flatMap(um) };
}

/* ---------- como cada bloco aparece ---------- */

const semTexto = (n: Doc): boolean => n.type !== 'ref' && !n.text?.trim() && !(n.content ?? []).some((c) => !semTexto(c));
const vazio = (n: Doc) => n.type === 'paragraph' && semTexto(n);

/** Os blocos do capítulo sem os parágrafos vazios do começo e do fim. */
export function blocosParaLer(doc: Doc | null): Doc[] {
  const b = [...(doc?.content ?? [])];
  while (b.length && vazio(b[0])) b.shift();
  while (b.length && vazio(b[b.length - 1])) b.pop();
  return b;
}

/** `abre`: começo do capítulo ou depois de um separador. `segue`: depois de um título, sem recuo. */
export type Papel = 'abre' | 'segue' | 'normal' | 'vazio';
export function papeis(blocos: Doc[]): Papel[] {
  let proximo: Papel = 'abre';
  return blocos.map((b) => {
    if (vazio(b)) return 'vazio';
    const p = proximo;
    proximo = b.type === 'horizontalRule' ? 'abre' : b.type === 'heading' ? 'segue' : 'normal';
    return p;
  });
}

/** A letra grande só fica bem num parágrafo de algumas linhas que começa com letra (fala com travessão, não). */
export const capitular = (texto: string) => texto.length >= 90 && /^[“"‘'(]?\p{L}/u.test(texto);
