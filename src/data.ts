import type { Versao } from './versoes.ts';
import { arrumarComunidade } from './comunidade.ts';
import { arrumarImagens } from './imagens.ts';
import { conferirImagens } from './imagensDoc.ts';
import { conferirRefs, type MapaFichas } from './refsDoc.ts';
/**
 * Modelo de dados do BookStation e normalize(): todo dado antigo ou backup passa por aqui.
 * Regra: todo campo novo precisa de valor padrão neste arquivo.
 */

export type Situacao = 'planejamento' | 'desenvolvimento' | 'escrita' | 'revisao' | 'concluido';
export type Roteiro = 'livre' | 'tres-atos' | 'jornada' | 'sete-pontos';
export type Tema = 'escuro' | 'claro' | 'sistema';

export const SITUACOES: { v: Situacao; l: string; tom: 'azul' | 'ambar' | 'verde' | 'violeta' }[] = [
  { v: 'planejamento', l: 'Planejamento', tom: 'azul' },
  { v: 'desenvolvimento', l: 'Em desenvolvimento', tom: 'ambar' },
  { v: 'escrita', l: 'Em escrita', tom: 'verde' },
  { v: 'revisao', l: 'Em revisão', tom: 'violeta' },
  { v: 'concluido', l: 'Concluído', tom: 'verde' },
];

export const ROTEIROS: { v: Roteiro; l: string; d: string; marcos: string[] }[] = [
  { v: 'livre', l: 'Livre', d: 'Sem estrutura. Você organiza do seu jeito.', marcos: [] },
  { v: 'tres-atos', l: 'Três atos', d: 'Começo, meio e fim, com viradas entre eles.', marcos: ['Apresentação', 'Incidente inicial', 'Complicações', 'Ponto de virada', 'Clímax', 'Resolução'] },
  { v: 'jornada', l: 'Jornada do herói', d: 'A personagem sai do mundo comum, é testada e volta transformada.', marcos: ['Mundo comum', 'Chamado', 'Recusa', 'Mentor', 'Travessia', 'Provas', 'Provação', 'Recompensa', 'Retorno'] },
  { v: 'sete-pontos', l: 'Sete pontos', d: 'Planejar do fim para o começo.', marcos: ['Gancho', 'Virada 1', 'Pressão 1', 'Ponto central', 'Pressão 2', 'Virada 2', 'Resolução'] },
];

export const GENEROS = ['Fantasia', 'Mistério', 'Romance', 'Ficção científica', 'Drama', 'Terror', 'Aventura', 'Infantil', 'Poesia', 'Não ficção'];

/** Capas prontas (gradiente). O número fica salvo no livro. */
export const CAPAS = ['#1d4e5f,#0e2a33', '#6b2e2e,#331414', '#3c3a6b,#1b1a36', '#2f5a2a,#142812', '#6b5517,#2b2208', '#4a1d3a,#1d0b17'];

export type Fonte = 'literaria' | 'simples';
export type CorPagina = 'papel' | 'branca' | 'preta';
export interface Aparencia {
  fonte: Fonte;
  /** Tamanho da letra no editor, em px. */
  tamanho: number;
  pagina: CorPagina;
}
export const APARENCIA_PADRAO: Aparencia = { fonte: 'literaria', tamanho: 17, pagina: 'papel' };

/** Um lugar no texto de um capítulo. Não é número de página: a página muda com a letra e a tela. */
export interface Ponto {
  cap: string;
  /** Letras antes deste ponto. */
  pos: number;
  /** Começo do texto ali, para achar de novo se o capítulo mudar. */
  trecho: string;
}
/** Onde a leitura parou. `ate`: letras até o fim da página à vista; `de`: letras do capítulo naquela hora. */
export interface Parada extends Ponto { ate?: number; de?: number }
/** A leitura de um livro: onde parou e os marcadores. */
export interface Lendo { onde: Parada | null; marcas: Ponto[] }

/** Como as páginas aparecem no leitor (vale para todos os livros). */
export interface Leitura extends Aparencia {
  margem: 'estreita' | 'media' | 'larga';
  linhas: 'junto' | 'normal' | 'solto';
  justificado: boolean;
  virada: 'folhear' | 'deslizar' | 'nenhuma';
}
export const LEITURA_PADRAO: Leitura = { ...APARENCIA_PADRAO, margem: 'media', linhas: 'normal', justificado: true, virada: 'folhear' };

/**
 * Quando cada parte de um registro mudou, para juntar dois aparelhos (F10). `tudo` vale para as partes sem data própria; 0 = não se sabe.
 * Quem cria ou muda um registro não preenche: `carimbar()` (mudancas.ts) põe. `editadoEm` é outra coisa: é o que a pessoa vê na tela.
 */
export type Datas = Record<string, number>;
export interface ComDatas { mudou?: Datas }

