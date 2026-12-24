/** Relações entre personagens e ligações entre fichas ("Ligado a"): listas, criar, tirar, copiar. Sem tela, sem banco.
 * Vínculo de ficha na lixeira fica guardado e só some da tela: se a ficha voltar, ele volta junto. */
import { TIPOS_RELACAO, type Dados, type Doc, type Ficha, type Ligacao, type Relacao } from './data.ts';
import { copiarFichas, porNome, porTipoENome } from './fichas.ts';
import { mapaFichas, mapearRefs, refDe } from './refsDoc.ts';

export const tipoRelacao = (r: Pick<Relacao, 'tipo'>) => TIPOS_RELACAO.find((t) => t.v === r.tipo)!;

const viva = (fichas: Ficha[], id: string) => fichas.find((f) => f.id === id && f.excluidoEm === null);
const nome = (f: Ficha) => f.nome.trim() || 'Sem nome';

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
  return d.ligacoes
    .filter((l) => l.aId === fichaId || l.bId === fichaId)
    .flatMap((l) => viva(d.fichas, l.aId === fichaId ? l.bId : l.aId) ?? [])
    .sort(porTipoENome);
}

/** Liga duas fichas; se já estavam ligadas, desliga. */
export function alternarLigacao(ls: Ligacao[], livroId: string, a: string, b: string, id: string): Ligacao[] {
  if (a === b) return ls;
  const sem = ls.filter((l) => !mesmoPar(l.aId, l.bId, a, b));
  return sem.length < ls.length ? sem : [...ls, { id, livroId, aId: a, bId: b }];
}

/**
 * Tira o que apontava para fichas que saíram de vez: relações, ligações e, no texto, a referência vira o nome comum.
 * `antes`: as fichas como estavam (é de lá que vem o nome). Devolve o mesmo objeto se não há nada a tirar.
 */
export function semVinculosSoltos(d: Dados, antes: Ficha[] = []): Dados {
  const ids = new Set(d.fichas.map((f) => f.id));
  const relacoes = d.relacoes.filter((r) => ids.has(r.deId) && ids.has(r.paraId));
  const ligacoes = d.ligacoes.filter((l) => ids.has(l.aId) && ids.has(l.bId));
  const n = relacoes.length === d.relacoes.length && ligacoes.length === d.ligacoes.length ? d : { ...d, relacoes, ligacoes };
  const sairam = antes.filter((f) => !ids.has(f.id));
  return sairam.length ? soltarDoTexto(n, sairam) : n;
}
function soltarDoTexto(d: Dados, sairam: Ficha[]): Dados {
  const fora = mapaFichas(sairam);
  const limpa = <T extends { conteudo: Doc | null }>(xs: T[]) => xs.map((x) => {
    const conteudo = x.conteudo && mapearRefs(x.conteudo, (r) => { const f = fora.get(r.id); return f ? refDe(f, r.nome).nome : r; });
    return conteudo === x.conteudo ? x : { ...x, conteudo };
  });
  const solta = <T extends { fichas: string[] }>(xs: T[]) => xs.map((x) => (x.fichas.some((id) => fora.has(id)) ? { ...x, fichas: x.fichas.filter((id) => !fora.has(id)) } : x));
  return { ...d, capitulos: solta(limpa(d.capitulos)), rascunhos: limpa(d.rascunhos), versoes: limpa(d.versoes), cenas: solta(d.cenas) };
}

export type Universo = Pick<Dados, 'fichas' | 'relacoes' | 'ligacoes'>;

/** Copia fichas, relações e ligações para outro livro, com ids novos (`ids`: antigo → novo). Vínculo com ficha que não foi junto fica de fora. */
export function copiarUniverso(u: Universo, paraLivro: string, novoId: () => string, agora?: number): Universo & { ids: Map<string, string> } {
  const fichas = copiarFichas(u.fichas, paraLivro, novoId, agora);
  const ids = new Map(u.fichas.map((f, i) => [f.id, fichas[i].id]));
  const datas = agora ? { criadoEm: agora, editadoEm: agora } : {};
  return {
    ids,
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
