/** Tutoriais de uso (prévia P9): os textos e as regras. A parte visual fica em Tutoriais.tsx. "**assim**" sai em negrito. */
import type { Ajustes } from './data.ts';
import { ABAS_FICHAS } from './navegacao.ts';
import type { Rota } from './router.ts';
import type { IconName } from './ui.tsx';

/* ---------- tutorial da barra ---------- */

/** O que a pessoa acabou de fazer: contado pela barra, pelo ⋮ ou pela troca de tela. */
export type Sinal = 'abre:gaveta' | 'fecha:gaveta' | 'abre:mais' | 'fecha:mais' | 'fecha:pontos' | 'ir:capitulos' | 'ir:biblioteca';

export interface Passo {
  t: string;
  x: string;
  /** No lugar de `x` em quem usa mouse: os menus não se puxam com ele. */
  mouse?: string;
  /** O que fazer agora. Não aparece com um menu aberto, para o balão ficar menor. */
  faz?: string;
  /** Onde fica o anel (`body[data-tutorial]` em styles.css). */
  alvo: 'atalho' | 'peca' | 'gaveta' | 'mais' | 'menu' | 'pontos' | 'casa';
  /** Quando isto acontece, passa ao seguinte. O último não espera nada. */
  espera?: Sinal;
}

export const PASSOS: Passo[] = [
  { t: 'Os atalhos do livro', x: '**Painel**, **Capítulos** e **Fichas**. O que tem o fundo cheio é onde você está.', faz: 'Toque em Capítulos', alvo: 'atalho', espera: 'ir:capitulos' },
  { t: 'Puxe a barra para cima', x: 'Abre as outras áreas do livro e os seus outros livros. Tocar no tracinho também abre.', faz: 'Puxe a barra ou toque no tracinho', alvo: 'peca', espera: 'abre:gaveta' },
  { t: 'O que não coube na barra', x: 'Toque em uma para ir direto, ou **puxe para baixo** para fechar.', mouse: 'Clique em uma para ir direto, ou **clique fora** para fechar.', alvo: 'gaveta', espera: 'fecha:gaveta' },
  { t: 'O + cria', x: 'O que aparece nele muda com a tela: capítulo, ideia, ficha. No editor, ele **insere no texto**.', faz: 'Toque no +', alvo: 'mais', espera: 'abre:mais' },
  { t: 'Para fechar qualquer menu', x: 'Puxe para baixo, toque fora ou use o **voltar do celular**. Experimente.', mouse: 'Clique fora ou aperte a tecla **Esc**. Experimente.', alvo: 'menu', espera: 'fecha:mais' },
  { t: 'O resto fica nos três pontinhos', x: 'As ações da tela, **Ajustes**, estes tutoriais e, em algumas telas, a **busca**.', faz: 'Abra os ⋮ e feche quando quiser', alvo: 'pontos', espera: 'fecha:pontos' },
  { t: 'Início leva à Biblioteca', x: 'De qualquer tela, **até do editor**, com um toque.', faz: 'Toque em Início', alvo: 'casa', espera: 'ir:biblioteca' },
  { t: 'Pronto, é só isso', x: 'Fora do livro os atalhos são outros: **Continuar** (abre onde você parou), **Ideias** e **Comunidade**. **Buscar** e a **Lixeira** aparecem ao puxar a barra. Para rever: **⋮ › Como usar**.', alvo: 'peca' },
];

/** O sinal que uma tela dá ao abrir. */
export function sinalDaRota(r: Rota): Sinal | null {
  if (r.tela === 'biblioteca') return 'ir:biblioteca';
  return r.tela === 'area' && r.area === 'capitulos' ? 'ir:capitulos' : null;
}

/** Passo depois de um sinal: só anda quando era o que se esperava. */
export const depoisDe = (passo: number, s: Sinal | null) => (s && PASSOS[passo]?.espera === s ? passo + 1 : passo);

