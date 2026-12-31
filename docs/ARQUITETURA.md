# Arquitetura proposta

## Decisão principal: cada livro é um universo
Todo registro (capítulo, cena, rascunho, ideia, personagem, local, clima, imagem, relação) guarda o
`livroId`. Consultas sempre filtram por livro. Assim os livros nunca se misturam e um livro pode ser
exportado/importado sozinho.

## Pilha (a mesma do CP Hub, para poder copiar peças)
- React + TypeScript + Vite, PWA publicado no GitHub Pages.
- Dados no aparelho (IndexedDB), com **backup em arquivo** desde o início (imagens pesam).
- Editor: TipTap (o mesmo do CP Hub), documento salvo em JSON.
- Regras puras em `src/*.ts` com testes `node:test`.

## Modelo de dados (rascunho)
| Tabela | Campos principais |
|---|---|
| livros | id, titulo, generos[], descricao, capa, situacao, roteiro, estrutura{marco → capítulos}, guia{campo → texto} (campos em `src/guia.ts`; título e gênero não se repetem lá), referencia? (id da imagem), criadoEm, editadoEm, excluidoEm |
| capitulos | id, livroId, ordem, titulo, conteudo(JSON), resumo, objetivo, situacao, fichas[] (ids ligados à mão; as citadas no texto não precisam estar aqui) |
| cenas | id, livroId, capituloId, ordem, titulo, texto, local, momento, clima, objetivo, conflito, resultado, fichas[] (quem participa) |
| rascunhos | id, livroId, titulo, conteudo, tags, situacao, capituloId? |
| ideias | id, livroId, texto, criadoEm, destino? |
| fichas | id, livroId, tipo (personagem/local/clima/objeto/evento), nome, categoria, ficticio, dentroDe? (local que contém), fase (antes/durante/depois) e ordem (só valem no evento; a data é texto livre em campos.quando), resumo, campos{…}, cor, arquivada, excluidoEm (seções e campos em `src/fichas.ts`), foto? (id da imagem) |
| relacoes | id, livroId, deId, paraId, tipo, descricao, criadoEm, editadoEm (uma só para as duas fichas; regras em `src/relacoes.ts`) |
| ligacoes | id, livroId, aId, bId (“Ligado a”, sem lado certo) |
| imagens | id, livroId, arquivo (id do arquivo), titulo, categoria, descricao, tags, largura, altura, bytes, fichas[], capitulos[], cenas[], excluidoEm, criadoEm, editadoEm (regras em `src/imagens.ts`) |
| historico | id, livroId, alvoId, conteudo, data |
| excluidos | tabela, id, livroId, em (o que saiu de vez; ver “Datas de mudança”) |
| comunidade (um só, não é lista) | nascimento e aceites, perfil (nome, frase), publicacoes[] (cópias), previas[], curtidas/salvos/seguindo/bloqueados (ids), lendo{livro → onde parou}, privacidade (regras em `src/comunidade.ts`) |

`excluidoEm` em tudo = lixeira (recuperar em vez de apagar de vez).
Todo registro das listas de cima (menos o histórico) tem também `mudou`, com as datas da sincronização.

## Datas de mudança e excluídos (F10 parte 1, v0.19.0)
Prepara os dados para juntar dois aparelhos; nada disso aparece na tela. Regras em `src/mudancas.ts`, com testes.
- **Um lugar só:** `mudar()` (`src/App.tsx`) passa toda mudança por `carimbar(antes, depois)`, que compara os dois e põe as datas. As telas e as regras
  **não** preenchem nada. Campo novo já entra sozinho; **lista nova** precisa entrar em `TABELAS` (`src/data.ts`) e em `DONOS` (`src/mudancas.ts`).
- **`mudou` = uma data por parte:** `tudo` vale para o que não tem data própria; depois `conteudo`, `ordem`, `titulo`… No guia, nos campos da ficha, na estrutura e na
  leitura, uma data por item (`guia.premissa`, `lendo.onde`, `lendo.marcas`). Ler com `dataDe(registro, parte)`. **0 = não se sabe** (mudanças de antes da v0.19.0 que não deixavam data).
- **`editadoEm` continua sendo o que a pessoa vê** (“última edição”, ordem dos rascunhos): reordenar ou ler não mexe nele.
- Gravar igual ao que já estava não conta. Palavras, caracteres e trecho não têm data: acompanham `conteudo`.
- Toda mudança fica mais nova do que o que ela mudou, mesmo com o relógio do aparelho atrasado.
- **`excluidos`:** o que a pessoa apagou de vez, e o que venceu na Lixeira (com a data da última mudança, não a do dia da limpeza: se foi recuperado no outro aparelho, a recuperação vale).
  O que sai junto com o dono (capítulos de um livro, cenas de um capítulo, vínculos de uma ficha) não entra: basta o dono.
- O que o app arruma sozinho depois (nome no lugar da ficha apagada, imagem que some do texto) não ganha data: cada aparelho refaz igual.
- **Backup:** leva `mudou` e `excluidos`; backup antigo abre igual. Ao restaurar, o que volta deixa de estar em `excluidos` e fica mais novo que a exclusão.

