/** Fichas do livro (personagens, locais, climas, objetos, eventos): seções, listas, lixeira e caminho dos locais. Sem tela, sem banco. */
import { FASES, type Fase, type Ficha, type TipoFicha } from './data.ts';
import { DIAS_LIXEIRA, semAcento } from './livros.ts';

export type AreaFicha = 'personagens' | 'locais' | 'climas' | 'objetos' | 'eventos';
/** Na ordem das abas e do menu "/". */
export const TIPOS: { v: TipoFicha; area: AreaFicha; l: string; pl: string; novo: string; rotulo: string }[] = [
  { v: 'personagem', area: 'personagens', l: 'Personagem', pl: 'Personagens', novo: 'Novo personagem', rotulo: 'Função' },
  { v: 'local', area: 'locais', l: 'Local', pl: 'Locais', novo: 'Novo local', rotulo: 'Categoria' },
  { v: 'clima', area: 'climas', l: 'Clima', pl: 'Climas', novo: 'Novo clima', rotulo: 'Categoria' },
  { v: 'objeto', area: 'objetos', l: 'Objeto', pl: 'Objetos', novo: 'Novo objeto', rotulo: 'Categoria' },
  { v: 'evento', area: 'eventos', l: 'Evento', pl: 'Eventos', novo: 'Novo evento', rotulo: 'Categoria' },
];
export const tipoInfo = (t: TipoFicha) => TIPOS.find((x) => x.v === t)!;
export const tipoDaArea = (area: string): TipoFicha | null => TIPOS.find((x) => x.area === area)?.v ?? null;

/** Função do personagem ou categoria dos outros tipos. `pl` é o nome no filtro. */
export const CATEGORIAS: Record<TipoFicha, { v: string; l: string; pl: string }[]> = {
  personagem: [
    { v: 'protagonista', l: 'Protagonista', pl: 'Principais' },
    { v: 'antagonista', l: 'Antagonista', pl: 'Principais' },
    { v: 'coadjuvante', l: 'Coadjuvante', pl: 'Principais' },
    { v: 'secundario', l: 'Secundário', pl: 'Secundários' },
    { v: 'participacao', l: 'Participação', pl: 'Participações' },
  ],
  local: [
    { v: 'local', l: 'Local', pl: 'Locais' },
    { v: 'pais', l: 'País', pl: 'Países' },
    { v: 'regiao', l: 'Região', pl: 'Regiões' },
    { v: 'cidade', l: 'Cidade', pl: 'Cidades' },
    { v: 'bairro', l: 'Bairro', pl: 'Bairros' },
    { v: 'edificacao', l: 'Edificação', pl: 'Edificações' },
    { v: 'residencia', l: 'Residência', pl: 'Residências' },
    { v: 'estabelecimento', l: 'Estabelecimento', pl: 'Estabelecimentos' },
    { v: 'ambiente', l: 'Ambiente', pl: 'Ambientes' },
  ],
  clima: [
    { v: 'clima', l: 'Clima', pl: 'Climas' },
    { v: 'estacao', l: 'Estação', pl: 'Estações' },
    { v: 'condicao', l: 'Condição', pl: 'Condições' },
    { v: 'atmosfera', l: 'Atmosfera', pl: 'Atmosferas' },
  ],
  objeto: [
    { v: 'objeto', l: 'Objeto', pl: 'Objetos' },
    { v: 'documento', l: 'Documento', pl: 'Documentos' },
    { v: 'arma', l: 'Arma', pl: 'Armas' },
    { v: 'joia', l: 'Joia', pl: 'Joias' },
    { v: 'vestimenta', l: 'Vestimenta', pl: 'Vestimentas' },
    { v: 'ferramenta', l: 'Ferramenta', pl: 'Ferramentas' },
    { v: 'veiculo', l: 'Veículo', pl: 'Veículos' },
    { v: 'reliquia', l: 'Relíquia', pl: 'Relíquias' },
  ],
  evento: [
    { v: 'acontecimento', l: 'Acontecimento', pl: 'Acontecimentos' },
    { v: 'encontro', l: 'Encontro', pl: 'Encontros' },
    { v: 'conflito', l: 'Conflito', pl: 'Conflitos' },
    { v: 'descoberta', l: 'Descoberta', pl: 'Descobertas' },
    { v: 'perda', l: 'Perda', pl: 'Perdas' },
    { v: 'celebracao', l: 'Celebração', pl: 'Celebrações' },
    { v: 'desastre', l: 'Desastre', pl: 'Desastres' },
    { v: 'historico', l: 'Fato histórico', pl: 'Fatos históricos' },
  ],
};
export const GRUPOS = ['Principais', 'Secundários', 'Participações'];
const categoriaPadrao: Record<TipoFicha, string> = { personagem: 'secundario', local: 'local', clima: 'clima', objeto: 'objeto', evento: 'acontecimento' };
export const categoria = (f: Pick<Ficha, 'tipo' | 'categoria'>) =>
  CATEGORIAS[f.tipo].find((c) => c.v === f.categoria) ?? CATEGORIAS[f.tipo].find((c) => c.v === categoriaPadrao[f.tipo])!;

