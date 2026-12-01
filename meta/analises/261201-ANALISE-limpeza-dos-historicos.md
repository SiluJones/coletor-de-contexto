# ANALISE — Limpar e padronizar os históricos do CDC

> **Status:** Implementada — aprovada pelo dono em 2026-12-01 («aprovo a opção 2 por movimento») e feita no mesmo dia: DEC-021
> **Data:** 2026-12-01 (data de criacao; nao muda depois)

## Problema

Antes da DEC-015 o dono exportava 5 arquivos por conversa (Lunoda `.json` e `.md`, `(simples).md`, `.cdc.json` e a bruta) e os guardava em `- Histórico - <projeto> (CDC)/`. Hoje o padrão é só bruta + `(simples).md`. Ele quer que os históricos antigos fiquem iguais ao padrão, para economizar espaço e não duplicar [relatado pelo dono, 2026-12-01]. Se nada for feito: três cópias a mais por conversa, que ninguém lê, e um padrão que não se vê nas pastas.

## Restricoes / o que foi medido

Medido em 2026-12-01 pelo chat, só leitura, em todas as áreas da pasta do usuário que têm projetos (Trabalho e Suporte liberados pelo dono nesta conversa; nenhum dado delas registrado aqui além de contagens). Busca por `find <área> -type d -name "*Hist*rico*(CDC)*"`, uma área por vez, sem `timeout`; inventário por script que classifica cada arquivo pelo nome.

- **Onde:** 64 pastas de histórico (63 com arquivos; 1 vazia em `Downloads`, de teste), em 12 áreas.
- **Quanto:** 1.184 arquivos, **545,6 MB**. Por formato: brutas 235 arquivos e 410,6 MB (75%); Lunoda `.md` 239 e 35,0 MB; Lunoda `.json` 235 e 34,0 MB; `.cdc.json` 235 e 33,9 MB; `(simples).md` 240 e 32,0 MB.
- **Por conversa (240):** 234 com os 5 formatos; 1 só com bruta + simples (a mais nova, já no padrão); 1 sem bruta, com `.cdc.json` (a de outubro que já faltava); 4 só com Lunoda `.md` + simples, sem bruta nem `.cdc.json` (área Trabalho).
- **Brutas repetidas da mesma conversa:** nenhuma (uma bruta por `uuid`).
- **A bruta refaz o que sai:** o teste de fidelidade do reprocessar (`CDC_REPROCESS_PAIRS_DIR`, DEC-017) rodou sobre os **235 pares bruta + simples** de todos os históricos, montados por atalho numa pasta só: **235 de 235 iguais** (246 testes verdes). Do `.cdc.json`, a fidelidade de 141 de 141 já estava medida (2026-11-27).
- **Fora das pastas de histórico:** 75 arquivos do CDC soltos em subpastas de notas (tópicos que o dono organizou à parte), 17 deles `.cdc.json` (0,8 MB) com bruta ao lado; uma pasta de histórico sem o sufixo `(CDC)` no nome; uma exportação recente ainda em `Downloads` (bruta + simples).
- **Compressão:** numa amostra de 12 brutas (18,8 MB), o `zlib` nível 6 deixou 25% do tamanho. A compressão do NTFS (transparente, `compact /c`) costuma comprimir menos que o zip — **não medida**.
- **Na pasta-pai do CDC:** `Hey Mother 3 — claude-6f1c333f-….json` é idêntico (sha1) à bruta do histórico do Hey Mother; `cdc-reprocessado/` é o teste do reprocessar de 27/11; `exportacoes-cdc/` (2,2 MB) são exportações de outubro de duas conversas que hoje têm bruta mais nova nos históricos; `capturas-claude/` (9,9 MB) são 7 brutas de outubro de 4 conversas que também têm bruta mais nova nos históricos; `oraculo-lunoda/` (296 KB) são os pares exportados pelo próprio Lunoda.

## Opcoes consideradas

1. **Deixar como está.** Nada se perde, mas fica o problema. Descartada.
2. **Bruta + simples em tudo; o resto sai (recomendada).** Saem 704 arquivos, **102,5 MB** (19%): 235 Lunoda `.json`, 235 Lunoda `.md` e 234 `.cdc.json`. Ficam 480 arquivos, 443,1 MB. Exceções que ficam: o `.cdc.json` da conversa sem bruta (é a fonte dela) e os 4 Lunoda `.md` sem bruta nem `.cdc.json` (nada os refaz). Tudo o que sai se refaz pelo «Reprocessar».
3. **Opção 2 + compactar as brutas em `.zip`.** Chegaria perto de 100 MB no total, mas o «Reprocessar» não lê `.zip`, a busca por texto nas pastas para de funcionar, e cada uso pede descompactar. Descartada como padrão.
4. **Opção 2 + compressão do NTFS nas pastas de histórico** (`compact /c /s`): transparente — o Windows lê e o CDC reprocessa sem mudar nada. Ganho não medido aqui; roda no Windows do dono. Fica como passo opcional, depois da opção 2.
5. **Apagar direto.** Mais rápido, mas sem volta. Descartada: o movimento para uma pasta de descarte custa o mesmo e deixa uma janela para conferir.

## Recomendacao

**Opção 2, por movimento:** em cada área, o chat move o que sai para `<área>/_descarte-cdc-261201/`, mantendo o caminho original dentro dela (12 pastas, uma por área). O dono confere e apaga as 12 pastas quando quiser (ou concede a exclusão ao chat). Junto, a arrumação do que está fora do padrão:
- os 17 `.cdc.json` soltos com bruta ao lado vão para o descarte; as subpastas de tópico ficam onde o dono as pôs;
- a pasta de histórico sem `(CDC)` no nome ganha o sufixo;
- a exportação em `Downloads` vai para o histórico do projeto dela; a pasta vazia de teste em `Downloads` vai para o descarte.

Na pasta-pai do CDC: saem `Hey Mother 3 — …json`, `cdc-reprocessado/` e `exportacoes-cdc/` (com os docs que citam esta última corrigidos); `capturas-claude/` sai se o teste do normalizador passar a apontar para os históricos (235 brutas em vez de 7), com `CONTEXT`, `CLAUDE.md` e o CEREBRO atualizados; **`oraculo-lunoda/` fica** — é o único gabarito do exportador Lunoda.

## Riscos

- **Mover a coisa errada.** Defesa: a lista do movimento sai do inventário (arquivo por arquivo, com a regra que o pôs na lista); conferência depois — o número de arquivos em cada histórico tem de ser 2 por conversa (3 nas exceções), e o teste de fidelidade roda de novo sobre os históricos já limpos.
- **O dono ainda usar um Lunoda `.md` ou `.cdc.json` antigo.** Sinal: um projeto citar esses arquivos (a varredura de 2026-11-26 não achou nenhum). Defesa: a janela do descarte.
- **Bruta mais nova sem o que a antiga tinha** (mensagem apagada no claude.ai entre as exportações): só pesa no `capturas-claude/`, onde há brutas antigas; os históricos não têm brutas repetidas.

## Ponto de decisao

Aprova a opção 2 por movimento (os 704 arquivos dos históricos + a arrumação fora do padrão + a pasta-pai do CDC, com o `capturas-claude/` trocado pelos históricos no teste e o `oraculo-lunoda/` mantido)?
