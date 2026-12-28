/** Arquivos das imagens: diminuir, guardar no banco do aparelho, mostrar e levar no backup.
 * Cada arquivo tem duas chaves no banco: `img:<id>` (inteira) e `mini:<id>` (para a grade). Um arquivo guardado nunca é alterado. */
import { useEffect, useState } from 'react';
import { comArquivos, type ArquivoTexto } from './backup.ts';
import type { Imagem } from './data.ts';
import { dbApagar, dbChaves, dbLer, dbPor } from './db.ts';
import { arquivosUsados, type NovoArquivo } from './imagens.ts';
import { novoId } from './livros.ts';

type Qual = 'img' | 'mini';
interface Guardado { tipo: string; bytes: ArrayBuffer }

/** Maior lado da imagem guardada e menor lado da miniatura. */
const LADO = 1600, MINI = 320;

/* ---------- entrar ---------- */

function abrir(arquivo: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não deu para abrir esta imagem. Tente uma foto em JPG ou PNG.')); };
    img.src = url;
  });
}

async function desenhar(img: HTMLImageElement, k: number, qualidade: number): Promise<Guardado & { largura: number; altura: number }> {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k));
  c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const x = c.getContext('2d')!;
  // o que era transparente fica branco (em JPEG sairia preto)
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, c.width, c.height);
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', qualidade));
  if (!b) throw new Error('Não deu para preparar esta imagem.');
  return { tipo: b.type, bytes: await b.arrayBuffer(), largura: c.width, altura: c.height };
}

export interface Preparado extends NovoArquivo { cheia: Guardado; mini: Guardado }

/** Diminui a imagem escolhida. Redesenhar também tira os dados escondidos da foto (lugar e aparelho). */
export async function prepararImagem(arquivo: Blob): Promise<Preparado> {
  const img = await abrir(arquivo);
  const w = img.naturalWidth || 1, h = img.naturalHeight || 1;
  const cheia = await desenhar(img, Math.min(1, LADO / Math.max(w, h)), 0.82);
  // imagem muito comprida: a miniatura não passa de 3 vezes o menor lado
  const mini = await desenhar(img, Math.min(1, MINI / Math.min(w, h), (MINI * 3) / Math.max(w, h)), 0.8);
  return { arquivo: novoId(), largura: cheia.largura, altura: cheia.altura, bytes: cheia.bytes.byteLength + mini.bytes.byteLength, cheia: { tipo: cheia.tipo, bytes: cheia.bytes }, mini: { tipo: mini.tipo, bytes: mini.bytes } };
}

const SEM_ESPACO = 'Não deu para guardar a imagem: falta espaço no aparelho ou o navegador está em modo anônimo.';

export async function guardarArquivo(p: Preparado): Promise<void> {
  try {
    await dbPor([[`img:${p.arquivo}`, p.cheia], [`mini:${p.arquivo}`, p.mini]]);
  } catch {
    throw new Error(SEM_ESPACO);
  }
}

/* ---------- mostrar ---------- */

/** Endereços já abertos. As miniaturas ficam (são pequenas); das inteiras, só as últimas. */
const abertos: Record<Qual, Map<string, string>> = { img: new Map(), mini: new Map() };
const MAX_INTEIRAS = 8;
const pedindo = new Map<string, Promise<string | null>>();
/** Em quantos lugares da tela cada inteira está. Enquanto aparece, ela não sai da memória (um capítulo pode ter mais que o limite). */
const naTela = new Map<string, number>();
function contarNaTela(id: string, mais: 1 | -1) {
  const n = (naTela.get(id) ?? 0) + mais;
  if (n > 0) naTela.set(id, n);
  else naTela.delete(id);
}

function endereco(id: string, qual: Qual): Promise<string | null> {
  const chave = `${qual}:${id}`;
  const p = pedindo.get(chave) ?? dbLer<Guardado>(chave).then((g) => {
    if (!g?.bytes) return null;
    const url = URL.createObjectURL(new Blob([g.bytes], { type: g.tipo }));
    abertos[qual].set(id, url);
    const sobra = qual === 'img' && abertos.img.size > MAX_INTEIRAS && [...abertos.img.keys()].find((x) => x !== id && !naTela.has(x));
    if (sobra) esquecer('img', sobra);
    return url;
  }).catch(() => null).finally(() => pedindo.delete(chave));
  pedindo.set(chave, p);
  return p;
}
function esquecer(qual: Qual, id: string) {
  const url = abertos[qual].get(id);
  if (!url) return;
  abertos[qual].delete(id);
  URL.revokeObjectURL(url);
}