/** Cores do quadrinho com a inicial (para a ficha sem foto). */
export const CORES_FICHA = ['#8a5a1e', '#1f6b5b', '#5d2f6b', '#2d5566', '#6b4a2a', '#3d4f7a', '#6b2e3f', '#4b5d33'];

/** Campo de texto livre: [chave gravada, nome na tela, ícone (perguntas sensoriais do local; causa e consequência do evento)]. A chave nunca muda. */
export type CampoFicha = [chave: string, nome: string, icone?: string];
export interface Secao { k: string; t: string; campos: CampoFicha[] }

export const SECOES: Record<TipoFicha, Secao[]> = {
  personagem: [
    { k: 'bas', t: 'Informações básicas', campos: [['nomeCompleto', 'Nome completo'], ['apelidos', 'Apelidos'], ['idade', 'Idade'], ['nascimento', 'Nascimento'], ['ocupacao', 'Ocupação'], ['sexo', 'Sexo']] },
    { k: 'fis', t: 'Características físicas', campos: [['aparencia', 'Aparência'], ['cabelo', 'Cabelo'], ['olhos', 'Olhos'], ['altura', 'Altura'], ['marcas', 'Marcas'], ['roupas', 'Roupas']] },
    { k: 'per', t: 'Personalidade', campos: [['temperamento', 'Temperamento'], ['qualidades', 'Qualidades'], ['defeitos', 'Defeitos'], ['medos', 'Medos'], ['desejos', 'Desejos'], ['motivacoes', 'Motivações'], ['crencas', 'Crenças'], ['valores', 'Valores'], ['contradicoes', 'Contradições']] },
    { k: 'dev', t: 'Desenvolvimento narrativo', campos: [['historia', 'História anterior'], ['objetivo', 'Objetivo'], ['conflitoInterno', 'Conflito interno'], ['conflitoExterno', 'Conflito externo'], ['segredos', 'Segredos'], ['aoLongo', 'Ao longo do livro'], ['destino', 'Destino planejado']] },
    { k: 'com', t: 'Comunicação', campos: [['fala', 'Forma de falar'], ['vocabulario', 'Vocabulário'], ['bordoes', 'Bordões'], ['maneirismos', 'Maneirismos'], ['tomVoz', 'Tom de voz']] },
  ],
  local: [
    { k: 'sen', t: 'Como é estar lá', campos: [['ve', 'O que se vê', '👁'], ['sons', 'Sons', '👂'], ['cheiros', 'Cheiros', '👃'], ['temperatura', 'Temperatura', '🌡'], ['sensacao', 'Sensação', '✦']] },
    { k: 'his', t: 'História, arquitetura e cultura', campos: [['historia', 'História'], ['arquitetura', 'Arquitetura'], ['geografia', 'Geografia'], ['cultura', 'Cultura'], ['importancia', 'Importância']] },
  ],
  clima: [
    { k: 'cli', t: 'Clima (o tempo)', campos: [['tipo', 'Tipo'], ['estacao', 'Estação'], ['quando', 'Quando'], ['temperatura', 'Temperatura'], ['onde', 'Onde ocorre']] },
    { k: 'atm', t: 'Atmosfera (o sentimento)', campos: [['emocao', 'Emoção'], ['ritmo', 'Ritmo da cena'], ['palavras', 'Palavras-chave'], ['contraste', 'Contraste']] },
  ],
  objeto: [
    { k: 'com', t: 'Como é', campos: [['aparencia', 'Aparência'], ['material', 'Material'], ['tamanho', 'Tamanho'], ['marcas', 'Marcas']] },
    { k: 'pap', t: 'Papel no livro', campos: [['comQuem', 'Com quem está'], ['serve', 'Para que serve'], ['importancia', 'Por que importa'], ['esconde', 'O que esconde'], ['destino', 'Destino']] },
    { k: 'his', t: 'História do objeto', campos: [['origem', 'Origem'], ['quemFez', 'Quem fez'], ['deQuem', 'De quem foi']] },
  ],
  evento: [
    { k: 'qua', t: 'Quando', campos: [['quando', 'Quando']] },
    { k: 'cau', t: 'Causa e consequência', campos: [['causa', 'O que leva a isso', '←'], ['acontece', 'O que acontece', '●'], ['depois', 'O que muda depois', '→']] },
    { k: 'sab', t: 'O que se sabe', campos: [['verdade', 'Quem sabe a verdade'], ['contam', 'O que contam'], ['escondem', 'O que escondem'], ['marcas', 'Marcas que deixou']] },
  ],
};

