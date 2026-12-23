# Propostas: comandos de sessão e editor v2 (23/12/2026)

> Situação: **comandos (parte A) feitos** em 23/12/2026. **Editor v2 (parte B): prévia aprovada e E1 a E6 feitos** (v0.6.0, 23/12/2026). Falta só o E7 (nota do autor).
> Ideias vistas no CP Hub (só leitura) e **copiadas/adaptadas** para cá. Os dois projetos continuam independentes.

## A. Comandos de sessão (`.claude/commands/`, não mexem no app) · P
| # | Comando | O que faz | Origem |
|---|---|---|---|
| S1 | `/iniciar-sessao` | Abre o trabalho: lê a Central e responde em até 6 linhas: situação, PR esperando mesclar, próximo item da fila e o que falta decidir. Não constrói nada. | novo |
| S2 | `/nova-sessao [assunto]` | Monta a mensagem pronta para colar numa sessão nova (nome, tarefa, tamanho, decidido, falta decidir). | CP Hub |
| S3 | `/encerrar-sessao` | Só confere se dá para excluir: tudo enviado, PR mesclado, publicação certa, pendências na Central. | CP Hub |
| S4 | `/excluir-sessao` | Confere PR e envios; sem nada aberto, **arquiva** a sessão atual (dá para desarquivar). Com algo aberto, diz o que falta. | CP Hub |

**Diferenças para o CP Hub:**
- Os textos falam só do BookStation e só olham este repositório.
- Mesclar é sempre do Leonardo, até em PR só de documentos (no CP Hub o Claude mescla esses). O `/encerrar-sessao` pode abrir o PR das pendências, mas espera a mesclagem.
- S4 arquiva só a sessão atual, nunca outra.

## B. Editor v2 (prévia: `docs/previas/editor-v2.html`)
Base: PR #6 (v0.5.1, faixa colada no teclado), mesclado em 23/12/2026.

| # | Item | Origem | Tam. |
|---|---|---|---|
| E1 | Barra em uma linha que rola, também no computador; Desfazer e Pronto fixos | CP Hub (E82) | M |
| E2 | Menu Estilo compacto, colado na barra, sem fechar o teclado; Aa no mesmo formato | CP Hub (E82/E83) | junto do E1 |
| E3 | Checklist; subir e descer o parágrafo | CP Hub | P |
| E4 | Buscar, histórico, modo foco e atalhos vão para o ⋮ do topo | CP Hub | P |
| E5 | Botão de travessão para diálogos | novo | P |
| E6 | Buscar e trocar no capítulo (com desfazer) | novo | P |
| E7 | Nota do autor: bloco que não sai no leitor, na contagem nem no Copiar para IA | novo | M |

**Ordem sugerida:** mesclar o PR #6 → S1 a S4 → E1 a E6 juntos (v0.6.0) → E7 → F5.

**Do CP Hub que fica de fora:** card de vídeo, cor do cartão, cor do texto e link (não ajudam a escrever livro).
Imagem no texto fica para a fase das imagens (F7).

## Ligações
- Rascunhos usam o mesmo editor: conferir a barra nas duas telas.
- E7 afeta `ia.ts`, contador de palavras, busca e o futuro leitor (F8).
- O `/` da F5 entra na mesma linha da barra.
- Textos já escritos continuam abrindo: só entram tipos novos de bloco.
