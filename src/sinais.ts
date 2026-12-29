/** Recados entre a barra, o ⋮ e os tutoriais, que não ficam um dentro do outro na tela. */
import type { IdGuia, Sinal } from './tutoriais.ts';

function canal<T>() {
  const ouvintes = new Set<(x: T) => void>();
  return {
    avisa: (x: T) => [...ouvintes].forEach((f) => f(x)),
    ouve: (f: (x: T) => void) => { ouvintes.add(f); return () => void ouvintes.delete(f); },
  };
}
/** O que a pessoa acabou de fazer. */
export const fatos = canal<Sinal>();
/** O tutorial faz pela pessoa ("Próximo"): abre um menu da barra ou fecha o que estiver aberto. */
export const ordens = canal<'gaveta' | 'mais' | 'fechar'>();
/** Tem uma imagem do texto marcada: a referência do cantinho sai da frente das opções dela. */
export const imagemNoTexto = canal<boolean>();
/** Abre um tutorial: o da barra (num livro), o guia de uma área, ou o da tela atual. */
export const pedidos = canal<{ barra: string } | { guia: IdGuia } | 'desta-tela'>();
