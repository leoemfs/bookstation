/**
 * Referências "/" dentro do documento. A referência é um nó `ref` com o id da ficha (não é texto): renomear a ficha
 * muda o nome em todo lugar. O nome guardado junto é só reserva, para o texto nunca perder a palavra se a ficha sumir.
 */
import { TIPOS_FICHA, type Doc, type Ficha, type TipoFicha } from './data.ts';

export interface Ref { id: string; tipo: TipoFicha; nome: string }
export type MapaFichas = ReadonlyMap<string, Ficha>;
export const mapaFichas = (fichas: Ficha[]): MapaFichas => new Map(fichas.map((f) => [f.id, f]));

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const lerRef = (n: Doc): Ref => ({ id: texto(n.attrs?.id), tipo: TIPOS_FICHA.find((t) => t === n.attrs?.tipo) ?? 'personagem', nome: texto(n.attrs?.nome) });
export const refDe = (f: Ficha, reserva = ''): Ref => ({ id: f.id, tipo: f.tipo, nome: f.nome.trim() || reserva.trim() || 'Sem nome' });

/** Nome que aparece no texto: o atual da ficha ou, sem ela, o guardado na referência. */
export function nomeDaRef(n: Doc, fichas?: MapaFichas): string {
  const r = lerRef(n), f = fichas?.get(r.id);
  return f ? refDe(f, r.nome).nome : r.nome.trim() || 'Sem nome';
}

/** Troca cada referência por outra ou por texto comum. Devolve o mesmo documento se nada mudou. */
export function mapearRefs(doc: Doc, fn: (r: Ref) => Ref | string): Doc {
  if (!Array.isArray(doc.content)) return doc;
  let mudou = false;
  const content: Doc[] = [];
  const por = (n: Doc) => {
    const ant = content[content.length - 1];
    // textos vizinhos com a mesma formatação são um só (regra do editor)
    if (n?.type === 'text' && ant?.type === 'text' && JSON.stringify(ant.marks ?? []) === JSON.stringify(n.marks ?? [])) content[content.length - 1] = { ...ant, text: `${ant.text ?? ''}${n.text ?? ''}` };
    else content.push(n);
  };
  for (const n of doc.content) {
    if (!n || typeof n !== 'object') { content.push(n); continue; }
    if (n.type !== 'ref') {
      const m = mapearRefs(n, fn);
      if (m !== n) mudou = true;
      por(m);
      continue;
    }
    const antes = lerRef(n), depois = fn(antes);
    if (typeof depois === 'string') {
      mudou = true;
      por({ type: 'text', text: depois, ...(n.marks?.length ? { marks: n.marks } : {}) });
    } else if (depois.id !== n.attrs?.id || depois.tipo !== n.attrs?.tipo || depois.nome !== n.attrs?.nome) {
      mudou = true;
      content.push({ ...n, attrs: { ...depois } });
    } else content.push(n);
  }
  return mudou ? { ...doc, content } : doc;
}

/** Põe o nome atual em cada referência. A de ficha que não existe neste livro vira texto comum. */
export function conferirRefs<T extends Doc | null>(doc: T, fichas: MapaFichas): T {
  return doc && (mapearRefs(doc, (r) => { const f = fichas.get(r.id); return f ? refDe(f, r.nome) : r.nome.trim() || 'Sem nome'; }) as T);
}

/** Ao copiar para outro livro: troca os ids. Ficha que não foi junto vira texto com o nome dela. */
export function trocarIds<T extends Doc | null>(doc: T, ids: ReadonlyMap<string, string>, fichas: MapaFichas): T {
  return doc && (mapearRefs(doc, (r) => {
    const f = fichas.get(r.id), atual = f ? refDe(f, r.nome) : { ...r, nome: r.nome.trim() || 'Sem nome' };
    const id = ids.get(r.id);
    return id ? { ...atual, id } : atual.nome;
  }) as T);
}
/** O mesmo para as listas de fichas de capítulos e cenas: a que não foi junto sai. */
export const trocarLista = (lista: string[], ids: ReadonlyMap<string, string>) => lista.flatMap((x) => ids.get(x) ?? []);

const contagens = new WeakMap<Doc, Map<string, number>>();
/** Quantas vezes cada ficha é citada no documento (o documento nunca é alterado no lugar, então dá para guardar a conta). */
export function refsDoDoc(doc: Doc | null): ReadonlyMap<string, number> {
  if (!doc) return new Map();
  const pronta = contagens.get(doc);
  if (pronta) return pronta;
  const out = new Map<string, number>();
  const andar = (n: Doc) => {
    if (n?.type === 'ref') { const { id } = lerRef(n); out.set(id, (out.get(id) ?? 0) + 1); }
    for (const c of n?.content ?? []) andar(c);
  };
  andar(doc);
  contagens.set(doc, out);
  return out;
}
