---
description: Mostra onde o BookStation parou e qual é o próximo passo (não constrói nada)
---
O Leonardo está começando uma sessão do **BookStation**. Situe-o em português simples. **Não construa nem altere nada.**

Confira em silêncio, só neste repositório (nunca no Central Pessoal), sem ler o código nem rodar testes:
1. `git fetch origin main` e leia a `docs/CENTRAL.md` da `main` (`git show origin/main:docs/CENTRAL.md`): Situação, Fila aprovada e Caixa de entrada.
2. PRs abertos: `gh api "repos/{owner}/{repo}/pulls?state=open&per_page=100"`.
3. `git status --short` e `git log origin/main..HEAD`: trabalho desta sessão que ainda não está na `main`.

Responda em no máximo 6 linhas:
- **Onde paramos:** versão e último item feito.
- **Para mesclar:** link de cada PR aberto, ou «nada».
- **Próximo da fila:** item, tamanho (P, M ou G) e se a prévia dele está aprovada.
- **Falta decidir:** o que espera resposta dele, ou «nada».
- Uma pergunta só, com a sua recomendação do que fazer agora.

Se alguma conferência falhar (ex.: sem acesso ao GitHub), diga qual; não suponha o resultado.
