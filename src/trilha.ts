/**
 * Trilha das telas abertas (uma entrada no histórico do navegador para cada uma).
 * Ir para uma tela que já está na trilha volta até ela, em vez de empilhar de novo: assim o voltar do celular
 * sempre sobe e, na Biblioteca, sai do app. Ideia copiada do CP Hub (E20/E39).
 */
export type Passo = { faz: 'nada' } | { faz: 'voltar'; n: number } | { faz: 'trocar' } | { faz: 'abrir' };

/** Como chegar em `alvo` estando em `trilha[pos]`. `trocar`: a tela atual não deve ficar no histórico. */
export function passoPara(trilha: string[], pos: number, alvo: string, trocar = false): Passo {
  if (trilha[pos] === alvo) return { faz: 'nada' };
  const i = pos > 0 ? trilha.lastIndexOf(alvo, pos - 1) : -1;
  if (i >= 0) return { faz: 'voltar', n: pos - i };
  return { faz: trocar ? 'trocar' : 'abrir' };
}

/** Trilha depois de abrir `alvo` em cima da tela atual, ou no lugar dela. */
export function trilhaCom(trilha: string[], pos: number, alvo: string, trocar = false): string[] {
  return [...trilha.slice(0, trocar ? pos : pos + 1), alvo];
}
