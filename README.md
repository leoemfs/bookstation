# BookStation

Ambiente para organizar, planejar, escrever e acompanhar livros, do primeiro rabisco à obra pronta.

Cada livro é um **pequeno universo independente**: capítulos, cenas, rascunhos, ideias, personagens,
locais, climas, imagens e referências pertencem a uma obra e se ligam entre si, sem misturar com outras.

**Situação:** versão 0.19.0 (F1 esqueleto, F2 editor, F3 ideias e rascunhos, F3b Copiar para IA, F4 capítulos, cenas e estrutura, F5 fichas, relações, ligações e `/` no editor, F6 guia do livro, N1 nova barra, N2 tutoriais, F8 leitor, F7 imagens, F12x Comunidade de exemplo, F10 parte 1: dados prontos para sincronizar). No ar em https://leoemfs.github.io/bookstation/ (atualiza sozinho ao mesclar no `main`).

## O que já funciona (F1)
- **Biblioteca:** livros em cartões com capa, gênero, descrição, última edição e situação; filtros por situação e
  arquivados; busca (na barra ou no ⋮) sem diferenciar acentos; no ⋮, ordenar por última edição, título ou mais novos.
- **Novo livro em 2 passos:** título, gêneros, capa (6 prontas ou imagem comprimida), situação; roteiro opcional
  (Livre, Três atos, Jornada do herói, Sete pontos).
- **Painel do livro:** capa, situação (toque para trocar), ⋮ com editar, duplicar, exportar, arquivar e excluir;
  roteiro escolhido; áreas do livro (as que ainda não existem dizem em que fase chegam).
- **Lixeira:** 30 dias para recuperar; excluir de vez e esvaziar pedem confirmação.
- **Ajustes:** vidro fosco (ligado de início), barra de baixo que se recolhe ao rolar, tema escuro/claro/sistema, espaço usado, backup em arquivo,
  restaurar (substituir tudo ou importar um livro sem apagar nada), política de privacidade.
- **Navegação (N1):** barra de cima com ‹, nível de cima tocável e **⋮ em todas as telas** (ações da tela, Ajustes, Comunidade
  e a busca por último). Barra de baixo: **casa** (sempre leva à Biblioteca) · 3 atalhos · **+** compacto
  (no livro: Capítulos · Painel · Fichas; fora: Ideias · Continuar · Buscar). Puxar a barra para cima, ou tocar no tracinho,
  abre a **gaveta** com todas as áreas do livro e outros livros;
  o voltar do celular fecha as folhas (puxar para baixo também), sobe pelas telas e, na Biblioteca, sai do app.
- **Leitor (F8):** o livro em páginas de verdade, com virada (folhear, deslizar ou sem animação), índice, marcadores, letra e cor da página
  próprias, e “Editar este trecho”. Abre no Painel (tocando na **capa** ou na linha **Ler o livro / Continuar lendo**, com a porcentagem), **⋮ › Ler** (texto) e **⋮ › Ler este capítulo**.
- **Imagens (F7):** galeria em **Fichas › Imagens** (grade, filtro por categoria, busca), com título, descrição, etiquetas e “Ligada a”
  (fichas, capítulos, cenas). Foto na ficha no lugar da letra, linha “Imagens” nas fichas e nas cenas, e **imagem de referência** no cantinho
  enquanto se escreve (toque amplia, a seta recolhe, sai da frente da linha do cursor). Cada imagem é diminuída ao guardar e vai no backup.
  **Imagem no texto:** **+ › Imagem no texto** (ou “Pôr no texto”, na página da imagem) põe a imagem entre dois parágrafos do capítulo; tocar nela
  mostra Pequena, Média, Inteira, Legenda e Tirar. Na leitura ela aparece na página, e o toque abre em tela cheia.
- **Tutoriais (N2):** “Conheça a barra” ensina a barra em 8 passos feitos de verdade; cada área tem um guia curto, com um cartão
  na primeira visita (Capítulos, Fichas, Imagens, Ideias, Guia do livro, Copiar para IA, Comunidade). Tudo em **⋮ › Como usar**.
- **Comunidade de exemplo (F12x):** segundo ambiente, em **violeta**, com barra própria (Início · Descobrir · **Feed** · Salvos · Perfil). Autores,
  livros e números são inventados; **não há servidor nem contas**, e tudo o que a pessoa faz fica no aparelho. Mais abaixo, em “Comunidade”.
- **PWA:** instala no celular e no computador e abre sem internet depois da primeira visita.
- Dados **só no aparelho** (IndexedDB, com reserva no localStorage). Cada mudança é gravada na hora; ao fechar o app,
  uma cópia de emergência vai para o localStorage e, ao abrir, o app usa a cópia mais nova.

## Editor (F2, parte 1)
- **Escrever um capítulo:** "Comece a escrever" no painel cria o Capítulo 1; o + do livro cria o próximo. O número acompanha a posição.
- Título do capítulo editável no topo da página; página cor de papel antigo, fonte Literata.
- **Barra em 2 linhas** (presa no topo ao rolar): estilo (Parágrafo, Títulos 1-3, Citação), negrito, itálico, destaque, lista;
  sublinhado, tachado, desfazer, refazer, **Mais** (lista numerada, citação, separador ⁂, recuo da primeira linha, limpar formatação).
