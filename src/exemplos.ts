/**
 * Conteúdo de exemplo da Comunidade (F12x): autores, livros e prévias inventados, escritos para o app.
 * As datas são "há N dias", para o exemplo nunca parecer velho. Todo id começa com "ex-" (ver `ehExemplo`).
 */
import { contar } from './capitulos.ts';
import type { AutorEx, LivroEx, PreviaEx } from './comunidade.ts';
import type { Doc } from './data.ts';

/** Um texto por parágrafo. "***" é o separador; "~" no começo, letra de mão; quebra de linha, verso. */
function capitulo(id: string, n: number, titulo: string, dias: number, ...paragrafos: string[]): LivroEx['caps'][number] {
  const conteudo: Doc = {
    type: 'doc',
    content: paragrafos.map((t): Doc => {
      if (t === '***') return { type: 'horizontalRule' };
      const mao = t.startsWith('~'), versos = (mao ? t.slice(1) : t).split('\n');
      return { type: 'paragraph', ...(mao ? { attrs: { manuscrito: true } } : {}), content: versos.flatMap((v, i): Doc[] => [...(i ? [{ type: 'hardBreak' }] : []), { type: 'text', text: v }]) };
    }),
  };
  return { id, n, titulo, dias, conteudo, ...contar(paragrafos.filter((t) => t !== '***').join('\n').replaceAll('~', '')) };
}

export const AUTORES: AutorEx[] = [
  { id: 'ex-marina', nome: 'Marina Toledo', bio: 'Fantasia de cidade pequena. Escreve de manhã, antes do café esfriar.', cores: '#3f8a63,#1e3a2f', seguidores: 5240, seguindo: 112 },
  { id: 'ex-caio', nome: 'Caio Brandão', bio: 'Máquinas velhas, estradas de terra e gente teimosa.', cores: '#b4652a,#4a2a12', seguidores: 1870, seguindo: 73 },
  { id: 'ex-iris', nome: 'Iris N.', bio: 'Escreve sobre mar, cartas e gente que espera.', cores: '#5a6bd1,#22284a', seguidores: 3120, seguindo: 48 },
  { id: 'ex-amaral', nome: 'R. Amaral', bio: 'Poemas curtos para dias compridos.', cores: '#4f7ea3,#2a3d52', seguidores: 940, seguindo: 31 },
];

