/** Rotas por hash: #/ (Biblioteca), #/novo, #/livro/<id>, #/livro/<id>/<area>, #/livro/<id>/ler, #/lixeira, #/ajustes, #/ideias, #/comunidade, #/ajuda (Como usar). */

import { tipoDaArea, type AreaFicha } from './fichas.ts';

export type Rota =
  | { tela: 'biblioteca' }
  | { tela: 'novo' }
  | { tela: 'livro'; id: string }
  | { tela: 'area'; id: string; area: string }
  | { tela: 'editor'; id: string; cap: string }
  | { tela: 'rascunho'; id: string; rasc: string }
  | { tela: 'ler'; id: string }
  | { tela: 'capitulo'; id: string; cap: string }
  | { tela: 'cena'; id: string; cap: string; cena: string }
  | { tela: 'ficha'; id: string; area: AreaFicha; ficha: string }
  | { tela: 'imagem'; id: string; img: string }
  | { tela: 'ia'; id: string; alvo: string }
  | { tela: 'lixeira' }
  | { tela: 'ajustes' }
  | { tela: 'ideias' }
  | { tela: 'comunidade' }
  | { tela: 'ajuda' };

export function lerRota(hash: string): Rota {
  const p = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  if (p[0] === 'novo') return { tela: 'novo' };
  if (p[0] === 'livro' && p[1] && p[2] === 'cap' && p[3]) return { tela: 'editor', id: p[1], cap: p[3] };
  if (p[0] === 'livro' && p[1] && p[2] === 'rascunho' && p[3]) return { tela: 'rascunho', id: p[1], rasc: p[3] };
  if (p[0] === 'livro' && p[1] && p[2] === 'capitulo' && p[3] && p[4] === 'cena' && p[5]) return { tela: 'cena', id: p[1], cap: p[3], cena: p[5] };
  if (p[0] === 'livro' && p[1] && p[2] === 'capitulo' && p[3]) return { tela: 'capitulo', id: p[1], cap: p[3] };
  if (p[0] === 'livro' && p[1] && p[2] === 'ler') return { tela: 'ler', id: p[1] };
  if (p[0] === 'livro' && p[1] && p[2] === 'ia') return { tela: 'ia', id: p[1], alvo: p[3] ?? '' };
  if (p[0] === 'livro' && p[1] && p[2] && p[3] && tipoDaArea(p[2])) return { tela: 'ficha', id: p[1], area: p[2] as AreaFicha, ficha: p[3] };
  if (p[0] === 'livro' && p[1] && p[2] === 'imagens' && p[3]) return { tela: 'imagem', id: p[1], img: p[3] };
  if (p[0] === 'livro' && p[1]) return p[2] ? { tela: 'area', id: p[1], area: p[2] } : { tela: 'livro', id: p[1] };
  if (p[0] === 'lixeira' || p[0] === 'ajustes' || p[0] === 'ideias' || p[0] === 'comunidade' || p[0] === 'ajuda') return { tela: p[0] };
  return { tela: 'biblioteca' };
}

export function hashDe(r: Rota): string {
  switch (r.tela) {
    case 'biblioteca': return '#/';
    case 'livro': return `#/livro/${encodeURIComponent(r.id)}`;
    case 'area': return `#/livro/${encodeURIComponent(r.id)}/${encodeURIComponent(r.area)}`;
    case 'editor': return `#/livro/${encodeURIComponent(r.id)}/cap/${encodeURIComponent(r.cap)}`;
    case 'capitulo': return `#/livro/${encodeURIComponent(r.id)}/capitulo/${encodeURIComponent(r.cap)}`;
    case 'cena': return `#/livro/${encodeURIComponent(r.id)}/capitulo/${encodeURIComponent(r.cap)}/cena/${encodeURIComponent(r.cena)}`;
    case 'rascunho': return `#/livro/${encodeURIComponent(r.id)}/rascunho/${encodeURIComponent(r.rasc)}`;
    case 'ficha': return `#/livro/${encodeURIComponent(r.id)}/${r.area}/${encodeURIComponent(r.ficha)}`;
    case 'imagem': return `#/livro/${encodeURIComponent(r.id)}/imagens/${encodeURIComponent(r.img)}`;
    case 'ler': return `#/livro/${encodeURIComponent(r.id)}/ler`;
    case 'ia': return `#/livro/${encodeURIComponent(r.id)}/ia${r.alvo ? '/' + encodeURIComponent(r.alvo) : ''}`;
    default: return `#/${r.tela}`;
  }
}

/** O nível de cima (seta ‹ do topo). */
export function acima(r: Rota): Rota | null {
  if (r.tela === 'biblioteca') return null;
  if (r.tela === 'rascunho') return { tela: 'area', id: r.id, area: 'rascunhos' };
  if (r.tela === 'editor' || r.tela === 'capitulo') return { tela: 'area', id: r.id, area: 'capitulos' };
  if (r.tela === 'cena') return { tela: 'capitulo', id: r.id, cap: r.cap };
  if (r.tela === 'ficha') return { tela: 'area', id: r.id, area: r.area };
  if (r.tela === 'imagem') return { tela: 'area', id: r.id, area: 'imagens' };
  if (r.tela === 'ia' && r.alvo.startsWith('cap.')) return { tela: 'editor', id: r.id, cap: r.alvo.slice(4) };
  if (r.tela === 'area' || r.tela === 'ia' || r.tela === 'ler') return { tela: 'livro', id: r.id };
  return { tela: 'biblioteca' };
}

/** Áreas do livro ainda não construídas e a fase em que chegam. */
export const AREAS: Record<string, { nome: string; fase: string }> = {
  capitulos: { nome: 'Capítulos', fase: 'F4' },
  rascunhos: { nome: 'Rascunhos', fase: 'F3' },
  ideias: { nome: 'Ideias', fase: 'F3' },
  biblia: { nome: 'Bíblia do universo', fase: '' },
  editor: { nome: 'Editor', fase: 'F2' },
};