- **+ no editor:** separador, citação, novo capítulo (o resto chega nas próximas fases).
- **Salva sozinho** (indicador "Salvando… / Salvo"), conta palavras e caracteres ao vivo.
- Painel: "Continuar escrevendo" abre o último capítulo editado com o "Parou em…"; andamento com capítulos, palavras e barra por situação.
- Backup e exportar livro levam os capítulos; excluir de vez apaga os capítulos junto.
- O editor carrega só quando é aberto (a Biblioteca continua leve).

## Editor (F2, parte 2)
- **Aa (aparência, por livro):** fonte Literária ou Simples, tamanho da letra (13 a 24), cor da página (branca, preta, papel antigo).
- **Bloco manuscrito** (fonte Caveat) só no parágrafo atual, pelo Aa, pelo Mais ou pelo + do editor.
- **Busca no capítulo** (lupa do topo ou Ctrl F): sem diferenciar acento nem maiúscula, destaca os achados, ↑ ↓ para navegar.
- **Histórico:** cópia automática ao abrir o capítulo (se o texto mudou há mais de 30 min; guarda as 20 mais novas),
  versões com nome (nunca saem sozinhas), ver e restaurar (o texto de antes vira "Antes de restaurar").
- **Sem distrações:** só a página; botão "Sair do modo foco" e contador discreto (Ctrl Shift F, Esc sai).
- **Atalhos no computador** (Mais › Atalhos): negrito, itálico, sublinhado, tachado, títulos, buscar, histórico, foco.
- **Teclado do celular (igual ao CP Hub, `src/teclado.ts` copiado de lá):** enquanto se escreve, a barra de formatação vira
  uma **faixa de uma linha colada em cima do teclado** (rola para o lado; **Pronto** fecha o teclado); fora da escrita ela some.
  A página rola para o cursor nunca ficar atrás da faixa; a barra de baixo some enquanto o teclado está aberto; Aa e Mais
  fecham o teclado antes de abrir as opções. No computador a barra continua presa no topo.

## Ideias, rascunhos e Copiar para IA (F3 e F3b)
- **Ideias** (caixa de entrada): no livro e soltas (Biblioteca › Ideias). Captura rápida pelo + ou no alto da tela; tags
  (padrão: Cocriação IA, Diálogo, Cena, Reviravolta, Personagem, Lugar, Frase; e as suas); filtro por tag e arquivadas.
  Tocar numa ideia: transformar em rascunho (a ideia é arquivada), marcar "Cocriação IA", arquivar, excluir; as soltas podem ir para um livro.
- **Rascunhos** do livro: lista com filtro (sem capítulo, por tag); o mesmo editor dos capítulos; título, tags e capítulo ligado
  (opcional); **Transferir para capítulo** (no fim ou no início, com separador; manter o original já vem ligado); excluir com confirmação.
- **+ no editor:** trazer rascunho (entra onde está o cursor, o original fica) e ideia rápida.
- **Copiar para IA** (botão na barra do editor ou no rascunho): o que copiar (este capítulo, livro inteiro, escolher capítulos,
  o rascunho), incluir dados do livro, guia, fichas e ideias "Cocriação IA", pedido pronto (coerência, continuidade, correção, estilo, livre),
  copiar o texto; **colar a resposta** cria um rascunho com a tag "Cocriação IA" (nunca muda o texto original).
- Painel: "para organizar quando quiser" (rascunhos sem capítulo, ideias); backup e exportar livro levam ideias e rascunhos.

## Capítulos, cenas e estrutura (F4)
- Abas no topo do livro: **Capítulos · Rascunhos · Estrutura**.
- **Capítulos:** filtro por situação, totais (capítulos, cenas, palavras), cenas abrem embaixo (▾), **Reordenar** com ▲▼
  (o número acompanha a posição), ⋯ com renomear, duplicar (com as cenas), arquivar (sai da lista e da numeração; "ver" desarquiva)
  e excluir (vai para a lixeira por 30 dias, com as cenas).
- **Página do capítulo:** escrever, situação (Planejado, Em escrita, Rascunho, Em revisão, Concluído), resumo, objetivo narrativo, cenas, rascunhos ligados.
- **Cena** = cartão de planejamento dentro do capítulo (o texto fica no capítulo): título, momento, clima, resumo, modelo opcional
  de 6 perguntas (com "esconder" e contador), subir/descer, excluir, "Escrever no capítulo".
- **Estrutura:** modelo (Livre, Três atos, Jornada do herói, Sete pontos; trocar não apaga nada) e capítulos ligados a cada marco.
- **Lixeira** mostra capítulos excluídos (recuperar ou excluir de vez); o editor agora fica em "Capítulos / Cap. N".

## Relações e ligações (F5, parte 2)
- **Relações** entre personagens: tipo (Família, Amizade, Amor, Rivalidade, Inimizade, Trabalho, Aliança, Outra) e descrição.
  Cria-se pela ficha, pela aba Relações ou pelo +; aparece nas duas fichas; tocar nela muda, abre a outra ficha ou exclui.
