/** Relações entre personagens e ligações entre fichas ("Ligado a"): listas, criar, tirar, copiar. Sem tela, sem banco.
 * Vínculo de ficha na lixeira fica guardado e só some da tela: se a ficha voltar, ele volta junto. */
import { TIPOS_RELACAO, type Dados, type Ficha, type Ligacao, type Relacao } from './data.ts';
import { copiarFichas } from './fichas.ts';

export const tipoRelacao = (r: Pick<Relacao, 'tipo'>) => TIPOS_RELACAO.find((t) => t.v === r.tipo)!;

const viva = (fichas: Ficha[], id: string) => fichas.find((f) => f.id === id && f.excluidoEm === null);
const nome = (f: Ficha) => f.nome.trim() || 'Sem nome';
const porNome = (a: Ficha, b: Ficha) => a.nome.localeCompare(b.nome, 'pt-BR') || a.criadoEm - b.criadoEm;

/** Relações do livro com as duas fichas (sem as que têm alguém na lixeira). */
export function relacoesDoLivro(d: Pick<Dados, 'fichas' | 'relacoes'>, livroId: string): { r: Relacao; de: Ficha; para: Ficha }[] {
  return d.relacoes
    .filter((r) => r.livroId === livroId)
    .flatMap((r) => { const de = viva(d.fichas, r.deId), para = viva(d.fichas, r.paraId); return de && para ? [{ r, de, para }] : []; })
    .sort((a, b) => porNome(a.de, b.de) || porNome(a.para, b.para));
}

/** Relações de um personagem: `outro` é sempre a pessoa do outro lado. */
export function relacoesDe(d: Pick<Dados, 'fichas' | 'relacoes'>, fichaId: string): { r: Relacao; outro: Ficha }[] {
  return d.relacoes
    .filter((r) => r.deId === fichaId || r.paraId === fichaId)
    .flatMap((r) => { const outro = viva(d.fichas, r.deId === fichaId ? r.paraId : r.deId); return outro ? [{ r, outro }] : []; })
    .sort((a, b) => porNome(a.outro, b.outro));
}

/** Já existe outra relação igual (mesmo par, em qualquer ordem, e mesmo tipo)? */
export const relacaoRepetida = (rs: Relacao[], x: Pick<Relacao, 'id' | 'deId' | 'paraId' | 'tipo'>) =>
  rs.some((r) => r.id !== x.id && r.tipo === x.tipo && mesmoPar(r.deId, r.paraId, x.deId, x.paraId));
const mesmoPar = (a: string, b: string, c: string, d: string) => (a === c && b === d) || (a === d && b === c);

/** Fichas ligadas a esta, dos dois lados. */
export function ligadasA(d: Pick<Dados, 'fichas' | 'ligacoes'>, fichaId: string): Ficha[] {
  const ordem = { personagem: 0, local: 1, clima: 2 };
  return d.ligacoes
    .filter((l) => l.aId === fichaId || l.bId === fichaId)
    .flatMap((l) => viva(d.fichas, l.aId === fichaId ? l.bId : l.aId) ?? [])
    .sort((a, b) => ordem[a.tipo] - ordem[b.tipo] || porNome(a, b));
}

/** Liga duas fichas; se já estavam ligadas, desliga. */
export function alternarLigacao(ls: Ligacao[], livroId: string, a: string, b: string, id: string): Ligacao[] {
  if (a === b) return ls;
  const sem = ls.filter((l) => !mesmoPar(l.aId, l.bId, a, b));
  return sem.length < ls.length ? sem : [...ls, { id, livroId, aId: a, bId: b }];
}

/** Tira relações e ligações de fichas que saíram de vez. Devolve o mesmo objeto se não há nada a tirar. */
export function semVinculosSoltos(d: Dados): Dados {
  const ids = new Set(d.fichas.map((f) => f.id));
  const relacoes = d.relacoes.filter((r) => ids.has(r.deId) && ids.has(r.paraId));
  const ligacoes = d.ligacoes.filter((l) => ids.has(l.aId) && ids.has(l.bId));
  return relacoes.length === d.relacoes.length && ligacoes.length === d.ligacoes.length ? d : { ...d, relacoes, ligacoes };
}

export type Universo = Pick<Dados, 'fichas' | 'relacoes' | 'ligacoes'>;

/** Copia fichas, relações e ligações para outro livro, com ids novos. Vínculo com ficha que não foi junto fica de fora. */
export function copiarUniverso(u: Universo, paraLivro: string, novoId: () => string, agora?: number): Universo {
  const fichas = copiarFichas(u.fichas, paraLivro, novoId, agora);
  const ids = new Map(u.fichas.map((f, i) => [f.id, fichas[i].id]));
  const datas = agora ? { criadoEm: agora, editadoEm: agora } : {};
  return {
    fichas,
    relacoes: u.relacoes.filter((r) => ids.has(r.deId) && ids.has(r.paraId)).map((r) => ({ ...r, ...datas, id: novoId(), livroId: paraLivro, deId: ids.get(r.deId)!, paraId: ids.get(r.paraId)! })),
    ligacoes: u.ligacoes.filter((l) => ids.has(l.aId) && ids.has(l.bId)).map((l) => ({ id: novoId(), livroId: paraLivro, aId: ids.get(l.aId)!, bId: ids.get(l.bId)! })),
  };
}

/** Relações e ligações de uma ficha em texto simples (para a IA); vazio se não houver. */
export function textoVinculos(d: Universo, f: Ficha): string {
  const rs = relacoesDe(d, f.id), ls = ligadasA(d, f.id);
  const linhas = rs.length ? ['Relações:', ...rs.map(({ r, outro }) => `- ${nome(outro)} (${tipoRelacao(r).l})${r.descricao.trim() ? `: ${r.descricao.trim()}` : ''}`)] : [];
  if (ls.length) linhas.push(`Ligado a: ${ls.map(nome).join(', ')}`);
  return linhas.join('\n');
}