/** Perguntas para pensar (opcionais), mostradas de 3 em 3. */
export const PERGUNTAS: Partial<Record<TipoFicha, string[]>> = {
  personagem: [
    'O que deseja? E o que realmente precisa?',
    'Qual é a maior contradição?',
    'Que acontecimento poderia transformar tudo?',
    'O que mais teme perder?',
    'O que está no caminho?',
    'O que esconde dos outros?',
    'O que faz esta pessoa perder a calma?',
    'Quem conhece esta pessoa de verdade?',
    'Como estará no fim do livro?',
  ],
  objeto: [
    'O que muda na história se ele sumir?',
    'Quem daria tudo para ter este objeto?',
    'O que ele lembra a quem o segura?',
    'Quem não pode saber que ele existe?',
    'Em que mãos ele termina o livro?',
    'Que detalhe só ele tem?',
  ],
  evento: [
    'Quem sai ganhando e quem sai perdendo?',
    'E se não tivesse acontecido?',
    'Quem sabe a verdade sobre este dia?',
    'Que marca ficou no lugar?',
    'Quem não estava lá, mas deveria?',
    'Quando o leitor descobre?',
  ],
};

export function preenchidos(f: Ficha, s: Secao): number {
  return s.campos.filter(([k]) => (f.campos[k] ?? '').trim()).length;
}

export function novaFicha(fichas: Ficha[], livroId: string, tipo: TipoFicha, agora: number, id: string, e: { nome?: string; categoria?: string; fase?: Fase } = {}): Ficha {
  const doLivro = fichas.filter((f) => f.livroId === livroId), n = doLivro.length;
  // evento novo entra no fim da fase dele
  const ordem = tipo === 'evento' ? Math.max(0, ...doLivro.filter((f) => f.tipo === 'evento').map((f) => f.ordem)) + 1 : 0;
  return { id, livroId, tipo, nome: (e.nome ?? '').trim(), categoria: e.categoria ?? categoriaPadrao[tipo], ficticio: false, dentroDe: null, fase: e.fase ?? 'durante', ordem, resumo: '', campos: {}, cor: n % CORES_FICHA.length, foto: null, arquivada: false, excluidoEm: null, criadoEm: agora, editadoEm: agora };
}

export const porNome = (a: Ficha, b: Ficha) => a.nome.localeCompare(b.nome, 'pt-BR') || a.criadoEm - b.criadoEm;
/** Tipos na ordem das abas, cada grupo por nome. */
export const porTipoENome = (a: Ficha, b: Ficha) => TIPOS.indexOf(tipoInfo(a.tipo)) - TIPOS.indexOf(tipoInfo(b.tipo)) || porNome(a, b);

const porFase = (a: Ficha, b: Ficha) => FASES.findIndex((x) => x.v === a.fase) - FASES.findIndex((x) => x.v === b.fase) || a.ordem - b.ordem || a.criadoEm - b.criadoEm;

/** Fichas do livro fora da lixeira e do arquivo. Personagens: pela ordem das funções; o resto por nome; eventos no fim, por fase e na ordem arrumada. */
export function fichasDoLivro(fichas: Ficha[], livroId: string, tipo?: TipoFicha): Ficha[] {
  const ordem = (f: Ficha) => (f.tipo === 'personagem' ? CATEGORIAS.personagem.indexOf(categoria(f)) : f.tipo === 'evento' ? 99 : 0);
  return fichas.filter((f) => f.livroId === livroId && f.excluidoEm === null && !f.arquivada && (!tipo || f.tipo === tipo)).sort((a, b) => ordem(a) - ordem(b) || (a.tipo === 'evento' ? porFase(a, b) : porNome(a, b)));
}

/** Sobe (-1) ou desce (+1) um evento dentro da fase dele. */
export function moverEvento(fichas: Ficha[], id: string, delta: -1 | 1): Ficha[] {
  const f = fichas.find((x) => x.id === id);
  if (f?.tipo !== 'evento') return fichas;
  const lista = fichasDoLivro(fichas, f.livroId, 'evento');
  const i = lista.indexOf(f), j = i + delta;
  if (i < 0 || lista[j]?.fase !== f.fase) return fichas;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  const nova = new Map(lista.map((x, k) => [x.id, k + 1]));
  return fichas.map((x) => (nova.has(x.id) ? { ...x, ordem: nova.get(x.id)! } : x));
}
export const fichasArquivadas = (fichas: Ficha[], livroId: string, tipo: TipoFicha) => fichas.filter((f) => f.livroId === livroId && f.tipo === tipo && f.arquivada && f.excluidoEm === null).sort(porNome);