/** O que sincroniza, item por item. O Histórico fica de fora: cada versão nunca muda, e as que sobram saem pela regra das 20. */
export const TABELAS = ['livros', 'capitulos', 'cenas', 'ideias', 'rascunhos', 'fichas', 'relacoes', 'ligacoes', 'imagens'] as const;
export type Tabela = (typeof TABELAS)[number];
/** Registro excluído de vez: sem isto, ele voltaria pelo outro aparelho. `livroId`: null para livros e ideias soltas. */
export interface Excluido { tabela: Tabela; id: string; livroId: string | null; em: number }

export interface Livro extends ComDatas {
  id: string;
  titulo: string;
  generos: string[];
  descricao: string;
  /** Índice em CAPAS. */
  capa: number;
  /** Imagem da capa (data URL comprimida) ou null. */
  capaImg: string | null;
  situacao: Situacao;
  roteiro: Roteiro;
  /** Como o texto aparece no editor (vale só para este livro). */
  aparencia: Aparencia;
  /** Estrutura narrativa: marco do roteiro → capítulos ligados. */
  estrutura: Record<string, string[]>;
  /** Guia do livro: campo → texto (campos em guia.ts; título e gênero são os de cima). */
  guia: Record<string, string>;
  lendo: Lendo;
  /** Imagem à vista enquanto se escreve (id em Dados.imagens) ou null. */
  referencia: string | null;
  arquivado: boolean;
  /** Quando foi para a lixeira (ms) ou null. */
  excluidoEm: number | null;
  criadoEm: number;
  editadoEm: number;
}

export type SituacaoCap = 'planejado' | 'escrita' | 'rascunho' | 'revisao' | 'concluido';
export const SITUACOES_CAP: { v: SituacaoCap; l: string; tom: 'azul' | 'ambar' | 'verde' | 'violeta' | 'cinza' }[] = [
  { v: 'planejado', l: 'Planejado', tom: 'azul' },
  { v: 'escrita', l: 'Em escrita', tom: 'ambar' },
  { v: 'rascunho', l: 'Rascunho', tom: 'cinza' },
  { v: 'revisao', l: 'Em revisão', tom: 'violeta' },
  { v: 'concluido', l: 'Concluído', tom: 'verde' },
];

/** Documento do editor (formato JSON do TipTap). */
export type Doc = { type: string; content?: Doc[]; text?: string; attrs?: Record<string, unknown>; marks?: { type: string; attrs?: Record<string, unknown> }[] };

export interface Capitulo extends ComDatas {
  id: string;
  livroId: string;
  /** Posição no livro (o número do capítulo acompanha a ordem). */
  ordem: number;
  titulo: string;
  situacao: SituacaoCap;
  conteudo: Doc | null;
  palavras: number;
  caracteres: number;
  /** Final do texto, para o "Parou em…" do painel. */
  trecho: string;
  resumo: string;
  /** O que este capítulo precisa mudar na história. */
  objetivo: string;
  /** Fichas ligadas à mão em "Quem e onde" (as citadas no texto entram sozinhas). */
  fichas: string[];
  /** Arquivado: sai da lista e da numeração, mas não é apagado. */
  arquivado: boolean;
  /** Na lixeira desde (ms) ou null. */
  excluidoEm: number | null;
  criadoEm: number;
  editadoEm: number;
}

/** Cena: unidade de planejamento dentro do capítulo (o texto fica no capítulo). */
export interface Cena extends ComDatas {
  id: string;
  livroId: string;
  capituloId: string;
  ordem: number;
  titulo: string;
  /** Momento cronológico (ex.: "Dia 1, manhã"). */
  momento: string;
  clima: string;
  resumo: string;
  /** Fichas que participam da cena. */
  fichas: string[];
  /** Respostas do modelo opcional: onde, quem, desejo, obstáculo, o que acontece, o que muda. */
  perguntas: string[];
  mostrarModelo: boolean;
  criadoEm: number;
  editadoEm: number;
}
export const PERGUNTAS_CENA = ['Onde a cena acontece?', 'Quem participa?', 'O que a personagem deseja agora?', 'Qual obstáculo aparece?', 'O que acontece?', 'O que muda depois dela?'];

/** Ideia da caixa de entrada: livroId null = ideia solta (ainda sem livro). */
export interface Ideia extends ComDatas {
  id: string;
  livroId: string | null;
  texto: string;
  tags: string[];
  arquivada: boolean;
  criadoEm: number;
}

export interface Rascunho extends ComDatas {
  id: string;
  livroId: string;
  titulo: string;
  conteudo: Doc | null;
  tags: string[];
  /** Capítulo ligado (opcional: pode ficar sem para sempre). */
  capituloId: string | null;
  palavras: number;
  criadoEm: number;
  editadoEm: number;
}

