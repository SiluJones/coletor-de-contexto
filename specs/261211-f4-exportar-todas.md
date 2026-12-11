# SPEC — F4: exportar todas as conversas da conta

> Escolha do dono em 2026-12-11: «vamos de (A) exportar todas as conversas da conta, com a sessão de agente pelo identificador». Gravado e validado pelo chat, sem WO (método C, DEC-016); decisão DEC-026.

## Problema
O dono exporta uma conversa por clique e apaga as conversas depois de exportar (medido em 2026-12-10: 22 conversas não arquivadas na conta, uma por Projeto na maioria). O lote por Projeto economizaria pouco; o uso real é «exportar tudo antes da faxina».

## O que foi medido (2026-12-11, no Chrome do dono, só leitura)
- `chat_conversations_v2?limit=100&offset=0&archived=false` lista 23 conversas; as 23 respondem 200 em `chat_conversations/{uuid}` — inclusive as 11 com `workspace_session_id` (conversa de chat ligada a um ambiente), que NÃO são o caso do «mapsmith 13».
- Sessões `cowork-remote` (`/v1/code/sessions?tags=cowork-remote`) que não aparecem na lista de conversas: 1 («Reclamação para Anthropic»). Essas o lote busca direto pelo id da sessão (`cse_…`), sem depender do título.
- O identificador `workspace_session_id` não resolve a sessão de agente aberta numa aba (o «mapsmith 13» não está na lista de conversas): a exportação de UMA sessão pelo popup continua pelo título da aba (DEC-025).

## Decisões
- Popup aberto em qualquer página do claude.ai: botão «Exportar todas as conversas». O trabalho roda no service worker da extensão (o popup pode fechar), dentro da aba onde o popup foi aberto (a permissão `activeTab` dela); a aba não deve mudar de página durante o lote.
- Lista: as conversas não arquivadas de todas as organizações com chat + as sessões `cowork-remote` que não estão nessa lista. Uma por vez, 1,5 s entre uma e outra (DEC-007: sob demanda, com intervalo).
- Cada conversa sai como no «Exportar»: os formatos marcados nas configurações, na subpasta do modelo (DEC-022), a bruta primeiro. Erro numa conversa não para o lote: entra no resumo final.
- Progresso e resumo em `chrome.storage.session` (`cdc.batch`): o popup mostra quando está aberto; reaberto, mostra o resumo da última rodada.
- Sessão sem uuid de chat conhecido: a bruta guarda o id da sessão como `uuid` e o `session_url` como `url`; o link do simples aponta para ele.

## Fora de escopo
- Pular conversas já exportadas, e o modo «continuar entrada».
- Conversas arquivadas (a conta não tem nenhuma hoje).

## Critérios de aceite
- [ ] Lista, plano e arquivos de cada conversa com teste (partes puras); busca da sessão por id com teste.
- [ ] `npm run check` verde.
- [ ] Roteiro do dono: (1) abrir o popup em `claude.ai/recents` e clicar «Exportar todas»: o popup mostra o progresso (n de N); (2) fechar o popup no meio e reabrir: o progresso continua; (3) no fim, cada conversa tem `(simples).md` + `cdc-raw/…json` na subpasta do seu histórico, e o resumo diz quantas saíram e quais deram erro; (4) a «Reclamação para Anthropic» saiu.