/* ---------- guia de cada área ---------- */

export type IdGuia = 'biblioteca' | 'capitulos' | 'editor' | 'leitor' | 'fichas' | 'imagens' | 'guia' | 'ideias' | 'ia' | 'comunidade' | 'backup';
export interface Guia { n: string; ic: IconName; s: string; p: [IconName, string, string][] }

export const GUIAS: Record<IdGuia, Guia> = {
  biblioteca: { n: 'Biblioteca', ic: 'livro', s: 'Criar, achar e recuperar livros.', p: [
    ['mais', 'Criar um livro', 'Toque no **+** e em **Novo livro**. Só o título é necessário; o resto você muda depois.'],
    ['busca', 'Achar um livro', 'Puxe a barra para cima e toque em **Buscar livros**: procura no título, no gênero e na descrição. As etiquetas do alto filtram pela situação, e a ordem se muda no **⋮**.'],
    ['lixo', 'Recuperar o que excluiu', 'Livros, capítulos, fichas e imagens excluídos ficam **30 dias** na **Lixeira**: puxe a barra para cima para achar.'],
  ] },
  capitulos: { n: 'Capítulos', ic: 'lista', s: 'Criar, acompanhar e mudar a ordem.', p: [
    ['mais', 'Começar um capítulo', '**+ › Capítulo** já abre o texto. Não precisa salvar: o app guarda sozinho.'],
    ['lista', 'Acompanhar cada um', 'Toque no capítulo para ver a página dele: situação, resumo, cenas e quem participa. Dali, **Escrever** abre o texto.'],
    ['ordem', 'Mudar a ordem', '**⋮ › Reordenar**, use as setas e toque em **Pronto**. Os números se acertam sozinhos.'],
    ['rascunho', 'Rascunhos e Estrutura', 'São as abas do alto. **Rascunhos** guarda texto sem capítulo; **Estrutura** liga os capítulos aos marcos da história.'],
  ] },
  editor: { n: 'Escrever', ic: 'caneta', s: 'Formatar, citar fichas e voltar atrás.', p: [
    ['caneta', 'Formatar o texto', 'Toque no texto e a faixa de botões aparece em cima do teclado (no computador, no alto da página). Arraste-a para o lado para ver todos.'],
    ['pessoa', 'Citar uma ficha', 'Digite **/** e escolha a ficha: pessoa, local, clima, objeto ou evento. Depois, tocar no nome mostra o resumo.'],
    ['mais', 'Inserir sem sair daqui', 'O **+** põe uma imagem ou um separador, traz um rascunho e guarda uma ideia rápida. Toque na **imagem do texto** para mudar o tamanho, a legenda ou tirar.'],
    ['relogio', 'Voltar a uma versão', '**⋮ › Histórico de versões** tem cópias automáticas. Antes de uma mudança grande, guarde uma com nome.'],
    ['foco', 'Só você e o texto', '**⋮ › Sem distrações** esconde o resto da tela. O botão **Aa** muda a letra e a cor da página.'],
  ] },
  leitor: { n: 'Ler o livro', ic: 'livro', s: 'Virar páginas, marcar e ajustar a letra.', p: [
    ['livro', 'Abrir a leitura', 'No Painel, toque na **capa** ou na linha logo abaixo de **Continuar escrevendo**: a leitura abre onde você parou. No texto, **⋮ › Ler** abre no trecho que está na tela.'],
    ['toque', 'Virar a página', 'Toque na **borda direita** para avançar e na **esquerda** para voltar, ou deslize o dedo. No computador, use as setas do teclado.'],
    ['ajustes', 'Ver os controles', 'Toque no **meio** da página: aparecem o índice, o marcador, a régua das páginas e o **Aa**, que muda letra, margens e cor. Numa imagem, o toque abre ela inteira.'],
    ['marcador', 'Marcar uma página', 'O marcador guarda o lugar, mesmo se você mudar o tamanho da letra. Os marcadores ficam no **índice**.'],
    ['caneta', 'Corrigir enquanto lê', '**Editar este trecho** abre o texto no parágrafo que você estava lendo.'],
  ] },
  fichas: { n: 'Fichas', ic: 'pessoa', s: 'Personagens, locais, climas, objetos, eventos e relações.', p: [
    ['mais', 'Criar uma ficha', 'Toque no **+** e escreva só o nome. O resto você completa quando quiser.'],
    ['ligar', 'Ligar personagens', 'Na aba **Relações**, diga quem é quem para quem. A relação aparece nas duas fichas.'],
    ['bussola', 'Saber onde aparece', '**Aparece em**, na ficha, mostra os trechos em que ela foi citada com **/** e leva até eles.'],
    ['arquivo', 'Tirar da lista sem apagar', 'Na ficha, **⋮ › Arquivar**. Para ver de novo, na lista: **⋮ › Ver arquivadas**.'],
    ['ordem', 'Pôr os eventos em ordem', 'Na aba **Eventos**, **⋮ › Reordenar**. A lista já vem separada em antes, durante e depois da história.'],
  ] },
  imagens: { n: 'Imagens', ic: 'imagem', s: 'A galeria do livro: rostos, lugares e referências.', p: [
    ['mais', 'Trazer do celular', '**+ › Imagem**, dê um nome e guarde. Para trazer muitas de uma vez: **⋮ › Escolher várias imagens**.'],
    ['pessoa', 'Dar um rosto à ficha', 'Na ficha, toque no **quadrinho com a letra** e escolha a foto. Ela aparece também na lista.'],
    ['ligar', 'Ligar ao que ela mostra', 'Na página da imagem, **+ ligar** junta fichas, capítulos e cenas. Nas fichas e nas cenas, use **+ imagem**.'],
    ['marcador', 'Usar ao escrever', '**Usar como referência ao escrever** deixa a imagem no cantinho do texto, só para você ver. **Pôr no texto** faz dela parte do capítulo.'],
    ['baixar', 'Cuidar do espaço', 'O app diminui cada imagem ao guardar, e o total aparece no fim da galeria. O **backup** leva as imagens junto.'],
  ] },
  guia: { n: 'Guia do livro', ic: 'bussola', s: 'A referência do livro, tudo opcional.', p: [
    ['bussola', 'Preencher aos poucos', 'São 16 campos em três abas: **Identidade**, **Direção** e **Planejamento**. Nada é obrigatório, e o app guarda sozinho.'],
    ['ajuda', 'Quando faltar ideia', 'Toque em **Ajuda**, ao lado do campo, e escolha uma pergunta para começar.'],
    ['copia', 'Levar para a IA', 'O que você preencher pode ir junto no **Copiar para IA**.'],
  ] },
  ideias: { n: 'Ideias e rascunhos', ic: 'ideia', s: 'Do pensamento solto até o capítulo.', p: [
    ['ideia', 'Anotar na hora', '**+ › Ideia rápida**, no Painel, nos Capítulos ou no meio da escrita. As etiquetas ajudam a achar depois.'],
    ['rascunho', 'Fazer a ideia crescer', 'Toque na ideia e em **Transformar em rascunho**. A anotação vai para as arquivadas.'],
    ['enviar', 'Levar para o capítulo', 'No rascunho, **Transferir para capítulo**, no começo ou no fim. O original pode continuar guardado.'],
  ] },
  ia: { n: 'Copiar para IA', ic: 'copia', s: 'Pedir ajuda sem perder o seu texto.', p: [
    ['copia', 'Escolher o que vai', '**⋮ › Copiar para IA**: este capítulo, alguns ou o livro inteiro, com o pedido já pronto.'],
    ['enviar', 'Colar no chat', 'Cole no ChatGPT, no Claude ou em outro. O BookStation não envia nada sozinho.'],
    ['rascunho', 'Trazer a resposta', 'Cole a resposta de volta: ela vira um **rascunho**. O seu texto nunca é trocado.'],
  ] },
  comunidade: { n: 'Comunidade', ic: 'globo', s: 'Ler prévias e livros de exemplo, e publicar os seus.', p: [
    ['globo', 'Um lugar de exemplo', 'Aqui o app fica **violeta**. Os autores e os livros são inventados, e o que você faz fica **só neste aparelho**.'],
    ['feed', 'Ver prévias', 'O botão do meio é o **Feed**: trechos por cima da capa. Dá para curtir, salvar e tocar em **Ler** para abrir o capítulo.'],
    ['bussola', 'Achar livros e autores', '**Descobrir** tem a busca e os capítulos novos. Na página do livro, **Salvar na estante** guarda em **Salvos**, junto com onde você parou.'],
    ['mais', 'Publicar o seu', 'No Feed, o botão do meio vira **+**: prévia, capítulo ou livro. Vai uma **cópia**; se você mudar o texto depois, é só atualizar.'],
    ['casa', 'Voltar a escrever', '**Início** leva à Biblioteca. Para tirar algo do ar ou sair daqui: **Perfil › Meu painel**.'],
  ] },
  backup: { n: 'Guardar seus livros', ic: 'baixar', s: 'Backup em arquivo, para não perder nada.', p: [
    ['baixar', 'Fazer backup', 'Os livros ficam **só neste aparelho**. Em **Ajustes › Fazer backup em arquivo**, baixe uma cópia de vez em quando e guarde em outro lugar.'],
    ['enviar', 'Trazer de volta', '**Ajustes › Restaurar backup** troca tudo pelo que está no arquivo. O arquivo de um livro só é somado aos outros.'],
  ] },
};
export const IDS_GUIAS = Object.keys(GUIAS) as IdGuia[];