export type TipoFicha = 'personagem' | 'local' | 'clima' | 'objeto' | 'evento';
export const TIPOS_FICHA: readonly TipoFicha[] = ['personagem', 'local', 'clima', 'objeto', 'evento'];
/** Quando o evento acontece em relação à história (a data ou o momento é texto livre, em campos.quando). */
export type Fase = 'antes' | 'durante' | 'depois';
export const FASES: { v: Fase; l: string; titulo: string }[] = [
  { v: 'antes', l: 'Antes', titulo: 'Antes da história' },
  { v: 'durante', l: 'Durante', titulo: 'Durante a história' },
  { v: 'depois', l: 'Depois', titulo: 'Depois da história' },
];
/** Ficha do universo do livro. As seções e os nomes dos campos ficam em fichas.ts. */
export interface Ficha extends ComDatas {
  id: string;
  livroId: string;
  tipo: TipoFicha;
  nome: string;
  /** Função do personagem ou categoria dos outros tipos. */
  categoria: string;
  /** Local inventado (não existe no mundo real). */
  ficticio: boolean;
  /** Local que contém este (só locais) ou null. */
  dentroDe: string | null;
  /** Só vale nos eventos. */
  fase: Fase;
  /** Posição na lista de eventos, dentro da fase (nos outros tipos fica 0). */
  ordem: number;
  /** Descrição curta, a que aparece na lista. */
  resumo: string;
  campos: Record<string, string>;
  /** Cor do quadrinho com a inicial (índice em CORES_FICHA). */
  cor: number;
  /** Imagem no lugar da inicial (id em Dados.imagens) ou null. */
  foto: string | null;
  arquivada: boolean;
  /** Na lixeira desde (ms) ou null. */
  excluidoEm: number | null;
  criadoEm: number;
  editadoEm: number;
}

export type TipoRelacao = 'familia' | 'amizade' | 'amor' | 'rivalidade' | 'inimizade' | 'trabalho' | 'alianca' | 'outra';
export const TIPOS_RELACAO: { v: TipoRelacao; l: string; tom: 'verde' | 'azul' | 'rosa' | 'vermelho' | 'cinza' | 'violeta' }[] = [
  { v: 'familia', l: 'Família', tom: 'verde' },
  { v: 'amizade', l: 'Amizade', tom: 'azul' },
  { v: 'amor', l: 'Amor', tom: 'rosa' },
  { v: 'rivalidade', l: 'Rivalidade', tom: 'vermelho' },
  { v: 'inimizade', l: 'Inimizade', tom: 'vermelho' },
  { v: 'trabalho', l: 'Trabalho', tom: 'cinza' },
  { v: 'alianca', l: 'Aliança', tom: 'violeta' },
  { v: 'outra', l: 'Outra', tom: 'cinza' },
];
/** Relação entre dois personagens do mesmo livro. É uma só e aparece nas duas fichas. */
export interface Relacao extends ComDatas {
  id: string;
  livroId: string;
  deId: string;
  paraId: string;
  tipo: TipoRelacao;
  descricao: string;
  criadoEm: number;
  editadoEm: number;
}
/** "Ligado a": duas fichas quaisquer do mesmo livro, sem lado certo. */
export interface Ligacao extends ComDatas {
  id: string;
  livroId: string;
  aId: string;
  bId: string;
}

export type CategoriaImagem = 'personagem' | 'local' | 'paisagem' | 'construcao' | 'vestimenta' | 'objeto' | 'referencia' | 'outra';
export const CATEGORIAS_IMAGEM: { v: CategoriaImagem; l: string }[] = [
  { v: 'personagem', l: 'Personagens' },
  { v: 'local', l: 'Locais' },
  { v: 'paisagem', l: 'Paisagens' },
  { v: 'construcao', l: 'Construções' },
  { v: 'vestimenta', l: 'Vestimentas' },
  { v: 'objeto', l: 'Objetos' },
  { v: 'referencia', l: 'Referências' },
  { v: 'outra', l: 'Outras' },
];
/** Imagem da galeria do livro. Aqui ficam só as informações: o arquivo mora à parte (arquivos.ts), para salvar o texto continuar leve. */
export interface Imagem extends ComDatas {
  id: string;
  livroId: string;
  /** Id do arquivo guardado. O arquivo nunca muda: trocar a imagem cria outro, e um livro duplicado usa o mesmo sem ocupar mais espaço. */
  arquivo: string;
  titulo: string;
  categoria: CategoriaImagem;
  descricao: string;
  tags: string[];
  largura: number;
  altura: number;
  /** Tamanho do arquivo guardado. */
  bytes: number;
  /** "Ligada a". */
  fichas: string[];
  capitulos: string[];
  cenas: string[];
  /** Na lixeira desde (ms) ou null. */
  excluidoEm: number | null;
  criadoEm: number;
  editadoEm: number;
}

/* ---------- Comunidade de exemplo (F12x): tudo fica só neste aparelho ---------- */