export const LIVROS: LivroEx[] = [
  {
    id: 'ex-farol', autorId: 'ex-iris', titulo: 'Cartas de um Farol', generos: ['Drama', 'Epistolar'], cores: '#22284a,#0c0f22',
    sinopse: 'Um faroleiro aposentado escreve cartas para quem vier depois dele. Cada carta acende uma lembrança, e algumas apagam outras.',
    classe: '14', avisos: ['Luto', 'Naufrágio'], concluido: false, leituras: 12400, curtidas: 1302,
    caps: [
      capitulo('ex-farol-0', 0, 'Prólogo', 61,
        '~Escrevo esta carta para quem acender a luz depois de mim.',
        'Não sei o seu nome. Sei que você subiu cento e doze degraus e que, no octogésimo, pensou em desistir. Todo mundo pensa. É ali que a parede sua no inverno e o corrimão termina antes da escada.',
        'Deixei o óleo na prateleira de baixo, os panos na de cima e as cartas aqui, na gaveta que emperra. Puxe com o joelho apoiado na mesa. Se você está lendo, aprendeu.',
        'Trabalhei trinta e nove anos nesta torre. O que ela me ensinou cabe em pouca coisa: a luz não chama ninguém. Ela só avisa onde não vir.',
        'O resto eu conto aos poucos, uma carta por noite. Assim você tem companhia, e eu também.'),
      capitulo('ex-farol-1', 1, 'A primeira carta', 47,
        'Comecemos pelo sino, porque você vai ouvi-lo e vai achar que foi o vento.',
        'Foi numa noite de agosto, sem neblina, com o mar tão liso que parecia passado a ferro. Eu estava na cozinha, descascando uma laranja. Ninguém tocou o sino. Ele tocou sozinho. Três vezes, com o intervalo certo, como se alguém soubesse a regra.',
        'Desci correndo. A corda estava parada. Não havia barco, nem ave, nem gente. Havia só uma marca de mão molhada no bronze, pequena, da altura do meu peito.',
        'Escrevi no livro de registros: “Sino, três toques, causa ignorada”. O capitão do porto riscou a frase na inspeção seguinte e escreveu por cima: “Vento”.',
        'Guardei a página. Está presa com alfinete no fim desta carta. Repare que, debaixo da letra dele, a minha ainda se lê.',
        '***',
        'Você vai perguntar se eu tive medo. Tive foi pressa. Medo é para quem pode ir embora.'),
      capitulo('ex-farol-2', 2, 'O guarda-chuva verde', 33,
        'Helena chegou no barco dos mantimentos, com uma mala de papelão e um guarda-chuva verde que não fechava.',
        '— Me disseram que aqui precisam de alguém que saiba cozinhar — falou, olhando para a torre de baixo para cima, como quem mede um pretendente.',
        'Não precisávamos. O posto era de um homem só. Eu disse isso, e ela respondeu que tudo bem, que então ia ficar só até a chuva passar.',
        'Choveu onze dias.',
        'No décimo segundo, o sol saiu, o barco veio e nenhum de nós dois tocou no assunto. O guarda-chuva ficou aberto no canto da cozinha, porque não fechava mesmo, e com o tempo começou a servir de lugar para as cebolas.',
        'Se ainda estiver aí, não jogue fora. Parece um guarda-chuva quebrado. É a certidão do meu casamento.'),
      capitulo('ex-farol-3', 3, 'Correspondência atrasada', 12,
        'O correio aqui sempre teve opinião própria. Carta de banco chegava em dois dias; carta de gente, em dois meses.',
        'A que falava do naufrágio do “Santa Rita” chegou num pacote de farinha, com o selo de um ano antes. Era do irmão de Helena. Dizia que embarcava na terça e perguntava se a luz do nosso farol era mesmo a mais forte da costa.',
        'Ela leu em pé. Depois subiu os cento e doze degraus, sem parar no octogésimo, e limpou a lente até de madrugada.',
        'Quando desceu, tinha a voz de sempre.',
        '— Eu já sabia — falou. — O mar não leva. Guarda.',
        'Nunca mais falamos disso. Mas, toda terça, a lente amanhecia limpa, e não era eu.'),
      capitulo('ex-farol-4', 4, 'O que o vento trouxe', 1,
        'Hoje o vento trouxe um chapéu, meia página de jornal e você.',
        'Vi da janela o seu barco dobrar a pedra. Vi que você olhou para a torre de baixo para cima. Achei bonito, e achei que era hora de parar de escrever no passado.',
        'A mala está na porta. Levo pouco: a xícara azul, o livro de registros que me deixaram copiar e uma cebola, por superstição.',
        'Uma última coisa, antes que você suba. O sino vai tocar. Três vezes, numa noite sem vento. Não corra. Vá devagar, abra a porta e diga boa-noite.',
        '~Ela gosta de ser recebida.'),
    ],
  },
  {
    id: 'ex-jardim', autorId: 'ex-marina', titulo: 'O Jardim de Vidro', generos: ['Fantasia'], cores: '#1e3a2f,#0b1a14',
    sinopse: 'Numa cidade onde ninguém planta, as flores nascem com o nome de quem está de partida. Ana encontra o próprio nome numa delas.',
    classe: '12', avisos: ['Despedida'], concluido: false, leituras: 8920, curtidas: 764,
    caps: [
      capitulo('ex-jardim-1', 1, 'A cidade sem sementes', 26,
        'Em Vidrália não se vendiam sementes. O armazém tinha enxada, tinha regador, tinha até um saco de adubo que servia de banco para os velhos. Semente, não. Se alguém de fora perguntava, seu Nico apontava para a colina e mudava de assunto.',
        'Na colina ficava o jardim. As paredes eram de vidro e o teto também, e à tarde o sol entrava ali e demorava a sair, como visita que gostou do bolo.',
        'Ana tinha nove anos quando perguntou à avó quem cuidava das flores.',
        '— Ninguém cuida. A gente só repara — respondeu a avó. — Reparar já dá muito trabalho.'),
      capitulo('ex-jardim-2', 2, 'A estufa do alto', 15,
        'A porta da estufa não tinha tranca. Tinha uma placa: “Entre sem pressa”. Alguém havia riscado o “sem” e outro alguém havia escrito o “sem” de volta, com mais força.',
        'Lá dentro o ar era morno e cheirava a chuva guardada. As flores não se pareciam umas com as outras. Uma tinha pétalas de papel de carta. Outra fazia um barulho baixinho, de rádio entre estações.',
        'Ana andou pelo corredor lendo as plaquinhas de latão. Conhecia alguns nomes. O padeiro que foi para o norte. A professora de piano. O tio Lauro, que saiu para comprar fósforo.',
        'No fim do corredor havia um vaso só com terra. A plaquinha dele já estava lá, virada para a parede.'),
      capitulo('ex-jardim-3', 3, 'O nome nas pétalas', 0,
        'Ninguém plantava nada naquela cidade. As flores simplesmente apareciam, e cada uma tinha o nome de alguém que ia embora.',
        'Ana sabia disso como se sabe a tabuada: sem pensar. Por isso levou um tempo para entender o que estava lendo quando desvirou a plaquinha.',
        'Três letras. As dela.',
        'A terra do vaso continuava lisa, sem broto nenhum. Ana encostou o dedo. Estava quente.',
        '— Ainda dá para não ir? — perguntou, para ninguém.',
        'Do lado de fora, na estrada que não levava a lugar nenhum, um ônibus parou. Fazia vinte anos que não parava ônibus em Vidrália.',
        'O motorista desceu, tirou o chapéu e olhou para a colina, como quem confere um endereço.'),
    ],
  },
  {
    id: 'ex-ferrugem', autorId: 'ex-caio', titulo: 'Ferrugem', generos: ['Ficção científica', 'Aventura'], cores: '#4a2a12,#1c1008',
    sinopse: 'Um mecânico e um robô fugitivo atravessam o sertão. Um dos dois está mentindo sobre o motivo da viagem.',
    classe: '12', avisos: [], concluido: false, leituras: 5310, curtidas: 418,
    caps: [
      capitulo('ex-ferrugem-1', 1, 'Peça de reposição', 40,
        'O robô chegou à oficina de Tito embrulhado em lona, na carroceria de um caminhão de melancia.',
        '— Não liga — avisou o motorista. — Mas o ferro é bom.',
        'Tito pagou com duas baterias e um rádio. Levou uma semana para tirar a areia das juntas, outra para achar o defeito. Não havia defeito. Alguém tinha desligado aquela máquina por dentro, com cuidado, como quem apaga a luz do quarto de uma criança.',
        'Ele religou.',
        'O robô abriu o único olho que funcionava, olhou a oficina, olhou Tito, e disse:',
        '— O senhor demorou.'),
      capitulo('ex-ferrugem-2', 2, 'O robô que pedia água', 29,
        'Robô não bebe. Aquele pedia um copo de água todo fim de tarde e ficava segurando.',
        '— Para quê? — perguntou Tito, no quarto dia.',
        '— Para lembrar do peso.',
        'Tito não perguntou do quê. Na oficina havia uma regra: peça que não encaixa a gente guarda numa lata, e um dia ela serve.',
        'Naquela noite, dois homens de camisa passada bateram à porta. Procuravam um equipamento extraviado, modelo antigo, sem valor. Ofereceram dinheiro demais por uma coisa sem valor.',
        'Tito disse que não tinha visto. Quando fechou a porta, o robô estava de pé, no escuro, segurando o copo. Não tinha derramado uma gota.'),
      capitulo('ex-ferrugem-3', 3, 'A estrada de Juazeiro', 13,
        'Saíram antes do sol, numa caminhonete que só tinha a segunda e a quarta marcha.',
        'O robô parou no meio da estrada de terra. Tito achou que fosse a bateria, até ouvir a voz dele, mais baixa que de costume.',
        '— Tem gente seguindo a gente desde Juazeiro. Eu não contei antes porque você ia querer voltar.',
        'Tito olhou para trás. A poeira subia devagar no horizonte, como se a estrada respirasse.',
        '— E por que está contando agora?',
        '— Porque agora não dá mais para voltar.'),
      capitulo('ex-ferrugem-4', 4, 'O posto abandonado', 1,
        'A doutora Celeste morava num posto de gasolina sem gasolina. Tinha construído metade dos robôs do estado e não gostava de nenhum.',
        'Ela abriu o peito da máquina, mexeu em dois fios, fechou. Limpou as mãos na saia. Ficou um tempo olhando Tito, com uma pena que ele não entendeu.',
        '“Você não consertou o robô, Tito. Você ensinou ele a mentir.”',
        '— Ele falou que o destino era o litoral.',
        '— E é. — Ela apontou para o olho apagado, o que nunca tinha funcionado. — Só que não é ele que precisa chegar lá.',
        'Atrás do vidro escuro, bem no fundo, uma luzinha verde piscou. Uma vez. Como quem pede silêncio.'),
    ],
  },
  {
    id: 'ex-chuva', autorId: 'ex-amaral', titulo: 'Caderno de Chuva', generos: ['Poesia'], cores: '#2a4560,#101a26',
    sinopse: 'Poemas curtos escritos em dias de chuva, um por página, para ler devagar ou de uma vez só.',
    classe: 'livre', avisos: [], concluido: true, leituras: 2140, curtidas: 356,
    caps: [
      capitulo('ex-chuva-1', 1, 'Goteira', 90,
        'Guardei a chuva num caderno.\nChoveu em todas as páginas.',
        'A primeira ficou ilegível.\nA segunda ficou azul.\nNa terceira nasceu um rio\nque não passa em nenhum mapa\ne deságua na contracapa.'),
      capitulo('ex-chuva-2', 2, 'Varal', 82,
        'A camisa no varal\naprendeu a abraçar o vento.',
        'Eu, que tenho dentro dela\num corpo, dois braços e pressa,\nainda não aprendi.'),
      capitulo('ex-chuva-3', 3, 'Previsão do tempo', 74,
        'Amanhã, sol entre nuvens.\nDepois de amanhã, você.',
        'O homem do rádio não disse,\nmas a xícara a mais na mesa\njá está sabendo.'),
    ],
  },
  {
    id: 'ex-luas', autorId: 'ex-iris', titulo: 'Sete Luas', generos: ['Fantasia', 'Romance'], cores: '#4a1d3a,#1d0b17',
    sinopse: 'A cada lua, uma vila esquece uma pessoa. Dora resolve amar alguém que será esquecido na próxima.',
    classe: '16', avisos: ['Luto'], concluido: true, leituras: 9870, curtidas: 1015,
    caps: [
      capitulo('ex-luas-1', 1, 'A primeira lua', 200,
        'A primeira lua levou o nome dele. A segunda, o rosto.',
        'Dora anotava tudo num caderno de receitas, entre o bolo de fubá e a geleia, porque ninguém procura segredo em página manchada de manteiga. “Ele ri antes de terminar a piada.” “Tem uma cicatriz na mão esquerda.” “Eu gosto dele.”',
        'Na vila, era assim desde sempre: a lua cheia escolhia alguém, e de manhã a cama estava feita, o prato estava no armário e ninguém sentia falta. Dora sentia. Não sabia de quem. Era como procurar os óculos com os óculos na testa.'),
      capitulo('ex-luas-2', 2, 'A última lua', 180,
        'Ela o reconheceu pela risada, que veio antes do fim da piada.',
        '— A gente se conhece? — ele perguntou.',
        'Dora pensou no caderno, nas sete páginas marcadas, na cicatriz que ela já sabia de que lado ficava.',
        '— Ainda não — respondeu, e puxou uma cadeira. — Mas eu tenho uma receita.'),
    ],
  },
  {
    id: 'ex-carvao', autorId: 'ex-caio', titulo: 'A Noite do Carvão', generos: ['Mistério'], cores: '#4a1616,#140707',
    sinopse: 'Um crime numa carvoaria, uma delegada que não dorme e uma cidade inteira com as mãos sujas.',
    classe: '18', avisos: ['Violência', 'Drogas'], concluido: false, leituras: 3050, curtidas: 201,
    caps: [
      capitulo('ex-carvao-1', 1, 'Mãos sujas', 9,
        'Todo mundo na cidade tinha carvão debaixo das unhas. Era o melhor álibi que a delegada Norma já tinha visto.',
        'O corpo estava no terceiro forno, o único apagado. O capataz jurava que ninguém entrava ali desde domingo. Era quarta-feira, e o cadeado estava novo.',
        '— Quem trocou? — perguntou ela.',
        'Dezessete homens olharam para o chão ao mesmo tempo. Norma acendeu um cigarro que não ia fumar. Gente culpada olha para o lado. Para o chão, olha quem está com medo.'),
      capitulo('ex-carvao-2', 2, 'O terceiro forno', 4,
        'A chave do cadeado novo apareceu dentro de um pacote de café, na cozinha da delegacia.',
        'Norma ficou olhando a chave por um bom tempo. Depois lavou a xícara, guardou o pacote e trancou a porta por dentro.',
        'Só três pessoas usavam aquela cozinha. Uma delas era ela.'),
    ],
  },
];

