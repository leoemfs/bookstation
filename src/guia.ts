/** Guia do livro (prévia P2): Identidade, Direção e Planejamento. Regras puras: campos, contagem e texto para a IA. */
import { ROTEIROS, type Capitulo, type Livro } from './data.ts';
import { doLivro } from './capitulos.ts';

export type AbaGuia = 'identidade' | 'direcao' | 'planejamento';
export interface CampoGuia {
  /** Chave gravada em livro.guia. Nunca muda. Título e gênero são os do próprio livro. */
  k: string;
  l: string;
  /** Exemplo que aparece com o campo vazio. */
  ph: string;
  /** Perguntas do botão "Ajuda". */
  perguntas: string[];
}

export const ABAS_GUIA: { k: AbaGuia; l: string; campos: CampoGuia[] }[] = [
  { k: 'identidade', l: 'Identidade', campos: [
    { k: 'titulo', l: 'Título', ph: 'Nome do livro', perguntas: [] },
    { k: 'subtitulo', l: 'Subtítulo', ph: 'Opcional. Ex.: “Um mistério à beira-mar”', perguntas: ['Que frase diz o clima do livro?', 'O que o título sozinho não conta?'] },
    { k: 'genero', l: 'Gênero e subgênero', ph: 'Subgênero. Ex.: realismo mágico, policial', perguntas: [] },
    { k: 'publico', l: 'Público', ph: 'Ex.: jovem adulto', perguntas: ['Quem você imagina lendo este livro?', 'Que livros essa pessoa já ama?', 'Há algum tema que pede cuidado com a idade?'] },
    { k: 'premissa', l: 'Premissa', ph: 'A ideia do livro em uma frase.', perguntas: ['E se… o quê? Qual é a ideia que move tudo?', 'O que há de diferente neste mundo ou nesta situação?', 'Como você contaria o livro a um amigo, em uma frase?'] },
    { k: 'sinopse', l: 'Sinopse', ph: 'Em 3 a 5 frases: quem, o que quer, o que impede, o que está em jogo.', perguntas: ['Quem é a protagonista e o que ela quer?', 'O que impede que ela consiga?', 'O que ela perde se falhar?'] },
  ] },
  { k: 'direcao', l: 'Direção', campos: [
    { k: 'narrador', l: 'Narrador e ponto de vista', ph: 'Ex.: 3ª pessoa, próxima da protagonista', perguntas: ['Quem conta a história: alguém de dentro ou de fora?', 'O narrador sabe tudo ou só o que uma personagem sabe?', 'O ponto de vista muda entre os capítulos?'] },
    { k: 'tempo', l: 'Tempo verbal', ph: 'Ex.: passado', perguntas: ['A história é contada enquanto acontece ou depois?', 'Há trechos em outro tempo, como lembranças ou cartas?'] },
    { k: 'tom', l: 'Tom', ph: 'Ex.: melancólico, com momentos de humor seco', perguntas: ['Que sensação deve ficar depois de cada capítulo?', 'Há espaço para humor? De que tipo?'] },
    { k: 'estilo', l: 'Estilo', ph: 'Ex.: frases curtas, poucas descrições, muito diálogo', perguntas: ['Que autor tem um estilo parecido com o que você quer?', 'Prefere mostrar por diálogo ou por descrição?'] },
    { k: 'ritmo', l: 'Ritmo', ph: 'Ex.: lento no começo, acelera a partir do meio', perguntas: ['Onde a história deve acelerar?', 'Há capítulos de respiro entre momentos tensos?'] },
    { k: 'temas', l: 'Temas centrais', ph: 'Ex.: memória, perda, o que a gente guarda', perguntas: ['Sobre o que é o livro, além do que acontece nele?', 'Que pergunta você gostaria que o leitor levasse?'] },
  ] },
  { k: 'planejamento', l: 'Planejamento', campos: [
    { k: 'conflito', l: 'Conflito principal', ph: 'Quem quer o quê, e o que está no caminho.', perguntas: ['Quem ou o que está contra a protagonista?', 'Por que os dois lados não podem ganhar juntos?', 'O conflito é com alguém, com o mundo ou com ela mesma?'] },
    { k: 'objetivo', l: 'Objetivo da história', ph: 'O que a história precisa mostrar ou responder.', perguntas: ['O que o leitor deve sentir no final?', 'Que pergunta a história responde?'] },
    { k: 'desfecho', l: 'Desfecho planejado', ph: 'Opcional. Pode ficar em branco até o fim.', perguntas: ['Final fechado, aberto ou ambíguo?', 'O que não pode ficar sem resposta?'] },
    { k: 'extensao', l: 'Extensão estimada', ph: 'Ex.: 25 capítulos, 80 mil palavras', perguntas: ['Quantos capítulos imagina?', 'Livro único ou série?'] },
  ] },
];

