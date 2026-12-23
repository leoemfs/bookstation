---
description: Sem PR nem envio pendente, arquiva esta sessão do BookStation
---
O Leonardo quer **arquivar esta sessão**. Digitar este comando já é a autorização: não pergunte de novo.

**1. Há algo aberto desta sessão?** Confira em silêncio, só isto e só neste repositório:
- **PR aberto:** `gh api "repos/{owner}/{repo}/pulls?state=open&per_page=100"`. É desta sessão se saiu de um branch usado nela, se foi aberto por ela ou se a descrição tem o link dela (`claude.ai/code/session_…`).
- **Trabalho fora da `main`:** `git fetch origin main`; `git status --short` e `git log origin/main..HEAD` precisam vir vazios.
- Se uma conferência falhar, não dá para saber: não arquive e diga o motivo.

**2. Há algo aberto:** não arquive. Responda **«Ainda não:»** + o link do PR para mesclar, ou o que falta enviar. Não mescle nem descarte nada. Pare aqui.

**3. Não há nada aberto:** arquive.
- Pegue o id e o nome **desta** sessão com `get_session` (ferramenta `claude-code-remote`, sem `session_id`).
- Escreva antes, porque depois a sessão fecha: **«Arquivando «<nome>»: nada pendente.»**
- Chame `archive_session` com esse id. É a última ação.

Regras:
- Arquive **só esta sessão**, nunca outra (nem as do Central Pessoal).
- Arquivar não apaga: a sessão fica só para leitura e pode ser desarquivada.
- Se a ferramenta não existir ou falhar, diga isso e peça para ele arquivar pelo menu da sessão no app.
