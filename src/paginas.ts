/** Medidas das páginas do leitor: o texto corre em colunas do tamanho da tela, e cada coluna é uma página. */
import { SINAL_IMAGEM } from './leitura.ts';

/** As letras de um texto na tela, para saber em que página cada uma caiu. Cada imagem (`data-img`) vale uma letra; a legenda não conta. */
function letras(raiz: Element) {
  const nos: { no: Text | Element; ini: number }[] = [];
  let texto = '';
  const andar = (n: ChildNode) => {
    const imagem = n instanceof Element && n.hasAttribute('data-img');
    if (!imagem && !(n instanceof Text)) return n.childNodes.forEach(andar);
    nos.push({ no: n, ini: texto.length });
    texto += imagem ? SINAL_IMAGEM : (n as Text).data;
  };
  raiz.childNodes.forEach(andar);
  const tamanho = texto.length;
  const r = document.createRange();
  const noDe = (i: number) => {
    let a = 0, b = nos.length - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (nos[m].ini <= i) a = m; else b = m - 1; }
    return nos[a];
  };
  /** Lado esquerdo da letra `i`. Espaço no fim da linha não aparece na tela: vale a próxima letra. */
  const esquerda = (i: number): number | null => {
    for (let k = i; k < tamanho && k < i + 60; k++) {
      const { no, ini } = noDe(k);
      let q: DOMRect | undefined;
      if (no instanceof Element) q = no.getBoundingClientRect();
      else {
        r.setStart(no, k - ini);
        r.setEnd(no, k - ini + 1);
        q = r.getClientRects()[0];
      }
      if (q && q.width > 0) return q.left;
    }
    return null;
  };
  return { texto, tamanho, esquerda };
}

export interface Medidas {
  texto: string;
  total: number;
  /** Página em que está a letra. */
  paginaDe: (letra: number) => number;
  /** Primeira letra da página (a 1ª página começa no 0). */
  primeira: (pagina: number) => number;
}

/** `flow` é o texto em colunas, `texto` a parte dele que conta letras, `largura` a de uma página. */
export function medir(flow: HTMLElement, texto: HTMLElement, largura: number): Medidas {
  const total = Math.max(1, Math.ceil((flow.scrollWidth - 2) / largura));
  const l = letras(texto);
  const paginaDe = (i: number) => {
    const x = l.esquerda(i);
    // o texto anda para o lado a cada virada: o começo dele é medido na hora
    return x === null ? total - 1 : Math.min(total - 1, Math.max(0, Math.floor((x - flow.getBoundingClientRect().left + 1) / largura)));
  };
  const primeira = (p: number) => {
    if (p <= 0) return 0;
    let a = 0, b = l.tamanho;
    while (a < b) { const m = (a + b) >> 1; if (paginaDe(m) >= p) b = m; else a = m + 1; }
    return a;
  };
  return { texto: l.texto, total, paginaDe, primeira };
}
