/** Puxar a folha para baixo fecha. Regras copiadas do CP Hub (E56). */

/** O gesto vira "puxar a folha" quando desce mais do que anda para o lado. */
export function comecaPuxar(dx: number, dy: number): 'puxa' | 'cancela' | 'espera' {
  if (dy < -4 || Math.abs(dx) > Math.max(8, dy)) return 'cancela';
  return dy > 8 ? 'puxa' : 'espera';
}

/** Fecha ao passar de 1/4 da altura ou com um puxão rápido (px por ms). */
export function deveFechar(dy: number, altura: number, velocidade: number): boolean {
  if (dy <= 0) return false;
  return dy > altura * 0.25 || (velocidade > 0.5 && dy > 30);
}
