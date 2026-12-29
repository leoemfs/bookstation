/** Regras da barra de baixo (prévia P8): o que fica aceso, para onde vai "Continuar". */
import type { Dados } from './data.ts';
import { ultimoEditado } from './capitulos.ts';
import { TIPOS } from './fichas.ts';
import { ehExemplo } from './comunidade.ts';
import type { Rota, RotaCom } from './router.ts';

/** Áreas que ficam dentro de "Fichas". */
export const ABAS_FICHAS = ['fichas', ...TIPOS.map((t) => t.area), 'imagens', 'relacoes'];

export type Aceso = 'casa' | 'capitulos' | 'painel' | 'fichas' | 'ideias' | null;

/** Botão aceso na barra. Dentro de um livro sempre há um, para a pessoa saber onde está. */
export function aceso(r: Rota): Aceso {
  switch (r.tela) {
    case 'biblioteca': return 'casa';
    case 'ideias': return 'ideias';
    case 'livro': case 'ler': return 'painel';
    case 'ficha': case 'imagem': return 'fichas';
    case 'editor': case 'capitulo': case 'cena': case 'rascunho': return 'capitulos';
    case 'ia': return r.alvo.startsWith('ficha.') ? 'fichas' : r.alvo ? 'capitulos' : 'painel';
    case 'area': return ABAS_FICHAS.includes(r.area) ? 'fichas' : ['capitulos', 'rascunhos', 'estrutura'].includes(r.area) ? 'capitulos' : 'painel';
    default: return null;
  }
}

/** O mesmo na barra da Comunidade. O livro de outra pessoa fica em Descobrir; o próprio, no Perfil. */
export type AcesoCom = 'descobrir' | 'feed' | 'salvos' | 'perfil';
export function acesoCom({ sub, ref }: RotaCom): AcesoCom {
  if (sub === 'descobrir' || sub === 'salvos' || sub === 'perfil') return sub;
  if (sub === 'painel') return 'perfil';
  return sub === 'livro' || sub === 'autor' || sub === 'ler' ? (ehExemplo(ref) ? 'descobrir' : 'perfil') : 'feed';
}

/** Área do livro marcada na gaveta; vazio quando nenhuma. */
export function areaAberta(r: Rota): string {
  if (r.tela === 'editor' || r.tela === 'capitulo' || r.tela === 'cena') return 'capitulos';
  if (r.tela === 'rascunho') return 'rascunhos';
  if (r.tela === 'ficha') return r.area;
  if (r.tela === 'imagem') return 'imagens';
  if (r.tela === 'area') return r.area === 'fichas' ? 'personagens' : r.area;
  return '';
}

/** Livros à vista (fora da lixeira e do arquivo), do mexido por último ao mais antigo. */
export function livrosRecentes(d: Pick<Dados, 'livros'>) {
  return d.livros.filter((l) => l.excluidoEm === null && !l.arquivado).sort((a, b) => b.editadoEm - a.editadoEm);
}

/** "Continuar": o capítulo mexido por último. Sem capítulos, o livro mais recente; sem livros, criar um. */
export function continuar(d: Pick<Dados, 'livros' | 'capitulos'>): Rota {
  const livros = livrosRecentes(d);
  const caps = livros.flatMap((l) => ultimoEditado(d.capitulos, l.id) ?? []).sort((a, b) => b.editadoEm - a.editadoEm);
  if (caps[0]) return { tela: 'editor', id: caps[0].livroId, cap: caps[0].id };
  return livros[0] ? { tela: 'livro', id: livros[0].id } : { tela: 'novo' };
}
