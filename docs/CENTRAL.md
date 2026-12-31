# Central do BookStation

## Situação
F4 construída (v0.5.0, 19/11/2026); editor v2 (v0.6.0, 23/12); **F5 completa**: fichas (personagem, local, clima, objeto, evento), relações, `/` no editor e “Aparece em” (v0.7.0 a v0.10.0, 24/12); **F6** guia do livro e guia no Copiar para IA (v0.11.0, 24/12). **N1**: nova barra, ⋮ em todas as telas e vidro fosco, junto com a correção do voltar do celular (v0.12.0, 24/12). **N2**: tutoriais de uso (v0.13.0, 24/12). **F8**: leitor do livro (v0.14.0, 27/12) e botão Ler no Painel (v0.15.0, 27/12). **F7 completa**: imagens do livro (v0.16.0, 27/12) e imagem no texto e na leitura (v0.17.0, 28/12). **F12x**: a Comunidade só com conteúdo de exemplo, **sem servidor** (v0.18.0, 29/12). A **prévia da F10** (P12, sincronização com o Google) foi **aprovada** em 29/12, e a **parte 1** (dados prontos para sincronizar, nada muda na tela) está feita (v0.19.0, 29/12). **Barra única** em todo o app, com o + no meio e sem atalhos repetidos (v0.20.0, 31/12). **Próximo:** **F10 parte 2** (conta, textos e “mudou nos dois”), numa sessão nova. Antes, o Leonardo cria o Gmail dos apps e o projeto no Google Cloud (passo a passo na hora).