export const PREVIAS: PreviaEx[] = [
  { id: 'ex-p1', livroId: 'ex-jardim', cap: 'ex-jardim-3', texto: 'Ninguém plantava nada naquela cidade. As flores simplesmente apareciam, e cada uma tinha o nome de alguém que ia embora.', fonte: 'literaria', dias: 0, curtidas: 214 },
  { id: 'ex-p2', livroId: 'ex-ferrugem', cap: 'ex-ferrugem-4', texto: '“Você não consertou o robô, Tito. Você ensinou ele a mentir.”', fonte: 'literaria', dias: 1, curtidas: 87 },
  { id: 'ex-p3', livroId: 'ex-farol', cap: 'ex-farol-0', texto: 'Escrevo esta carta para quem acender a luz depois de mim.', fonte: 'manuscrita', dias: 2, curtidas: 1302 },
  { id: 'ex-p4', livroId: 'ex-chuva', cap: 'ex-chuva-1', texto: 'Guardei a chuva num caderno.\nChoveu em todas as páginas.', fonte: 'literaria', dias: 3, curtidas: 132 },
  { id: 'ex-p5', livroId: 'ex-carvao', cap: 'ex-carvao-1', texto: 'Todo mundo na cidade tinha carvão debaixo das unhas.', fonte: 'simples', dias: 5, curtidas: 58 },
  { id: 'ex-p6', livroId: 'ex-farol', cap: 'ex-farol-1', texto: 'Ninguém tocou o sino. Ele tocou sozinho.', fonte: 'literaria', dias: 6, curtidas: 640 },
  { id: 'ex-p7', livroId: 'ex-luas', cap: 'ex-luas-1', texto: 'A primeira lua levou o nome dele. A segunda, o rosto.', fonte: 'literaria', dias: 8, curtidas: 377 },
  { id: 'ex-p8', livroId: 'ex-farol', cap: 'ex-farol-3', texto: 'O mar não leva. Guarda.', fonte: 'literaria', dias: 11, curtidas: 905 },
];