type LivroGuia = Pick<Livro, 'titulo' | 'generos' | 'guia'>;
const valor = (l: LivroGuia, k: string) => (l.guia[k] ?? '').trim();
/** "Sem título" é o nome que o app dá sozinho: não conta como título escolhido. */
export const SEM_TITULO = 'Sem título';

export function preenchido(l: LivroGuia, k: string): boolean {
  if (k === 'titulo') return !!l.titulo.trim() && l.titulo !== SEM_TITULO;
  if (k === 'genero') return l.generos.length > 0 || !!valor(l, 'subgenero');
  return !!valor(l, k);
}

/** Quantos campos do guia têm algo, e o total. */
export function andamentoGuia(l: LivroGuia): { n: number; de: number } {
  const campos = ABAS_GUIA.flatMap((a) => a.campos);
  return { n: campos.filter((c) => preenchido(l, c.k)).length, de: campos.length };
}

/** Marcos do modelo escolhido com os números dos capítulos ligados (os que saíram do livro não contam). */
export function marcosDoLivro(l: Pick<Livro, 'id' | 'roteiro' | 'estrutura'>, capitulos: Capitulo[]): { nome: string; caps: number[] }[] {
  const num = new Map(doLivro(capitulos, l.id).map((c, i) => [c.id, i + 1]));
  return ROTEIROS.find((r) => r.v === l.roteiro)!.marcos.map((nome) => ({
    nome,
    caps: (l.estrutura[nome] ?? []).map((id) => num.get(id)).filter((n): n is number => !!n).sort((a, b) => a - b),
  }));
}

/** [1, 2, 3, 5] vira "1–3, 5". Espera os números em ordem. */
export function faixas(ns: number[]): string {
  const grupos: [number, number][] = [];
  for (const n of ns) {
    const g = grupos[grupos.length - 1];
    if (g && n <= g[1] + 1) g[1] = n;
    else grupos.push([n, n]);
  }
  return grupos.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
}

/** Há algo no guia além do que os dados do livro já dizem (título, gênero e modelo)? */
export function temGuia(l: Livro, capitulos: Capitulo[]): boolean {
  return Object.keys(l.guia).some((k) => valor(l, k)) || marcosDoLivro(l, capitulos).some((m) => m.caps.length);
}

/** O guia em texto simples (para a IA): só o que foi preenchido. `comDados`: título e gênero já vão nos dados do livro. */
export function textoGuia(l: Livro, capitulos: Capitulo[], comDados: boolean): string {
  const linhas = [`## Guia do livro${comDados ? '' : `: ${l.titulo}`} (o que o autor quer; use como referência)`];
  for (const c of ABAS_GUIA.flatMap((a) => a.campos)) {
    if (c.k === 'titulo') continue;
    if (c.k === 'genero') {
      if (!comDados && l.generos.length) linhas.push(`Gênero: ${l.generos.join(', ')}`);
      if (valor(l, 'subgenero')) linhas.push(`Subgênero: ${valor(l, 'subgenero')}`);
    } else if (valor(l, c.k)) linhas.push(`${c.l}: ${valor(l, c.k)}`);
  }
  const marcos = marcosDoLivro(l, capitulos);
  if (marcos.length) {
    linhas.push(`Estrutura: ${ROTEIROS.find((r) => r.v === l.roteiro)!.l}`);
    marcos.forEach((m, i) => linhas.push(`${i + 1}. ${m.nome}${m.caps.length ? `: cap. ${faixas(m.caps)}` : ''}`));
  }
  return linhas.join('\n');
}