/** Busca em tudo o que foi escrito na ficha, sem ligar para acentos. */
export function buscarFichas(fichas: Ficha[], q: string): Ficha[] {
  const t = semAcento(q.trim());
  return t ? fichas.filter((f) => semAcento([f.nome, f.resumo, categoria(f).l, ...Object.values(f.campos)].join('\n')).includes(t)) : fichas;
}

export const atualizarFicha = (fichas: Ficha[], id: string, p: Partial<Omit<Ficha, 'id' | 'livroId' | 'tipo'>>, agora: number) => fichas.map((f) => (f.id === id ? { ...f, ...p, editadoEm: agora } : f));

export function duplicarFicha(fichas: Ficha[], id: string, agora: number, novo: string): Ficha[] {
  const f = fichas.find((x) => x.id === id);
  if (!f) return fichas;
  return [...fichas, { ...f, id: novo, nome: `${f.nome} (cópia)`.trim(), campos: { ...f.campos }, arquivada: false, excluidoEm: null, criadoEm: agora, editadoEm: agora }];
}

export const fichaParaLixeira = (fichas: Ficha[], id: string, agora: number) => fichas.map((f) => (f.id === id ? { ...f, excluidoEm: agora } : f));
export const fichaRestaurar = (fichas: Ficha[], id: string) => fichas.map((f) => (f.id === id ? { ...f, excluidoEm: null } : f));
export const fichasNaLixeira = (fichas: Ficha[]) => fichas.filter((f) => f.excluidoEm !== null).sort((a, b) => b.excluidoEm! - a.excluidoEm!);
export const limparFichasLixeira = (fichas: Ficha[], agora: number) => fichas.filter((f) => f.excluidoEm === null || agora - f.excluidoEm < DIAS_LIXEIRA * 86_400_000);

/** Locais de fora para dentro, sem o próprio (Vila › Ilhéu › …). Ignora local excluído e não trava se houver volta. */
export function caminho(fichas: Ficha[], f: Ficha): Ficha[] {
  const out: Ficha[] = [];
  const vistos = new Set([f.id]);
  let pai = f.dentroDe;
  while (pai && !vistos.has(pai)) {
    vistos.add(pai);
    const p = fichas.find((x) => x.id === pai && x.livroId === f.livroId && x.tipo === 'local' && x.excluidoEm === null);
    if (!p) break;
    out.unshift(p);
    pai = p.dentroDe;
  }
  return out;
}

/** Locais que podem conter este: nunca ele mesmo nem o que já está dentro dele. */
export function podeConter(fichas: Ficha[], f: Ficha): Ficha[] {
  return fichasDoLivro(fichas, f.livroId, 'local').filter((x) => x.id !== f.id && !caminho(fichas, x).some((p) => p.id === f.id));
}

/** Copia fichas para outro livro com ids novos, refazendo o "fica dentro de". */
export function copiarFichas(fichas: Ficha[], paraLivro: string, novoId: () => string, agora?: number): Ficha[] {
  const ids = new Map(fichas.map((f) => [f.id, novoId()]));
  return fichas.map((f) => ({ ...f, id: ids.get(f.id)!, livroId: paraLivro, campos: { ...f.campos }, dentroDe: f.dentroDe ? ids.get(f.dentroDe) ?? null : null, ...(agora ? { criadoEm: agora, editadoEm: agora } : {}) }));
}

/** A ficha em texto simples (para a IA): só o que foi preenchido. */
export function textoFicha(f: Ficha, todas: Ficha[]): string {
  const linhas = [`## ${tipoInfo(f.tipo).l}: ${f.nome || 'Sem nome'}`, `${tipoInfo(f.tipo).rotulo}: ${categoria(f).l}${f.ficticio ? ' (fictício)' : ''}`];
  if (f.tipo === 'evento') linhas.push(`Fase: ${FASES.find((x) => x.v === f.fase)!.titulo}`);
  const dentro = caminho(todas, f);
  if (dentro.length) linhas.push(`Fica em: ${dentro.map((x) => x.nome || 'Sem nome').join(' › ')}`);
  if (f.resumo.trim()) linhas.push(`Descrição: ${f.resumo.trim()}`);
  for (const s of SECOES[f.tipo]) for (const [k, n] of s.campos) if (f.campos[k]?.trim()) linhas.push(`${n}: ${f.campos[k].trim()}`);
  return linhas.join('\n');
}