export type Classe = 'livre' | '12' | '14' | '16' | '18';
/** `idade`: a partir de quantos anos. */
export const CLASSES: { v: Classe; l: string; idade: number }[] = [
  { v: 'livre', l: 'Livre', idade: 0 },
  { v: '12', l: '12+', idade: 12 },
  { v: '14', l: '14+', idade: 14 },
  { v: '16', l: '16+', idade: 16 },
  { v: '18', l: '18+', idade: 18 },
];
export const AVISOS = ['Luto', 'Violência', 'Autolesão', 'Conteúdo sexual', 'Drogas'];

/** Cópia de um capítulo, do jeito que estava ao publicar. O `id` é o do capítulo de origem. */
export interface CapPublicado {
  id: string;
  /** Número no livro ao publicar; 0 = sem número (um prólogo). */
  n: number;
  titulo: string;
  /** Sem ligação com as fichas: os nomes citados viram texto comum. */
  conteudo: Doc | null;
  palavras: number;
  caracteres: number;
  publicadoEm: number;
}
/** Livro publicado. O `id` é o do livro de origem. */
export interface Publicacao {
  id: string;
  titulo: string;
  generos: string[];
  sinopse: string;
  capa: number;
  capaImg: string | null;
  classe: Classe;
  avisos: string[];
  /** Selo "Feito com IA". */
  ia: boolean;
  concluido: boolean;
  caps: CapPublicado[];
}
export type FontePrevia = 'literaria' | 'manuscrita' | 'simples';
/** Prévia do feed: um trecho por cima da capa, que leva a um capítulo publicado (`cap`) ou ao livro (null). */
export interface Previa { id: string; livroId: string; cap: string | null; texto: string; fonte: FontePrevia; criadoEm: number }
/** Leitura de um livro da comunidade. `lidos`: capítulos que chegaram ao fim; `em`: última vez. */
export interface LendoPublicado extends Lendo { lidos: string[]; em: number }
export type QuemVe = 'todos' | 'seguidores' | 'ninguem';

export interface Comunidade {
  /** Data de nascimento (AAAA-MM-DD). Vazia: ainda não entrou. */
  nascimento: string;
  nome: string;
  bio: string;
  /** Ids de prévias. */
  curtidas: string[];
  /** Ids de livros e de prévias. */
  salvos: string[];
  /** Ids de autores. */
  seguindo: string[];
  bloqueados: string[];
  /** Livro da comunidade → leitura. */
  lendo: Record<string, LendoPublicado>;
  publicacoes: Publicacao[];
  previas: Previa[];
  quemVe: QuemVe;
  mostrarSeguindo: boolean;
  /** Mostrar conteúdo 18+ (só vale para adultos). */
  adulto: boolean;
}
export const COMUNIDADE_PADRAO: Comunidade = { nascimento: '', nome: '', bio: '', curtidas: [], salvos: [], seguindo: [], bloqueados: [], lendo: {}, publicacoes: [], previas: [], quemVe: 'todos', mostrarSeguindo: true, adulto: false };

export const TAGS_PADRAO = ['Cocriação IA', 'Diálogo', 'Cena', 'Reviravolta', 'Personagem', 'Lugar', 'Frase'];

export interface Ajustes {
  barraRecolhe: boolean;
  tema: Tema;
  /** Vidro fosco nas barras e nos menus; desligado, fundo sólido. */
  vidro: boolean;
  leitura: Leitura;
  /** Tutoriais já vistos e cartões dispensados (ids em tutoriais.ts). */
  tutoriaisVistos: string[];
  tutoriaisDispensados: string[];
}

export interface Dados {
  versao: 1;
  /** Quando foi gravado pela última vez (para escolher a cópia mais nova ao abrir). */
  salvoEm: number;
  livros: Livro[];
  capitulos: Capitulo[];
  cenas: Cena[];
  versoes: Versao[];
  ideias: Ideia[];
  rascunhos: Rascunho[];
  fichas: Ficha[];
  relacoes: Relacao[];
  ligacoes: Ligacao[];
  imagens: Imagem[];
  excluidos: Excluido[];
  comunidade: Comunidade;
  ajustes: Ajustes;
}

export const AJUSTES_PADRAO: Ajustes = { barraRecolhe: true, tema: 'escuro', vidro: true, leitura: LEITURA_PADRAO, tutoriaisVistos: [], tutoriaisDispensados: [] };

const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
/** Lista de ids sem repetir. */
const lista = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const oneOf = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (ok.includes(v as T) ? (v as T) : d);

function normalizeEstrutura(v: unknown): Record<string, string[]> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Record<string, string[]> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) if (Array.isArray(x)) out[k] = x.filter((i): i is string => typeof i === 'string');
  return out;
}

/** Campos de texto livre: só fica o que é texto. */
function normalizeCampos(v: unknown): Record<string, string> {
  return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string')) : {};
}

function normalizeAparencia(v: unknown): Aparencia {
  const a = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  return {
    fonte: oneOf(a.fonte, ['literaria', 'simples'] as const, APARENCIA_PADRAO.fonte),
    tamanho: Math.min(24, Math.max(13, num(a.tamanho, APARENCIA_PADRAO.tamanho))),
    pagina: oneOf(a.pagina, ['papel', 'branca', 'preta'] as const, APARENCIA_PADRAO.pagina),
  };
}