## Arquivos das imagens (`src/arquivos.ts`)
Ficam **fora** dos dados, no mesmo banco, em duas chaves: `img:<id>` (inteira, até 1600 px, JPEG) e `mini:<id>` (para a grade). Um arquivo
nunca é alterado: trocar cria outro. Livro duplicado usa os mesmos arquivos; o arquivo só sai do aparelho quando nenhuma imagem usa mais
(as da lixeira contam). `livro.referencia` e `ficha.foto` guardam o id da imagem; `arrumarImagens()` tira o que aponta para nada.
No backup, os arquivos vão em `arquivos` (`{id: {cheia, mini}}`, em texto); ao restaurar, eles entram antes dos dados: se não couberem, nada muda.

## Imagem no texto (F7 parte 2, v0.17.0)
É um nó `imagem` do documento, com `{id, tamanho, legenda}`: o arquivo e o formato vêm da galeria. Fica **só no primeiro nível**, entre blocos
(nunca em lista ou citação); por isso o editor usa um documento próprio, `(block | imagem)+`.
- `src/imagensDoc.ts`: regras dentro do documento (ler, conferir, trocar ids, listar). `src/ImagemTexto.tsx`: o nó no TipTap e as opções.
  `src/textoEditor.ts`: onde ela entra, digitar com ela marcada, apagar encostado nela. `src/TextoLeitura.tsx`: ela na página do leitor.
- **Vale uma letra** (`LETRA_IMAGEM`) nas contas do leitor e do editor; a legenda não conta. Mudou um lado, mudar o outro: `paginas.ts`, `letrasDe` (`leitura.ts`)
  e `posDaLetra`/`letrasAntes` (`textoEditor.ts`).
- **Lixeira:** o nó continua e só não aparece na leitura. **Excluída de vez** (ou de outro livro): `arrumarImagens()` tira o nó.
- **Copiar, importar ou duplicar livro:** os ids são trocados junto com a galeria (`src/backup.ts`).
- O lugar da imagem na página é reservado pelo formato (`--r`) antes de o arquivo abrir: assim a divisão das páginas não muda depois.

## Referências `/`
Viram um nó `ref` do editor com `{id, tipo, nome}` (não texto). O que vale é o `id`; o `nome` é só reserva, e
é trocado pelo nome atual da ficha ao carregar os dados e ao abrir o texto. Por isso renomear não quebra e o
texto nunca perde a palavra. **Conexões reversas** ("Aparece em") = varrer os documentos do livro atrás desses
ids, com o resultado de cada documento guardado em memória (não há índice salvo).
- `src/refsDoc.ts`: regras dentro do documento (conferir nomes, trocar ids, listar). `src/referencias.ts`: "Aparece em",
  fichas do capítulo e da cena, opções do menu `/`, resumo da ficha. `src/Referencia.ts`: o nó no TipTap.
- **Lixeira:** a referência continua. **Ficha excluída de vez** (ou de outro livro): vira texto comum com o último nome,
  em capítulos, rascunhos e versões do histórico.
- **Copiar, importar ou duplicar livro:** as fichas ganham id novo, então as referências e as listas `fichas[]` são refeitas
  (`src/backup.ts`). Campo novo que guarde id de ficha precisa entrar aí também.

## Navegação e o voltar do celular
Cada tela aberta é uma entrada do histórico, e `src/trilha.ts` guarda a lista (regras puras, com testes). `ir()` (`src/store.tsx`)
volta até a tela se ela já está na trilha, em vez de empilhar de novo; a seta ‹ (`subir()`) nunca empilha. Uma folha aberta
(`Sheet`) ocupa uma entrada a mais. Por isso, **navegar sempre por `ir()` ou `subir()`**, nunca mexendo em `location.hash`.

## Barra de baixo, menus e vidro fosco (N1, v0.12.0; barra única na v0.20.0)
- **Cada atalho num lugar só:** o que está na barra não entra na gaveta (`AREAS_GAVETA`, em `src/areas.ts`) nem no ⋮. A barra da Comunidade (`BarraComunidade.tsx`) usa o mesmo desenho.
- `src/Barra.tsx`: a barra, a gaveta e tudo o que o + abre. As regras (botão aceso, “Continuar”) ficam em `src/navegacao.ts`, com testes.
- `src/Topo.tsx`: toda tela usa `<Topo>`, que já põe o ⋮. Ações da tela entram em `menu`; a busca, em `busca` (fica por último).
  Tela nova com função extra: pôr no ⋮, não espalhar botões. ‹ de Ajustes, Comunidade e Lixeira volta para onde a pessoa estava (`recuar()`).
- `MenuLista` (`src/ui.tsx`) é o menu do ⋮ e do +. Fecha tocando fora, com Esc, com o voltar do celular e ao puxar para baixo.
- `<Vidro />` é o fundo fosco. É maior que a peça e tem a sobra cortada, porque perto da borda o navegador deixa de embaçar.
  Desligado em Ajustes, vira fundo sólido (`data-vidro='nao'`). Formulários (`Sheet`) têm sempre fundo sólido.