/** Guia que "⋮ › Como usar" abre em cada tela; null: a lista com todos. */
export function guiaDaTela(r: Rota): IdGuia | null {
  switch (r.tela) {
    case 'biblioteca': case 'novo': return 'biblioteca';
    case 'capitulo': case 'cena': return 'capitulos';
    case 'editor': return 'editor';
    case 'ler': return 'leitor';
    case 'ficha': return 'fichas';
    case 'imagem': return 'imagens';
    case 'rascunho': case 'ideias': return 'ideias';
    case 'ia': return 'ia';
    case 'comunidade': return r.sub === 'ler' ? 'leitor' : 'comunidade';
    case 'area':
      if (r.area === 'imagens') return 'imagens';
      if (ABAS_FICHAS.includes(r.area)) return 'fichas';
      if (r.area === 'capitulos' || r.area === 'estrutura') return 'capitulos';
      if (r.area === 'ideias' || r.area === 'rascunhos') return 'ideias';
      return r.area === 'guia' ? 'guia' : null;
    default: return null;
  }
}

/* ---------- o que já foi visto ---------- */

/** 'barra' é o tutorial da barra; os outros são os guias. */
export type IdTutorial = 'barra' | IdGuia;
type Vistos = Pick<Ajustes, 'tutoriaisVistos' | 'tutoriaisDispensados'>;

/** O cartão que convida aparece até a pessoa ver ou dispensar. */
export const convida = (a: Vistos, id: IdTutorial) => !a.tutoriaisVistos.includes(id) && !a.tutoriaisDispensados.includes(id);
export const comVisto = <A extends Vistos>(a: A, id: IdTutorial): A => (a.tutoriaisVistos.includes(id) ? a : { ...a, tutoriaisVistos: [...a.tutoriaisVistos, id] });
export const comDispensado = <A extends Vistos>(a: A, id: IdTutorial): A => (a.tutoriaisDispensados.includes(id) ? a : { ...a, tutoriaisDispensados: [...a.tutoriaisDispensados, id] });