/** Endereço para pôr no `src`: undefined enquanto carrega, null se o arquivo não está no aparelho. */
export function useArquivo(id: string | undefined, qual: Qual): string | null | undefined {
  const [lido, setLido] = useState<{ id: string; url: string | null }>();
  useEffect(() => {
    if (!id || qual !== 'img') return;
    contarNaTela(id, 1);
    return () => contarNaTela(id, -1);
  }, [id, qual]);
  useEffect(() => {
    if (!id || abertos[qual].has(id)) return;
    let vivo = true;
    endereco(id, qual).then((url) => { if (vivo) setLido({ id, url }); });
    return () => { vivo = false; };
  }, [id, qual]);
  if (!id) return undefined;
  return abertos[qual].get(id) ?? (lido?.id === id ? lido.url : undefined);
}

/** O arquivo guardado, para baixar. */
export async function arquivoInteiro(id: string): Promise<Blob | null> {
  const g = await dbLer<Guardado>(`img:${id}`).catch(() => undefined);
  return g?.bytes ? new Blob([g.bytes], { type: g.tipo }) : null;
}

/* ---------- apagar ---------- */

export async function apagarArquivos(ids: string[]): Promise<void> {
  for (const id of ids) { esquecer('img', id); esquecer('mini', id); }
  await dbApagar(ids.flatMap((id) => [`img:${id}`, `mini:${id}`])).catch(() => undefined);
}
/** Apaga arquivos que nenhuma imagem usa (o app fechou no meio de um cadastro, por exemplo). */
export async function limparArquivos(usados: ReadonlySet<string>): Promise<void> {
  const ids = (await Promise.all((['img', 'mini'] as const).map((q) => dbChaves(`${q}:`)))).flat().map((k) => k.slice(k.indexOf(':') + 1));
  const soltos = [...new Set(ids)].filter((id) => !usados.has(id));
  if (soltos.length) await apagarArquivos(soltos);
}

/* ---------- backup ---------- */

const emTexto = (g: Guardado) => {
  const b = new Uint8Array(g.bytes);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return `data:${g.tipo};base64,${btoa(s)}`;
};
const deTexto = (t: string): Guardado => {
  const [, tipo, dados] = /^data:([^;,]+);base64,(.*)$/s.exec(t)!;
  const s = atob(dados), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return { tipo, bytes: b.buffer };
};

/** O backup com os arquivos destas imagens dentro. `faltam`: as que não estavam no aparelho. */
export async function comImagens(json: string, imagens: Imagem[]): Promise<{ partes: string[]; faltam: number }> {
  const ids = [...arquivosUsados(imagens)], achados: [string, ArquivoTexto][] = [];
  for (const id of ids) {
    const [cheia, mini] = await Promise.all([dbLer<Guardado>(`img:${id}`), dbLer<Guardado>(`mini:${id}`)]).catch(() => []);
    if (cheia?.bytes && mini?.bytes) achados.push([id, { cheia: emTexto(cheia), mini: emTexto(mini) }]);
  }
  return { partes: comArquivos(json, achados), faltam: ids.length - achados.length };
}

/** Guarda os arquivos que vieram num backup. Os que já estão no aparelho não mudam. */
export async function guardarArquivos(arquivos: Record<string, ArquivoTexto>): Promise<void> {
  const todos = Object.keys(arquivos), postos: string[] = [];
  if (!todos.length) return;
  try {
    const temos = new Set(await dbChaves('img:'));
    for (const id of todos) {
      if (temos.has(`img:${id}`)) continue;
      await dbPor([[`img:${id}`, deTexto(arquivos[id].cheia)], [`mini:${id}`, deTexto(arquivos[id].mini)]]);
      postos.push(id);
    }
  } catch {
    await apagarArquivos(postos);
    throw new Error('Não há espaço no aparelho para as imagens deste arquivo. Nada foi trocado.');
  }
}