function normalizeLeitura(v: unknown): Leitura {
  const a = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  return {
    ...normalizeAparencia(v),
    margem: oneOf(a.margem, ['estreita', 'media', 'larga'] as const, LEITURA_PADRAO.margem),
    linhas: oneOf(a.linhas, ['junto', 'normal', 'solto'] as const, LEITURA_PADRAO.linhas),
    justificado: a.justificado !== false,
    virada: oneOf(a.virada, ['folhear', 'deslizar', 'nenhuma'] as const, LEITURA_PADRAO.virada),
  };
}

function normalizeLendo(v: unknown): Lendo {
  const l = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  const ponto = (x: unknown): Ponto[] => {
    const p = x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
    return str(p.cap) ? [{ cap: str(p.cap), pos: Math.max(0, Math.floor(num(p.pos, 0))), trecho: str(p.trecho) }] : [];
  };
  const o = ponto(l.onde)[0], { ate, de } = (l.onde ?? {}) as Record<string, unknown>;
  const conta = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;
  return { onde: o ? { ...o, ...(conta(ate) && conta(de) ? { ate, de } : {}) } : null, marcas: Array.isArray(l.marcas) ? l.marcas.flatMap(ponto) : [] };
}

/** Datas guardadas. Registro de antes da v0.19.0 não tem: vale `tudo` e fica 0 no que mudava sem deixar data (`semData`). A Lixeira sempre teve a dela. */
function lerDatas(r: Record<string, unknown>, tudo: number, ...semData: string[]): Datas {
  const m = objeto(r.mudou);
  if (typeof m.tudo === 'number') return Object.fromEntries(Object.entries(m).filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1])));
  return { tudo, ...Object.fromEntries(semData.map((k) => [k, 0])), ...(semData.includes('excluidoEm') ? { excluidoEm: num(r.excluidoEm, 0) } : {}) };
}

function normalizeExcluidos(v: unknown): Excluido[] {
  const out = new Map<string, Excluido>();
  for (const x of Array.isArray(v) ? v : []) {
    const e = objeto(x), id = str(e.id), em = num(e.em, 0), tabela = TABELAS.find((t) => t === e.tabela);
    if (tabela && id && em > (out.get(id)?.em ?? 0)) out.set(id, { tabela, id, livroId: str(e.livroId) || null, em });
  }
  return [...out.values()];
}

const objeto = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const semRepetir = <T extends { id: string }>(xs: T[]) => [...new Map(xs.map((x) => [x.id, x])).values()];

function normalizeComunidade(v: unknown, agora: number): Comunidade {
  const c = objeto(v), p = COMUNIDADE_PADRAO, cada = (x: unknown) => (Array.isArray(x) ? x.map(objeto) : []);
  const inteiro = (x: unknown) => Math.max(0, Math.floor(num(x, 0)));
  const caps = (x: unknown): CapPublicado[] => cada(x).flatMap((i) => (str(i.id) ? [{ id: str(i.id), n: inteiro(i.n), titulo: str(i.titulo), conteudo: normalizeDoc(i.conteudo), palavras: inteiro(i.palavras), caracteres: inteiro(i.caracteres), publicadoEm: num(i.publicadoEm, agora) }] : []));
  return {
    nascimento: /^\d{4}-\d{2}-\d{2}$/.test(str(c.nascimento)) ? str(c.nascimento) : p.nascimento,
    nome: str(c.nome),
    bio: str(c.bio),
    curtidas: lista(c.curtidas),
    salvos: lista(c.salvos),
    seguindo: lista(c.seguindo),
    bloqueados: lista(c.bloqueados),
    lendo: Object.fromEntries(Object.entries(objeto(c.lendo)).map(([id, l]) => [id, { ...normalizeLendo(l), lidos: lista(objeto(l).lidos), em: num(objeto(l).em, 0) }])),
    publicacoes: semRepetir(cada(c.publicacoes).flatMap((i): Publicacao[] => (str(i.id) ? [{
      id: str(i.id),
      titulo: str(i.titulo).trim() || 'Sem título',
      generos: lista(i.generos),
      sinopse: str(i.sinopse),
      capa: Math.min(CAPAS.length - 1, inteiro(i.capa)),
      capaImg: typeof i.capaImg === 'string' && i.capaImg.startsWith('data:image/') ? i.capaImg : null,
      // sem classificação que se entenda, vale a mais fechada
      classe: oneOf(i.classe, CLASSES.map((x) => x.v), '18'),
      avisos: lista(i.avisos),
      ia: i.ia === true,
      concluido: i.concluido === true,
      caps: semRepetir(caps(i.caps)),
    }] : []))),
    previas: semRepetir(cada(c.previas).flatMap((i): Previa[] => (str(i.id) && str(i.livroId) && str(i.texto).trim() ? [{ id: str(i.id), livroId: str(i.livroId), cap: str(i.cap) || null, texto: str(i.texto), fonte: oneOf(i.fonte, ['literaria', 'manuscrita', 'simples'] as const, 'literaria'), criadoEm: num(i.criadoEm, agora) }] : []))),
    quemVe: oneOf(c.quemVe, ['todos', 'seguidores', 'ninguem'] as const, p.quemVe),
    mostrarSeguindo: c.mostrarSeguindo !== false,
    adulto: c.adulto === true,
  };
}