- Cores em `src/styles.css`: `--accent` preenche; `--accent-text` escreve (no tema claro o dourado puro não dá para ler).

## Tutoriais de uso (N2, v0.13.0)
- `src/tutoriais.ts`: todos os textos (`PASSOS` da barra, `GUIAS` das áreas) e as regras, com testes. **Mudou uma tela? Conferir o guia dela aqui.**
- `src/Tutoriais.tsx`: balão, janela do guia e cartões (`<ConviteBarra>`, `<CartaoGuia id>`). `src/telas/ComoUsar.tsx`: a lista (`#/ajuda`).
- `src/sinais.ts`: recados entre a barra, o ⋮ e o tutorial. A barra e o ⋮ contam o que abriu e fechou (`fatos`); “Próximo” manda abrir ou fechar (`ordens`).
- O anel e o lugar do balão são só CSS, por `body[data-tutorial]`. Área nova: pôr em `GUIAS`, em `guiaDaTela` e o cartão na tela.
- Vistos e dispensados ficam em `ajustes` (entram no backup).

## Leitor (F8, v0.14.0)
- `src/telas/Leitor.tsx`: a tela (`#/livro/<id>/ler`). `src/TextoLeitura.tsx`: o texto como num livro. `src/leitura.ts`: regras, com testes.
- `src/paginas.ts`: as páginas são **colunas** do tamanho da tela; virar é andar uma coluna. Um capítulo por vez.
- **O lugar é uma posição no texto** (letras antes dele), nunca o número da página, que muda com a letra e a tela. Fica em `livro.lendo`
  (onde parou e marcadores), com um pedaço do texto para achar o lugar se o capítulo mudar. Ler não muda a data de edição do livro.
- O que não é texto do livro (⁂, ☐) é desenhado pelo CSS: assim as letras contadas aqui batem com as do editor (`posDaLetra`, `letrasAntes`).
- `livro.lendo.onde` guarda também até onde a página à vista chegou (`ate`, de `de` letras). Com isso `andamentoLeitura` diz ao Painel se a pessoa
  nunca leu, está no meio (com a mesma % do leitor, `porcento`) ou terminou. Texto novo de 200 letras ou mais reabre uma leitura terminada.
- Aparência em `ajustes.leitura`, separada da do editor e igual para todos os livros.
- Quem abre num ponto certo usa `ativo.ler` (`editorAtivo.ts`); “Editar este trecho” usa `ativo.alvo.letra`.

## Comunidade de exemplo (F12x, v0.18.0)
- **Sem servidor:** nenhuma tela da Comunidade usa a internet. `src/exemplos.ts` tem os livros e autores inventados (textos fixos no código, não vão para o banco nem para o backup).
- `src/comunidade.ts`: regras puras, com testes. `vitrine()` junta exemplos e publicações da pessoa e já esconde o que ela não pode ver
  (idade, 18+, bloqueados, livro na lixeira). **Toda tela lê da vitrine**, nunca direto dos dados.
- Publicação = cópia em `dados.comunidade.publicacoes`. `arrumarComunidade()` roda ao abrir o app e a cada mudança, para tirar o que ficou sem livro.
- Rotas `#/comunidade/...` em `src/router.ts` (`com('livro', id)`). Cor violeta: `data-ambiente='comunidade'` no `<html>`, que troca as variáveis de cor em `src/styles.css`.
- A leitura usa o mesmo `Paginas` de `src/telas/Leitor.tsx`; muda só de onde vêm os capítulos e onde fica guardado o lugar.
- **Comunidade real (F12):** trocar `exemplos.ts` e as gravações por um servidor. As telas podem ficar, mas conferir antes a F12a (diretrizes e LGPD).

## O que reaproveitar do CP Hub (copiando, nunca importando)
| Peça do CP Hub | Uso aqui |
|---|---|
| `src/modules/estudos/Editor.tsx` (TipTap, barra em 2 linhas + "Mais", salva sozinho) | base do editor; somar fontes, cor de página, `/` comandos |
| `src/ui.tsx` (Sheet, Fullscreen, Segmented, Toggle, Progress, notify, Chips) | componentes de tela |
| `src/styles.css` (tokens preto/verde, cartões) | ponto de partida do visual (tom próprio do livro) |
| `src/router.ts` + `src/navStack.ts` (rotas por hash, voltar do celular) | navegação com trilha |
| `src/BarPull.tsx` + `src/moduleBar.ts` (barra de baixo e gaveta) | copiado o desenho: gaveta e medidas (N1); desde a v0.20.0 a barra é uma peça só (P13) |
| `src/db.ts` / `normalize()` de `src/data.ts` | banco local e dados antigos |
| `public/sw.js` + manifest | PWA offline |

**Integridade do CP Hub:** só leitura. Copiar arquivos não altera nada lá; nenhuma dependência entre
os dois repositórios. Não há risco para o CP Hub.

## Riscos a cuidar
- Imagens no celular ocupam espaço: comprimir ao salvar e avisar o tamanho.
- Dados só no aparelho: backup fácil (e, depois, sincronizar).
- Efeito de folhear e mapa de relações são caros: ficam para fases finais.
