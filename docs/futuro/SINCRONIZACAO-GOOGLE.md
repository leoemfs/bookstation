# Sincronização com a conta Google (F10; ideia de 18/11/2026)

**Situação (29/12/2026):** prévia (P12, https://claude.ai/artifact/UruHCFcaP8uoHHcuxeAQ7S), **aprovada com as opções recomendadas**. **Parte 1 construída** (v0.19.0): os dados já guardam as datas e o que foi excluído. Nada vai para a internet ainda.
**Decidido:** guarda os dois textos · imagens vão junto · linha na Biblioteca quando falta um toque · um Gmail só dos apps, com o Gmail de hoje como segundo dono.

## A ideia
Entrar com a conta Google para ter os mesmos livros no celular e no computador (PWA instalado
nos dois), do jeito que o CP Hub já faz.

## Como funciona (o mesmo modelo do CP Hub)
- O app guarda uma cópia dos dados na **pasta escondida do app no Google Drive da própria pessoa**
  (`drive.appdata`). O app só enxerga essa pasta, nada do resto do Drive.
- Cada aparelho salva e baixa a cópia mais nova. **Não precisa de servidor nosso**, e os textos
  ficam com a pessoa, não com a gente.
- No CP Hub isso está em `src/drive.ts` e `src/cloud.ts`: dá para **copiar** a ideia e o código
  para cá (nunca importar de lá).
- Imagens pesam: ocupam o espaço do Drive da pessoa (15 GB grátis). Comprimir ao salvar.
- Livros com muitos capítulos: em vez de um arquivo só, um arquivo por livro (e imagens separadas),
  para não reenviar tudo a cada mudança.

## O Gmail só para os apps
Boa ideia. Esse Gmail vira o **dono** dos projetos no Google Cloud (onde se cria o "login com Google").
- **Um projeto do Google Cloud por app** (BookStation separado do CP Hub), todos no mesmo Gmail.
  Assim um não afeta o outro, coerente com a regra de manter os dois independentes.
- Cada projeto tem uma **tela de consentimento** (nome do app, contato, link da política de privacidade). Enquanto está **"em teste"**,
  só até 100 pessoas cadastradas entram, e a permissão **vence a cada 7 dias**. Por isso, depois de testar, **publicar** o projeto.
  A permissão da pasta do app é das simples ("não sensível") e não passa pela revisão pesada; para mostrar nome e logo na janela, o Google pede uma conferência da marca.
- O mesmo Gmail pode ser dono da conta da IA (ver `IA.md`) e de um Supabase/Firebase (ver `COMUNIDADE.md`).

## Atenção sobre o CP Hub
Se um dia o projeto do Google do **CP Hub** for passado para o Gmail novo, o "ID de login" muda e
quem usa o CP Hub precisaria entrar de novo. **Nada disso será feito agora** e só com pedido explícito.

## Para a comunidade
Se a comunidade existir, o login Google serve para as duas coisas: sincronizar (Drive da pessoa)
e entrar na comunidade (servidor). São permissões separadas, pedidas só quando a pessoa usar cada uma.

## O que foi conferido para a prévia (29/12/2026)
- **O acesso do Google dura cerca de 1 hora** e, sem servidor nosso, só se renova com um toque da pessoa: o Google não deixa mais renovar sozinho.
  Por isso a prévia tem a situação "Falta um toque". Sem o toque, o app funciona igual e guarda tudo no aparelho.
- O CP Hub já funciona assim (login no navegador, espera uns segundos depois de cada mudança, confere ao abrir, ao voltar e a cada 5 minutos).
  Lá, no mesmo item mudado nos dois, **vale o mais novo e o outro se perde**. Para capítulo de livro a sugestão é outra: guardar os dois.
- Os dois apps ficam no mesmo endereço (`leoemfs.github.io`), mas com projetos do Google, pastas do Drive e nomes de dados separados. Nenhum lê o que é do outro.
- Fontes: [modelo de acesso do Google](https://developers.google.com/identity/oauth2/web/guides/use-token-model),
  [renovação](https://developers.google.com/identity/oauth2/web/guides/overview), [permissões do Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth),
  [modo em teste](https://support.google.com/cloud/answer/15549945).

## Para quando for construir
**Em 3 partes, uma sessão por parte:**
1. ~~**Preparar os dados**~~ **feito na v0.19.0** (29/12): data de cada mudança, parte por parte, e registro do que foi excluído de vez. Como funciona: `docs/ARQUITETURA.md`, "Datas de mudança e excluídos".
2. **Conta, textos e "mudou nos dois"**: entrar, juntar, nuvem no alto, tela da conta, sair.
3. **Imagens** e "tirar os livros deste aparelho".

**Para a parte 2, a partir do que a parte 1 deixou:**
- Os dados que chegam da nuvem **não** passam por `carimbar()`: já trazem as datas deles, e carimbar de novo faria tudo parecer mudado agora.
- Um registro em `excluidos` só apaga o item se a data dele for **igual ou mais nova** que `ultimaMudanca(item)`. Se o item mudou depois, ele fica.
- **Falta decidir:** ao juntar um aparelho pela **primeira vez**, o que fazer com um livro que um excluiu e o outro ainda tem (sugestão: não apagar sozinho, perguntar).
- Comparar os textos depois do `normalize()`: o nome de uma ficha renomeada só é trocado no texto ao abrir o app.
- A mesma ligação criada nos dois aparelhos tem dois ids: `normalize()` já deixa uma só por par de fichas.
- O Histórico se junta por id e depois passa pela regra das 20 automáticas. A Comunidade e os Ajustes ficam em cada aparelho (P12).

**Cuidados:**
- Um arquivo por livro no Drive, imagens separadas e uma lista com a data de cada um, para só mandar o que mudou.
- O texto que perde a vez entra no Histórico como versão **com nome** ("Do celular, 14:31"): as automáticas são apagadas depois de 20.
- Rascunho, ficha e guia não têm Histórico: decidir onde fica o outro texto deles (sugestão: na lista "Mudou nos dois aparelhos" da tela da conta, por 30 dias).
- **Restaurar backup** com a conta ligada vale para os dois aparelhos: avisar antes.
- Aparelho com o app **mais antigo** não pode gravar por cima de dados do mais novo: pedir para atualizar.
- Livro **importado** de arquivo ganha outra identidade: ao juntar, aparece repetido.
- Atualizar junto: a frase "ficam só neste aparelho" em Ajustes, a Política de privacidade e o guia "Guardar seus livros".

**O que o Leonardo faz uma vez antes da parte 2 (uns 10 minutos, com o passo a passo na hora):** criar o Gmail dos apps e pôr o Gmail de hoje como segundo dono, criar o projeto **BookStation** no Google Cloud,
ligar a API do Drive, preencher a tela de consentimento com a permissão `drive.appdata`, criar o cliente para `https://leoemfs.github.io` e mandar o **ID do cliente**
(não é senha; a "chave secreta" nunca se manda).