export function normalizeLivro(raw: unknown, agora = Date.now()): Livro | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = str(r.id);
  if (!id) return null;
  const criadoEm = num(r.criadoEm, agora);
  return {
    id,
    titulo: str(r.titulo).trim() || 'Sem título',
    generos: Array.isArray(r.generos) ? r.generos.filter((g): g is string => typeof g === 'string') : [],
    descricao: str(r.descricao),
    capa: Math.min(CAPAS.length - 1, Math.max(0, Math.floor(num(r.capa, 0)))),
    capaImg: typeof r.capaImg === 'string' && r.capaImg.startsWith('data:image/') ? r.capaImg : null,
    situacao: oneOf(r.situacao, SITUACOES.map((s) => s.v), 'planejamento'),
    roteiro: oneOf(r.roteiro, ROTEIROS.map((s) => s.v), 'livre'),
    aparencia: normalizeAparencia(r.aparencia),
    estrutura: normalizeEstrutura(r.estrutura),
    guia: normalizeCampos(r.guia),
    lendo: normalizeLendo(r.lendo),
    referencia: str(r.referencia) || null,
    arquivado: r.arquivado === true,
    excluidoEm: typeof r.excluidoEm === 'number' ? r.excluidoEm : null,
    criadoEm,
    editadoEm: num(r.editadoEm, criadoEm),
    mudou: lerDatas(r, num(r.editadoEm, criadoEm), 'lendo.onde', 'lendo.marcas', 'aparencia', 'referencia', 'excluidoEm'),
  };
}

function normalizeDoc(v: unknown): Doc | null {
  return v && typeof v === 'object' && (v as Doc).type === 'doc' ? (v as Doc) : null;
}

export function normalizeCapitulo(raw: unknown, agora = Date.now()): Capitulo | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = str(r.id), livroId = str(r.livroId);
  if (!id || !livroId) return null;
  const criadoEm = num(r.criadoEm, agora);
  return {
    id,
    livroId,
    ordem: num(r.ordem, 0),
    titulo: str(r.titulo),
    situacao: oneOf(r.situacao, SITUACOES_CAP.map((s) => s.v), 'escrita'),
    conteudo: normalizeDoc(r.conteudo),
    palavras: Math.max(0, Math.floor(num(r.palavras, 0))),
    caracteres: Math.max(0, Math.floor(num(r.caracteres, 0))),
    trecho: str(r.trecho),
    resumo: str(r.resumo),
    objetivo: str(r.objetivo),
    fichas: lista(r.fichas),
    arquivado: r.arquivado === true,
    excluidoEm: typeof r.excluidoEm === 'number' ? r.excluidoEm : null,
    criadoEm,
    editadoEm: num(r.editadoEm, criadoEm),
    mudou: lerDatas(r, num(r.editadoEm, criadoEm), 'ordem', 'excluidoEm'),
  };
}