- **Ligado a** (em todas as fichas; no evento, **Quem e onde**): liga a outras fichas do livro e aparece nos dois lados.
- Vão junto no backup, em exportar, importar e duplicar livro e no Copiar para IA; ficha na lixeira esconde os vínculos até voltar.

## Fichas no texto (F5, parte 3)
- **`/`** nos capítulos e rascunhos: escolhe ou cria uma ficha sem sair do texto. Renomear a ficha muda o nome em todo o texto.
- Tocar no nome mostra o resumo. **Aparece em**, na ficha, leva aos capítulos, cenas e rascunhos.

## Objetos e eventos (F5, parte 4)
- **Objeto:** categoria, descrição, como é, papel no livro (com quem está, o que esconde…) e história do objeto.
- **Evento:** categoria, quando (antes, durante ou depois da história + texto livre), causa e consequência, o que se sabe, quem e onde.
- A lista de eventos segue a fase e a ordem arrumada em **Reordenar**. No texto: objeto com linha dupla, evento com traço e ponto.

## Guia do livro (F6)
- **16 campos opcionais** em 3 abas (Identidade, Direção, Planejamento), salvos ao digitar, com ✓ nos preenchidos. Título e gênero são os do livro.
- **Ajuda** nos campos vazios: a pergunta escolhida fica como exemplo no campo até você escrever.
- **Sinopse** (3 a 5 frases) é separada da descrição curta do cartão; dá para começar com a descrição.
- **Planejamento** mostra os marcos do modelo com os capítulos ligados; tocar num marco liga ou desliga capítulos (é a mesma Estrutura).
- **Copiar para IA:** botão "Guia do livro", já ligado quando há algo preenchido. O painel mostra quantos campos faltam, sem cobrar.

## Comunidade de exemplo (F12x)
- **Entrar:** ⋮ › Comunidade. Pede a data de nascimento e o aceite da política e das diretrizes. Menos de 12 anos não entra; de 12 a 17,
  **modo protegido** (sem 16+ e 18+); adulto liga o 18+ se quiser, no painel.
- **Feed:** prévias (um trecho sobre a capa) com curtir, salvar e “Ler Cap. N”; filtros Seguindo, Para você e gêneros.
  No Feed, o botão do meio vira **+**: Nova prévia, Publicar capítulo, Publicar livro.
- **Descobrir, livro e autor:** busca, em alta, novos capítulos; página do livro (classificação, avisos, capítulos lidos, prévias), seguir,
  denunciar e bloquear. A leitura usa o mesmo leitor do app, com índice e marcadores. **Salvos:** estante, continuar lendo e prévias.
- **Publicar = guardar uma cópia, neste aparelho.** Escolhe capítulos, classificação, avisos, “o texto é meu” e “feito com IA”. O texto de trabalho
  não muda; se ele mudar depois, o **Meu painel** avisa “mudou desde a publicação” e deixa atualizar ou despublicar.
- **Meu painel:** números de exemplo (com esse aviso), publicações, privacidade, bloqueados e **Sair da Comunidade** (apaga só o que é dela).

## Estrutura
| Pasta / arquivo | O que é |
|---|---|
| `src/data.ts` | modelo de dados e `normalize()` (todo campo novo precisa de padrão aqui) |
| `src/livros.ts`, `src/capitulos.ts`, `src/versoes.ts`, `src/busca.ts`, `src/ideias.ts`, `src/ia.ts`, `src/guia.ts`, `src/comunidade.ts`, `src/cenas.ts`, `src/fichas.ts`, `src/relacoes.ts`, `src/mudancas.ts`, `src/referencias.ts`, `src/refsDoc.ts`, `src/backup.ts`, `src/router.ts` | regras puras, com testes em `src/*.test.ts` |
| `src/db.ts` | banco local (base copiada do CP Hub) |
| `src/ui.tsx`, `src/Topo.tsx`, `src/Texto.tsx`, `src/Importar.tsx` | componentes de tela |
| `src/Editor.tsx` | editor de texto (TipTap, base copiada do CP Hub) |
| `src/telas/` | Biblioteca, NovoLivro, Painel, Escrever, Capitulos, CapituloTela, CenaTela, Estrutura, Guia, Fichas, FichaTela, Relacoes, AbasLivro, Ideias, Rascunhos, RascunhoTela, CopiarIA, Lixeira, Ajustes, EmBreve |
| `src/telas/comunidade/`, `src/BarraComunidade.tsx`, `src/exemplos.ts` | as telas da Comunidade, a barra violeta e os livros inventados |
| `docs/` | Central, especificação, arquitetura, prévias |

## Comandos
`npm test` (testes) · `npm run build` (compilar) · `npm run dev` (rodar no computador).

- Visão completa: [`docs/ESPECIFICACAO.md`](docs/ESPECIFICACAO.md)
- Arquitetura proposta: [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md)
- Painel do projeto: [`docs/CENTRAL.md`](docs/CENTRAL.md)
- Prévias visuais: [`docs/PREVIAS.md`](docs/PREVIAS.md)
