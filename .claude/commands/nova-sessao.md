---
description: Monta a mensagem pronta para abrir uma sessão nova do BookStation
argument-hint: "[assunto da próxima sessão]"
---
Monte a mensagem para o Leonardo **colar numa sessão nova** deste repositório, sobre: $ARGUMENTS
(se vier vazio, use o próximo item pendente desta conversa ou da Fila aprovada em `docs/CENTRAL.md`).

Antes, confira em silêncio:
1. Tudo desta sessão está enviado (`git status`, nada sem push) e o PR dela está mesclado ou com o link pronto.
2. O que já está decidido sobre o assunto (em `docs/CENTRAL.md`, `docs/PREVIAS.md` ou nesta conversa) e o que falta decidir.

**Nome da sessão:** se continua o mesmo assunto, use **o mesmo nome desta sessão**; só assunto novo ganha nome novo. O app dá o nome pelas primeiras palavras da mensagem: por isso ela **começa só com o nome**, sozinho na primeira linha, sem rótulo nem pontuação.

Responda **só** com:
- **«Nome da sessão nova:»** + o nome;
- **«Mescle antes:»** + link do PR, se houver PR aberto desta sessão;
- o bloco pronto para copiar, com no máximo 13 linhas e **sem** histórico da conversa:

```
<nome da sessão>
Projeto: BookStation. Leia o CLAUDE.md e a docs/CENTRAL.md e siga as regras de ouro.
Tarefa: <o que fazer, em uma ou duas frases>
Tamanho: <P | M | G>, <motivo em poucas palavras>
Já decidido: <decisões que importam; código do item na Central; link da prévia e se está aprovada>
Falta decidir: <perguntas abertas, ou «nada»>
Arquivos/dados: <onde está o que importa; arquivos a anexar de novo, se precisar>
Ao terminar: "Mescle agora:" + link do PR, e diga se a sessão já pode ser excluída.
```

- por último, uma linha: **«Esta sessão já pode ser excluída: digite /excluir-sessao.»**, só se os critérios do `/encerrar-sessao` estiverem cumpridos; senão, **«Ainda não excluir esta sessão:»** + o que falta.
