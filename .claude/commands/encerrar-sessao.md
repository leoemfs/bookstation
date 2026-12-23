---
description: Confere se esta sessão do BookStation já pode ser excluída (só confere, não arquiva)
---
Confira se **esta sessão já pode ser excluída** e responda em no máximo 6 linhas. Não arquive a sessão.

Verifique, só neste repositório e sem rodar testes:
1. `git status`: nada sem commit e nada sem push.
2. `git fetch origin main` e o branch desta sessão está contido na `main` (`git merge-base --is-ancestor HEAD origin/main`), ou seja, o PR foi mesclado.
3. Não há PR aberto desta sessão (`gh api "repos/{owner}/{repo}/pulls?state=open&per_page=100"`).
4. Se a mudança tinha versão nova, a publicação (`deploy.yml`) da `main` terminou com sucesso.
5. Pendências e decisões desta conversa estão na `docs/CENTRAL.md`. Se não estiverem, registre no branch da sessão, abra um PR só de documentos e mande o link. **Quem mescla é sempre o Leonardo**, até em PR só de documentos.

Responda:
- **«Esta sessão já pode ser excluída: digite /excluir-sessao.»** + uma linha do que foi entregue (versão e PR); ou
- **«Ainda não:»** + o que falta e como resolver (ex.: «mesclar o PR …»).

Se alguma conferência falhar, diga qual e responda «Ainda não». Se houve arquivos anexados, lembre que eles somem com a sessão.