export function normalize(raw: unknown, agora = Date.now()): Dados {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const a = r.ajustes && typeof r.ajustes === 'object' ? (r.ajustes as Record<string, unknown>) : {};
  const vistos = new Set<string>();
  const livros = (Array.isArray(r.livros) ? r.livros : [])
    .map((l) => normalizeLivro(l, agora))
    .filter((l): l is Livro => !!l && !vistos.has(l.id) && !!vistos.add(l.id));
  const vistosCap = new Set<string>();
  const ids = new Set(livros.map((l) => l.id));
  const capitulos = (Array.isArray(r.capitulos) ? r.capitulos : [])
    .map((c) => normalizeCapitulo(c, agora))
    .filter((c): c is Capitulo => !!c && ids.has(c.livroId) && !vistosCap.has(c.id) && !!vistosCap.add(c.id));
  const capIds = new Set(capitulos.map((c) => c.id));
  const versoes = (Array.isArray(r.versoes) ? r.versoes : []).filter((v): v is Versao => {
    const x = v as Versao;
    return !!x && typeof x === 'object' && typeof x.id === 'string' && capIds.has(x.capId) && typeof x.quando === 'number' && normalizeDoc(x.conteudo) !== null;
  }).map((v) => ({ ...v, nome: str(v.nome), palavras: num(v.palavras, 0), livroId: str(v.livroId) }));
  const tags = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((t): t is string => typeof t === 'string' && !!t.trim()))] : []);
  const ideias: Ideia[] = (Array.isArray(r.ideias) ? r.ideias : []).flatMap((x) => {
    const i = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
    if (!i || !str(i.id) || !str(i.texto).trim()) return [];
    const livroId = typeof i.livroId === 'string' && ids.has(i.livroId) ? i.livroId : null;
    if (i.livroId && !livroId) return [];
    return [{ id: str(i.id), livroId, texto: str(i.texto), tags: tags(i.tags), arquivada: i.arquivada === true, criadoEm: num(i.criadoEm, agora), mudou: lerDatas(i, num(i.criadoEm, agora)) }];
  });
  const rascunhos: Rascunho[] = (Array.isArray(r.rascunhos) ? r.rascunhos : []).flatMap((x) => {
    const i = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
    if (!i || !str(i.id) || !ids.has(str(i.livroId))) return [];
    const criadoEm = num(i.criadoEm, agora);
    const capituloId = typeof i.capituloId === 'string' && capitulos.some((c) => c.id === i.capituloId && c.livroId === i.livroId) ? i.capituloId : null;
    return [{ id: str(i.id), livroId: str(i.livroId), titulo: str(i.titulo), conteudo: normalizeDoc(i.conteudo), tags: tags(i.tags), capituloId, palavras: Math.max(0, num(i.palavras, 0)), criadoEm, editadoEm: num(i.editadoEm, criadoEm), mudou: lerDatas(i, num(i.editadoEm, criadoEm), 'capituloId') }];
  });
  const cenas: Cena[] = (Array.isArray(r.cenas) ? r.cenas : []).flatMap((x) => {
    const i = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
    if (!i || !str(i.id) || !capIds.has(str(i.capituloId))) return [];
    const cap = capitulos.find((c) => c.id === i.capituloId)!;
    const criadoEm = num(i.criadoEm, agora);
    const pg = Array.isArray(i.perguntas) ? i.perguntas : [];
    return [{ id: str(i.id), livroId: cap.livroId, capituloId: cap.id, ordem: num(i.ordem, 0), titulo: str(i.titulo), momento: str(i.momento), clima: str(i.clima), resumo: str(i.resumo), fichas: lista(i.fichas), perguntas: PERGUNTAS_CENA.map((_, k) => str(pg[k])), mostrarModelo: i.mostrarModelo !== false, criadoEm, editadoEm: num(i.editadoEm, criadoEm), mudou: lerDatas(i, num(i.editadoEm, criadoEm), 'ordem') }];
  });
  const vistosFicha = new Set<string>();
  const lidas: Ficha[] = (Array.isArray(r.fichas) ? r.fichas : []).flatMap((x) => {
    const i = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
    const tipo = TIPOS_FICHA.find((t) => t === i?.tipo);
    if (!i || !tipo || !str(i.id) || !ids.has(str(i.livroId)) || vistosFicha.has(str(i.id))) return [];
    vistosFicha.add(str(i.id));
    const criadoEm = num(i.criadoEm, agora);
    return [{ id: str(i.id), livroId: str(i.livroId), tipo, nome: str(i.nome), categoria: str(i.categoria), ficticio: i.ficticio === true, dentroDe: typeof i.dentroDe === 'string' ? i.dentroDe : null, fase: oneOf(i.fase, FASES.map((x) => x.v), 'durante'), ordem: num(i.ordem, 0), resumo: str(i.resumo), campos: normalizeCampos(i.campos), cor: Math.max(0, Math.floor(num(i.cor, 0))), foto: str(i.foto) || null, arquivada: i.arquivada === true, excluidoEm: typeof i.excluidoEm === 'number' ? i.excluidoEm : null, criadoEm, editadoEm: num(i.editadoEm, criadoEm), mudou: lerDatas(i, num(i.editadoEm, criadoEm), 'ordem', 'excluidoEm') }];
  });
  // "fica dentro de" só vale para um local do mesmo livro
  const fichas = lidas.map((f) => (f.dentroDe && !(f.tipo === 'local' && lidas.some((p) => p.id === f.dentroDe && p.id !== f.id && p.tipo === 'local' && p.livroId === f.livroId)) ? { ...f, dentroDe: null } : f));
  // relações e ligações só valem entre fichas diferentes do mesmo livro (as da lixeira contam: podem voltar)
  const porId = new Map(fichas.map((f) => [f.id, f]));
  const par = (x: unknown, y: unknown): [Ficha, Ficha] | null => {
    const p = porId.get(str(x)), q = porId.get(str(y));
    return p && q && p !== q && p.livroId === q.livroId ? [p, q] : null;
  };
  const vistosRel = new Set<string>();
  const relacoes: Relacao[] = (Array.isArray(r.relacoes) ? r.relacoes : []).flatMap((x) => {
    const i = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
    const p = i && par(i.deId, i.paraId);
    if (!i || !p || !str(i.id) || vistosRel.has(str(i.id)) || p.some((f) => f.tipo !== 'personagem')) return [];
    vistosRel.add(str(i.id));
    const criadoEm = num(i.criadoEm, agora);
    return [{ id: str(i.id), livroId: p[0].livroId, deId: p[0].id, paraId: p[1].id, tipo: oneOf(i.tipo, TIPOS_RELACAO.map((t) => t.v), 'outra'), descricao: str(i.descricao), criadoEm, editadoEm: num(i.editadoEm, criadoEm), mudou: lerDatas(i, num(i.editadoEm, criadoEm)) }];
  });
  const vistosLig = new Set<string>();
  const ligacoes: Ligacao[] = (Array.isArray(r.ligacoes) ? r.ligacoes : []).flatMap((x) => {
    const i = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
    const p = i && par(i.aId, i.bId);
    if (!i || !p || !str(i.id)) return [];
    const chave = JSON.stringify([p[0].id, p[1].id].sort());
    if (vistosLig.has(chave)) return [];
    vistosLig.add(chave);
    return [{ id: str(i.id), livroId: p[0].livroId, aId: p[0].id, bId: p[1].id, mudou: lerDatas(i, 0) }];
  });
  const vistosImg = new Set<string>();
  const imagens: Imagem[] = (Array.isArray(r.imagens) ? r.imagens : []).flatMap((x) => {
    const i = x && typeof x === 'object' ? (x as Record<string, unknown>) : null;
    if (!i || !str(i.id) || !str(i.arquivo) || !ids.has(str(i.livroId)) || vistosImg.has(str(i.id))) return [];
    vistosImg.add(str(i.id));
    const criadoEm = num(i.criadoEm, agora), tamanho = (v: unknown) => Math.max(0, Math.floor(num(v, 0)));
    return [{ id: str(i.id), livroId: str(i.livroId), arquivo: str(i.arquivo), titulo: str(i.titulo), categoria: oneOf(i.categoria, CATEGORIAS_IMAGEM.map((c) => c.v), 'outra'), descricao: str(i.descricao), tags: tags(i.tags), largura: tamanho(i.largura), altura: tamanho(i.altura), bytes: tamanho(i.bytes), fichas: lista(i.fichas), capitulos: lista(i.capitulos), cenas: lista(i.cenas), excluidoEm: typeof i.excluidoEm === 'number' ? i.excluidoEm : null, criadoEm, editadoEm: num(i.editadoEm, criadoEm), mudou: lerDatas(i, num(i.editadoEm, criadoEm), 'fichas', 'capitulos', 'cenas', 'excluidoEm') }];
  });
  // fichas citadas no texto ou ligadas a capítulos e cenas: só as do mesmo livro (as da lixeira contam); a que não existe vira texto comum
  const porLivro = new Map<string, Map<string, Ficha>>(livros.map((l) => [l.id, new Map()]));
  for (const f of fichas) porLivro.get(f.livroId)!.set(f.id, f);
  const de = (livroId: string): MapaFichas => porLivro.get(livroId)!;
  const livroDoCap = new Map(capitulos.map((c) => [c.id, c.livroId]));
  // o mesmo com as imagens postas no texto; a que não existe sai dele
  const livroDaImagem = new Map(imagens.map((i) => [i.id, i.livroId]));
  const texto = <T extends Doc | null>(doc: T, livroId: string): T => conferirImagens(conferirRefs(doc, de(livroId)), (id) => livroDaImagem.get(id) === livroId);
  return arrumarComunidade(arrumarImagens({
    versao: 1,
    salvoEm: num(r.salvoEm, 0),
    livros,
    capitulos: capitulos.map((c) => ({ ...c, conteudo: texto(c.conteudo, c.livroId), fichas: c.fichas.filter((id) => de(c.livroId).has(id)) })),
    cenas: cenas.map((s) => ({ ...s, fichas: s.fichas.filter((id) => de(s.livroId).has(id)) })),
    versoes: versoes.map((v) => ({ ...v, conteudo: texto(v.conteudo, livroDoCap.get(v.capId)!) })),
    ideias,
    rascunhos: rascunhos.map((x) => ({ ...x, conteudo: texto(x.conteudo, x.livroId) })),
    fichas,
    relacoes,
    ligacoes,
    imagens,
    excluidos: normalizeExcluidos(r.excluidos),
    comunidade: normalizeComunidade(r.comunidade, agora),
    ajustes: {
      barraRecolhe: typeof a.barraRecolhe === 'boolean' ? a.barraRecolhe : AJUSTES_PADRAO.barraRecolhe,
      tema: oneOf(a.tema, ['escuro', 'claro', 'sistema'] as const, AJUSTES_PADRAO.tema),
      vidro: typeof a.vidro === 'boolean' ? a.vidro : AJUSTES_PADRAO.vidro,
      leitura: normalizeLeitura(a.leitura),
      tutoriaisVistos: lista(a.tutoriaisVistos),
      tutoriaisDispensados: lista(a.tutoriaisDispensados),
    },
  }));
}