## Fases sugeridas (cada uma é um item; tamanho P/M/G)
| # | Item | Tamanho | Situação |
|---|---|---|---|
| F0 | Documentação e prévia geral | P | **Feito** (18/11) |
| F1 | Esqueleto: Biblioteca, painel do livro, barras, lixeira, backup | M | **feito** (v0.1.0, PR #2) |
| F2 | Capítulos + editor (fontes, cor da página, autosave, contador) | G | **feito** (v0.2.0 e v0.3.0) |
| F3 | Rascunhos + caixa de ideias (captura rápida, transferir, **tags**, incluindo a tag "Cocriação IA") | M | **feito** (v0.4.0) |
| F3b | **Copiar para IA**: texto simples (capítulo, vários ou livro + guia + fichas + pedido pronto de coerência) para colar no chat da IA | P | **feito** (v0.4.0; fichas na v0.7.0, guia na v0.11.0) |
| F4 | Personagens e locais (fichas, relações, participações) | G | **feito** (F5 da fila, partes 1 a 3) |
| F5 | Comandos `/` e conexões reversas | M | **feito** (v0.9.0; objeto e evento na v0.10.0) |
| F6 | Guia do livro + preparar contexto para IA | M | **feito** (v0.11.0) |
| F7 | Imagens (climas e cenas já existem; a cena passa a usar os climas das fichas) | M | **feito** (v0.16.0 e v0.17.0) |
| F8 | Leitor do livro (páginas, gestos, folhear) | G | **feito** (v0.14.0) |
| F9 | Linha do tempo, mapa de relações, continuidade, quadro | G | anotado |
| F10 | Sincronização com a conta Google (Drive da pessoa, igual ao CP Hub) | M | **parte 1 feita** (v0.19.0); faltam as partes 2 e 3, pela prévia P12 (`futuro/SINCRONIZACAO-GOOGLE.md`) |
| F11 | IA: chave da própria pessoa (depois do copiar e colar da F6) | M | anotado (`futuro/IA.md`) |
| F12a | Diretrizes da comunidade e LGPD prontas e revisadas por advogado (antes da F12) | P | rascunho (`futuro/DIRETRIZES-COMUNIDADE.md`, `futuro/LGPD.md`) |
| F12 | Comunidade: publicar e ler livros de outros autores (precisa de servidor; opção preferida: Cloudflare) | G | anotado (`futuro/COMUNIDADE.md`) |
| F12x | Comunidade só com conteúdo de exemplo, dentro do app, sem servidor | M | **feito** (v0.18.0) |
| F13 | IA embutida com servidor e limite de uso (precisa de cobrança) | G | anotado (`futuro/IA.md`) |

## Roteiro de prévias (antes de construir)
| # | Área | Arquivo | Situação |
|---|---|---|---|
| P1 | Navegação geral, Comunidade, Ajustes | `previas/navegacao.html` | **aprovada** |
| P2 | Criar livro + painel do livro + guia do livro | `previas/livro.html` | **aprovada** |
| P3 | Editor completo (fontes, manuscrito, Mais, `/`, sem distrações, histórico) | `previas/editor.html` | **aprovada** |
| P4 | Capítulos, cenas e rascunhos (reordenar, vincular, transferir) | `previas/capitulos.html` | **aprovada** |
| P5 | Fichas: personagem, local, clima, imagens, relações, "aparece em" | `previas/fichas.html` | **aprovada** |
| P6 | Leitor do próprio livro (páginas, ajustes de leitura) | `previas/leitor.html` | **aprovada** |
| P7 | Comunidade a fundo (página do livro publicado, perfil de autor, denúncia, idade) | `previas/comunidade.html` | **aprovada** |
| P8 | Nova barra, menu ⋮ em todas as telas, menu do +, vidro fosco e visual igual ao do CP Hub | `previas/barra-navegacao.html` | **aprovada** (24/12) |
| P9 | Tutoriais de uso: tutorial da barra, “Como usar o app” e guia de cada área | `previas/tutoriais.html` | **aprovada** (24/12) |
| P12 | Sincronizar com o Google: conta, juntar, mudou nos dois aparelhos, imagens, sair (F10) | `previas/sincronizacao.html` | **aprovada** (29/12) |
| P13 | Barra única com o + no meio, Comunidade na barra e nenhum atalho repetido | `previas/barra-unica.html` | **aprovada** (31/12), construída na v0.20.0 |

## Fila aprovada (18/11/2026: todas as prévias P1 a P7 aprovadas)
Ordem de construção, uma fase por PR, seguindo as prévias como planta:
1. ~~**F1** Esqueleto~~ feito (v0.1.0): Biblioteca, criar livro, painel do livro, barras, Ajustes básicos, lixeira, backup (P1, P2) · M
2. **F2** Editor (P3) · G: ~~parte 1~~ v0.2.0, ~~parte 2 (aparência, manuscrito, histórico, busca, foco, atalhos)~~ v0.3.0
3. ~~**F3 + F3b** Ideias com tags, rascunhos, Copiar para IA~~ feito v0.4.0
4. ~~**F4** Capítulos, cenas, estrutura~~ feito v0.5.0
5. ~~**F5**~~ (P5, P3) · G, em 4 partes, um PR por parte:
   - ~~parte 1: fichas de personagens, locais e climas~~ feito v0.7.0
   - ~~parte 2: relações entre personagens e ligações entre fichas (“Ligado a”)~~ feito v0.8.0
   - ~~parte 3: `/` no editor (na linha da barra v2), “Aparece em”, fichas na cena e no capítulo~~ feito v0.9.0
   - ~~parte 4: fichas de objeto e evento, também no `/` (`previas/objeto-evento.html`)~~ feito v0.10.0
6. ~~**F6** Guia do livro completo + contexto para IA (P2) · P~~ feito v0.11.0
7. ~~**F8** Leitor (P6) · M~~ feito v0.14.0
8. ~~**F7** Imagens (P11)~~ · M, em 2 partes, uma sessão por parte:
   - ~~parte 1: galeria, fotos nas fichas, referência ao escrever, clima da cena~~ feito v0.16.0
   - ~~parte 2: imagem no texto do capítulo e na leitura (tamanhos, legenda)~~ feito v0.17.0
9. ~~**F12x** Comunidade como **experiência dentro do app** (P1, P7) · M~~ feito v0.18.0
10. **F10** Sincronização com o Google (P12) · M, em 3 partes (divisão sugerida pelo Claude), uma sessão por parte:
   - ~~parte 1: preparar os dados (data de mudança no que falta e registro do que foi excluído de vez; nada muda na tela)~~ feito v0.19.0
   - parte 2: conta, textos e “mudou nos dois aparelhos” (antes dela, o Leonardo cria o Gmail dos apps e o projeto no Google Cloud)
   - parte 3: imagens e “tirar os livros deste aparelho”

   Decisões (29/12, prévia aprovada com as recomendadas): capítulo mudado nos dois **guarda os dois** (fica o mais novo, o outro vai para o Histórico, com aviso para comparar e trocar);
   as **imagens vão junto**; quando o Google pede um toque, aparece uma **linha na Biblioteca** (no editor, só a nuvem); o dono do projeto no Google é
   **um Gmail só dos apps**, com o Gmail de hoje como segundo dono. **Falta decidir na parte 2:** onde fica o outro texto de rascunho, ficha e guia, que não têm Histórico; e o que fazer, na primeira vez que junta, com um livro que um aparelho excluiu e o outro ainda tem.

Depois (sem prévia ou precisa de servidor): F11 IA com chave própria, F9 linha do tempo/mapa/quadro,
F12 comunidade real com servidor (só com F12a: diretrizes e LGPD revisadas).

## Caixa de entrada
- **Testar no celular de verdade (v0.20.0):** puxar a barra nova para cima, tocar no tracinho em cima do + e o + no editor.
- **Voltar do celular no passo 2 de Novo livro** sai da tela em vez de voltar ao passo 1 (desde a v0.12.0 o que foi digitado fica guardado).
- **Testar no celular de verdade (v0.12.0 e v0.13.0):** puxar a barra para cima, puxar os menus para baixo, o vidro fosco ao rolar e o tutorial da barra inteiro.
- **Testar no celular de verdade (v0.14.0):** virar páginas (tocar e deslizar), o folhear num capítulo longo e a tela com recorte da câmera.
- **Testar no celular de verdade (v0.16.0):** escolher foto da galeria do celular, a referência no cantinho com o teclado aberto e o backup com imagens (o arquivo é grande).
- **Testar no celular de verdade (v0.17.0):** pôr uma imagem no texto, escrever a legenda com o teclado aberto, apagar com o cursor logo abaixo da imagem e virar uma página com imagem.
- **Testar no celular de verdade (v0.18.0):** a Comunidade inteira: a data de nascimento, a barra violeta ao rolar o Feed, escrever a prévia com o teclado aberto e publicar um capítulo.
- **Prévia com imagem da galeria:** hoje a prévia usa sempre a capa do livro. A P1 fala em “uma imagem”; ver se vale escolher uma imagem da galeria do livro.
- **Idade mínima da Comunidade:** o app usa **12 anos** (P7 e LGPD); o rascunho das diretrizes sugere 13. Não muda nada enquanto for só exemplo; decidir na F12a.
- **Marcar fanfic ao publicar:** as diretrizes pedem, mas a P7 não tem esse campo.
- **Imagem no texto nos rascunhos:** o + dos rascunhos não tem “Imagem no texto” (a P11 só desenhou o capítulo). Copiar e colar uma imagem de um capítulo já funciona. Ver se vale pôr no +.
- **Mover a imagem do texto no celular:** hoje é tirar e pôr de novo, ou mover os parágrafos em volta (no computador, ↑↓ da faixa já move). Ver botões de subir e descer, com prévia.
- **Página da imagem mostrar em que capítulos ela está no texto**, igual ao “Aparece em” das fichas.
- **No computador, escrevendo no fim (ou voltando ao começo) do texto,** a linha do cursor pode ficar atrás da barra de baixo (ou da de cima). Visto em 27/12, não vem das imagens. No celular isso não acontece.
- **Testar no celular de verdade:** o toque no nome citado (v0.9.0) e o guia do livro com o teclado aberto (v0.11.0).
- **Bíblia do universo:** estava como “F6” no app, mas não tem definição nem prévia. Agora diz “Ainda sem fase definida”. Decidir o que é.
- **Criar o próprio modelo de estrutura:** a prévia P2 cita “criar o seu”; hoje há 4 modelos prontos. Precisa de prévia.
- **“Categorias” no + do livro:** estava como “em breve, F5”, mas não tem definição nem prévia. Decidir o que é, ou tirar o botão.
- **Texto próprio na citação:** hoje o `/` mostra sempre o nome inteiro da ficha; poder escrever só “Iracema” (ou um apelido) ligado à mesma ficha.
- **Ideias no “Aparece em”:** a prévia P5 cita ideias, mas nelas não há `/`. Ver se vale ligar ideia a ficha.
- **Opções nas folhas que sobem de baixo:** as não escolhidas parecem texto solto (o fundo é igual ao da folha). Ver um contorno para todas, com prévia.
- **Transferir rascunho “como nova cena”:** o app ainda diz que “chega com as cenas (F4)”, mas a cena é só planejamento, sem texto próprio. Decidir se entra, ou tirar a frase.
- **Duplicar livro** não copia rascunhos nem ideias (já era assim antes da v0.9.0). Ver se deveria.
- **Nota do autor (E7 do editor v2)**: bloco que não sai no leitor, na contagem nem no Copiar para IA. Ficou para depois (`futuro/SESSOES-E-EDITOR-V2.md`).
- **Cloudflare para a comunidade real (F12):** opção preferida para quando houver servidor, e serviria também para a IA embutida (F13). Comparação em `futuro/COMUNIDADE.md`. **Nada de servidor por enquanto.**
- Gmail só para os apps (dono dos projetos Google Cloud, conta da IA e servidor). Um projeto Google por app.
- Personalização das barras: barra de baixo que se recolhe ao rolar (opção liga/desliga). A de cima fica fixa.

## Decisões (18/11/2026)
- Barra da Biblioteca: Biblioteca · Ideias · **+** · Publicar · (a definir). Lixeira saiu da barra e virou filtro dentro da Biblioteca. Busca fica na lupa do topo.
- Comunidade (Publicar) e IA dentro do app aparecem como **"Em breve"**.
- No editor, o botão de IA virou **Copiar p/ IA** (funciona sem servidor).
- Branch `main` criado.
- **Comunidade não é o foco.** Entra como experiência dentro do app (telas funcionando com conteúdo de exemplo, sem servidor), no fim da fila.
- 5º botão da Criação: **Ajustes** (personalização, tema, sincronização, integrações, armazenamento, privacidade). Prévia v4.
- Comunidade é um **segundo ambiente**: barra própria (Início · Descobrir · Feed · Salvos · Perfil), cor violeta, feed de prévias com curtir e salvar (prévia v3).

## Feito
- F0: documentação inicial e prévia geral (18/11/2026).
- F1: esqueleto do app, v0.1.0 (18/11/2026), PR #2. Publicação ligada em 18/11: Pages com Source **GitHub Actions** e, como o branch padrão é o de trabalho, regra em Settings › Environments › github-pages permitindo publicar do `main`.
- F2 parte 1: editor de capítulos, v0.2.0 (19/11/2026). Gravação imediata + cópia de emergência ao fechar.
- F2 parte 2: aparência por livro, manuscrito, busca, histórico de versões, modo foco, atalhos, v0.3.0 (19/11/2026).
- Correção (19/11): no celular, barra de formatação presa ao rolar com o teclado aberto; barra de baixo some ao digitar; barra de cima sólida.
- F3 + F3b: ideias com tags, ideias soltas, rascunhos, transferir, trazer rascunho, Copiar para IA e colar resposta, v0.4.0 (19/11/2026).
- F4: lista de capítulos (filtro, reordenar, duplicar, arquivar, lixeira), página do capítulo, cenas (planejamento), estrutura por marcos, v0.5.0 (19/11/2026).
  Decisão: a cena é planejamento; o texto continua no capítulo (dá para dar texto próprio à cena depois).
- Editor igual ao do CP Hub no celular: faixa de formatação colada em cima do teclado, com Pronto, v0.5.1 (23/11/2026).
- Editor v2 (E1 a E6), v0.6.0 (23/12/2026): barra em uma linha, Estilo e Aa compactos, checklist, subir/descer parágrafo, travessão, menu ⋮ no topo, buscar e trocar.
  Decisões: "Trocar todos" só muda o que for igual ao digitado (maiúsculas e acentos), para trocar "Ana" sem estragar "semana". Lista numerada e Limpar formatação ficaram no fim da barra; "Pronto" só aparece no celular; o ⋮ só existe nos capítulos.
- F5 parte 1: fichas de personagens, locais e climas, v0.7.0 (24/12/2026): lista com grupos, filtro e busca; seções com contador; perguntas para pensar; caminho do local; arquivar, duplicar, lixeira, backup, duplicar livro e Copiar para IA incluem as fichas.
  Decisões (24/12): F5 em 3 partes; **imagens (galeria e fotos) ficam para a F7**, até lá a ficha mostra a inicial com cor; mapa de relações na F9.
  Correção junto: a busca da Biblioteca deixava um espaço vazio grande no alto (desde a v0.6.0).
- F5 parte 2: relações entre personagens e ligações entre fichas, v0.8.0 (24/12/2026): aba Relações, nova relação (na ficha, na aba e no +), mudar e excluir, “Ligado a” no local, “Usado em” no clima (só locais, por enquanto).
  Decisões (24/12): relações e ligações vão **junto com as fichas** no Copiar para IA. Ficha na lixeira esconde os vínculos dela; recuperar traz de volta; excluir de vez apaga. Duplicar **uma ficha** não copia os vínculos; duplicar, exportar e importar **o livro** copia. O mesmo par pode ter mais de uma relação, desde que de tipos diferentes. As fichas da parte 1 funcionaram bem no celular do Leonardo.
- F5 parte 3: `/` no editor, “Aparece em” e fichas na cena e no capítulo, v0.9.0 (24/12/2026): menu do `/` nos capítulos e rascunhos (digitar filtra, setas e Enter no computador, + Criar sem sair do texto), botão `/` na barra e Personagem/Local/Clima no +; tocar no nome mostra o resumo; “Aparece em” leva ao ponto do texto; “Usado em” do clima ganhou capítulos e cenas; “Quem e onde” no capítulo e “Participam” na cena.
  Decisões (24/12): **objeto e evento ficam para a parte 4, com prévia**. O `/` vale também nos rascunhos. A citação guarda o id da ficha: renomear a ficha muda o nome em todo o texto. Ficha na lixeira: o nome continua no texto e o toque oferece recuperar; excluída de vez: o nome vira palavra comum. Colar em outro livro também vira palavra comum. Exportar, importar e duplicar livro refazem as citações. “Trocar todos” não mexe em nome citado (muda na ficha).
  Diferenças da prévia: no resumo há só **Abrir ficha** (a ficha já abre editável, “Editar” seria igual).
  Confirmado pelo Leonardo: no celular de verdade, a barra do editor v2 fica colada no teclado.
- F5 parte 4: fichas de objeto e de evento, v0.10.0 (24/12/2026): abas Objetos e Eventos, também no `/`, no +, no painel, em “Aparece em”, na cena, no capítulo, na busca, na lixeira, no backup e no Copiar para IA.
  Decisões (24/12, prévia aprovada como estava): 8 categorias para cada tipo; o evento tem **fase** (antes, durante ou depois da história) e **quando** em texto livre, sem calendário; a lista de eventos segue a fase e a ordem arrumada com **Reordenar** (a F9 aproveita); no texto, objeto com linha dupla e evento com traço e ponto.
  “Ligado a” agora aparece em **todas** as fichas (no evento chama-se “Quem e onde”) e a ligação vale nos dois lados. Entre dois personagens continua sendo a relação. No clima, os locais ligados saíram de “Usado em” e foram para “Ligado a”.
- F6: guia do livro, v0.11.0 (24/12/2026): 16 campos opcionais em 3 abas (Identidade, Direção, Planejamento), com ✓, botão Ajuda e os marcos da estrutura ligados aos capítulos; no painel, “Guia do livro: N de 16 campos”; no Copiar para IA, o botão “Guia do livro”.
  Decisões (24/12): “preparar contexto” é **marcar o guia no Copiar para IA**, sem tela própria (já vem ligado quando há algo preenchido, como na prévia P1). **Sinopse e descrição são separadas**: a descrição é curta, do cartão da Biblioteca; a sinopse tem 3 a 5 frases, e um botão traz a descrição como começo. Título e gênero do guia são os mesmos do livro; o subgênero é só do guia. A pergunta escolhida na Ajuda vira o exemplo do campo vazio, não entra no texto.
  Confirmado pelo Leonardo: no celular de verdade, o menu do `/` funciona bem com o teclado aberto.
- Correção da navegação, v0.9.1 (24/12/2026): a seta ‹ criava uma tela nova em vez de voltar; na Biblioteca, o voltar do celular levava de novo ao livro e ao editor (até 8 toques para sair). Agora há uma trilha de telas (`src/trilha.ts`) e um toque sai do app.
  As folhas que sobem de baixo (menu do + e as outras) **fecham ao puxar para baixo**. O ‹ de “Copiar para IA” volta ao capítulo, e o do passo 2 de “Novo livro” volta ao passo 1 sem perder o título.
- **N1, nova barra**, v0.12.0 (24/12/2026), pela P8: casa · peça com 3 atalhos e gaveta · + compacto; ⋮ em todas as telas com Ajustes e Comunidade (Em breve); vidro fosco em Ajustes › Personalização, ligado de início; fundo, cartões e menus com as medidas do CP Hub, em dourado. Do editor à Biblioteca: 1 toque (eram 3). Foram para o ⋮: lupa, ordenar e Lixeira (Biblioteca), ⋯ do Painel, Reordenar e arquivados (Capítulos), arquivadas (Fichas, Ideias) e as opções da ficha. O que foi digitado em “Novo livro” não se perde mais ao sair da tela.
  Ao juntar com a F5 parte 4 e a F6: Objetos e Eventos na gaveta e no +; o **Reordenar** dos eventos foi para o ⋮, igual ao dos capítulos.
- **N2, tutoriais de uso**, v0.13.0 (24/12/2026), pela P9: “Conheça a barra” (8 passos feitos de verdade, com balão e anel; “Próximo” faz pela pessoa; dá para pular e refazer), 8 guias curtos com cartão na primeira visita e a tela **Como usar** no ⋮ (Novo/Visto).
  Decisões (24/12): o convite aparece na Biblioteca e no Painel até fazer ou dispensar, e só depois do primeiro livro. Ao mudar uma tela, conferir o texto do guia dela (`src/tutoriais.ts`).
- **F8, leitor do livro**, v0.14.0 (27/12/2026), pela P6: páginas de verdade, folhear/deslizar/sem animação, índice, marcadores, régua, % do livro, Aa próprio,
  “Editar este trecho” e guia no Como usar. Decisões: abre onde parou; o lugar e os marcadores são posições no texto; capítulo sem texto é pulado; a aparência da leitura vale para todos os livros e não mexe na do editor.
- **Botão Ler no Painel**, v0.15.0 (27/12/2026), pela P10: linha própria abaixo de “Continuar escrevendo” (Ler o livro, Continuar lendo com o capítulo e a %, Ler de novo) e a capa também abre a leitura.
  Decisões: a % é a mesma do leitor; quem terminou recomeça do início; se um parágrafo novo for escrito depois do fim, volta a “Continuar lendo”; livro sem texto não mostra o Ler.
- **F7 parte 1, imagens do livro**, v0.16.0 (27/12/2026), pela P11: galeria em grade nas Fichas, página da imagem, foto na ficha, linha “Imagens” nas fichas e cenas,
  referência no cantinho ao escrever, clima da cena escolhido das fichas (com “+ novo clima”) e o guia “Imagens”.
  Decisões: a imagem é diminuída para até 1600 px e perde os dados escondidos da foto; a referência é uma por livro; excluir a imagem leva à Lixeira por 30 dias e, ao recuperar,
  foto e ligações voltam; o texto de clima já escrito na cena continua; o backup e o “Exportar livro” levam as imagens.
  Correções junto: se a última gravação tivesse ido para o modo reserva, o app abria com dados mais velhos; e um nome muito comprido numa etiqueta desalinhava a tela.
- **F7 parte 2, imagem no texto e na leitura**, v0.17.0 (28/12/2026), pela P11: + › Imagem no texto, “Pôr no texto” na página da imagem (escolhe o capítulo; entra onde o cursor estava ou no fim),
  tamanhos, legenda e Tirar ao tocar nela, a referência recolhida enquanto uma imagem está marcada, e a imagem nas páginas do leitor (o toque abre em tela cheia).
  Decisões: a imagem entra **entre dois parágrafos** e nunca corta uma frase; a legenda começa com o título da imagem; trocar o arquivo na galeria troca também no texto;
  imagem na lixeira deixa um aviso no lugar dela (Recuperar ou Tirar) e não aparece na leitura; excluída de vez, sai dos capítulos, rascunhos e histórico;
  imagem não conta palavras e não vai no Copiar para IA; colar em outro livro deixa a imagem de fora; capítulo só com imagem também dá para ler.
  Correção junto: “Editar este trecho” podia destacar o parágrafo anterior ao que estava no alto da página.
- **Uma sessão por implementação** (27/12/2026), igual ao CP Hub: ver “Fluxo” no `CLAUDE.md`.
- Comandos de sessão (S1 a S4): `/iniciar-sessao`, `/nova-sessao`, `/encerrar-sessao` e `/excluir-sessao`, em `.claude/commands/` (23/12/2026).
- **F12x, Comunidade de exemplo**, v0.18.0 (29/12/2026), pelas P1 e P7: segundo ambiente em violeta, com barra própria (Início · Descobrir · Feed · Salvos · Perfil); entrada com idade e aceites, Feed, Descobrir, livro, autor, leitura, salvos, perfil, painel, publicar capítulo ou livro, nova prévia, denunciar e bloquear. 6 livros e 4 autores inventados.
  Decisões (29/12): **nada sai do aparelho**, e as telas dizem isso (na entrada, ao publicar, ao denunciar). Publicar guarda uma **cópia** (título, capa, sinopse e texto); o texto de trabalho continua igual. Livro na lixeira esconde a publicação; excluído de vez, ela some. Os números dos exemplos são inventados, os do painel levam o aviso “Números de exemplo”, e nas páginas da própria pessoa só há contas de verdade (capítulos, palavras, tempo de leitura). Tudo entra no backup. **Sair da Comunidade** apaga só o que é dela.
  Junto: Ajustes ganhou “Privacidade e Comunidade” com a política e as diretrizes; “Como usar” ganhou o guia da Comunidade.
- **F10 parte 1, dados prontos para sincronizar**, v0.19.0 (29/12/2026): cada mudança passa a ter data, parte por parte (o texto, a ordem, onde parou de ler, cada campo do guia e das fichas…), e o que é excluído de vez fica anotado. **Nada muda na tela** e nada vai para a internet.
  Decisões: as datas são postas num lugar só, comparando o antes e o depois, para nenhuma tela esquecer; “última edição” continua como era; o que vence na Lixeira fica com a data da exclusão, para não apagar o que foi recuperado no outro aparelho.
  Conferido no navegador: dados criados na v0.18.0 abrem iguais nas 19 telas testadas, o backup antigo restaura igual e a v0.18.0 ainda abre os dados novos.
- **Barra única**, v0.20.0 (31/12/2026), pela P13: a barra da Comunidade em todo o app. Biblioteca: Início · Continuar · + · Ideias · Comunidade. Livro: Início · Painel · + · Capítulos · Fichas.
  Decisões: **cada atalho num lugar só** entre barra, gaveta e ⋮. Buscar livros, Lixeira e Importar backup ficam na gaveta; a Comunidade, só na barra da Biblioteca.
