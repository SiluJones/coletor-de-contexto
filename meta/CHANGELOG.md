# CHANGELOG

> Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/) e versionamento [SemVer](https://semver.org/lang/pt-BR/).
> **Cresce**: entradas novas no topo. Registra só o que foi de fato concluído/entregue.

## [Não lançado]

## [0.5.0] — 2026-12-11
Exportar todas as conversas da conta de uma vez, com o lote seguindo de onde parou se for interrompido.

### Adicionado
- «Exportar todas as conversas da conta» no popup, em qualquer página do claude.ai: as conversas não arquivadas e as sessões de agente fora da lista, uma por vez com 1,5 s entre elas, cada uma na subpasta do seu histórico; roda no service worker, com o progresso no popup (DEC-026).
- Lote parado no meio (aba fechada, extensão desligada pelo Chrome) continua de onde parou pelo botão «Continuar o lote», em vez de recomeçar e baixar de novo; o resumo diz o motivo de cada erro (DEC-026, emenda).

### Conferido
- Lote e «Continuar o lote» — conferidos pelo dono no navegador em 2026-12-11 [relatado pelo dono]. Release publicada pelo dono em 2026-12-11, conferida pela API em 2026-12-12.

## [0.4.0] — 2026-12-03
Exportar direto para a pasta do histórico, com um popup de um botão só — e as sessões de agente (Cowork remoto) também. Fecha a F2.

### Adicionado
- Sessões de agente (Cowork remoto) exportam: a busca acha a sessão pelo título da aba e grava a bruta como embrulho dos eventos; o simples mostra pedidos, respostas, perguntas ao dono com as respostas, arquivos entregues e escritos. «Copiar» e «Reprocessar» também as leem (DEC-025).
- «Pasta em Downloads» (na página de configurações): o «Exportar» grava numa subpasta com modelo, padrão `- Histórico - {projeto} (CDC)` (`{projeto}` = título sem o número do fim), com a bruta em `cdc-raw/` dentro; vazio = direto em `Downloads` (DEC-022).
- Ícone próprio da extensão: folha com balão sobre fundo verde-petróleo, em 16, 32, 48 e 128 px (DEC-022).

### Modificado
- Popup enxuto: engrenagem no alto (abre «Configurações e reprocessar»), «Exportar» grande, resumo das escolhas numa linha e os «Copiar» menores; as caixas e o modelo da subpasta passam para a página da engrenagem, e o botão «Reprocessar» sai do popup (DEC-023).
- Kit de contexto (KCM) atualizado de v1.170.0 para v1.172.0 (DEC-024). Nada muda na extensão.

### Corrigido
- Conta com mais de uma organização de chat: a busca tenta cada uma quando a conversa dá 404, em vez de desistir na primeira (DEC-023).
- Erro 404 no popup: diz que o CDC não achou nem a conversa nem uma sessão de agente com o título da aba, e pede recarregar (DEC-023, DEC-025).

### Conferido
- Popup enxuto, subpasta e ícone, e sessões de agente — conferidos pelo dono no navegador em 2026-12-01 e 2026-12-03 [relatado pelo dono].

## [0.3.0] — 2026-12-01
Ver o que a IA escreveu: o Markdown simples aponta os arquivos de cada resposta, e o `(arquivos).md` traz a versão final deles. A página «Reprocessar» aceita o arquivo arrastado em qualquer lugar.

### Adicionado
- Formato «Arquivos escritos pela IA» → `<título> (arquivos).md`, desmarcado por padrão, no popup e no «Reprocessar»: a versão final de cada arquivo que a IA escreveu por ferramenta (`create_file`, `Write`, `str_replace`, `Edit`), rascunhos só pelo nome (caixa «Rascunhos inteiros»), marca de reconstrução parcial, aviso de que escrita por shell fica de fora (DEC-019).
- `(simples).md` com a lista de arquivos ligada: uma linha «Arquivos escritos» por resposta (DEC-019).

### Modificado
- Kit de contexto (KCM) atualizado de v1.169.0 para v1.170.0: o bloco de git do dono leva `git -C "<pasta>"` em cada linha, no lugar do `cd`; CEREBRO, Instruções e `CLAUDE.md` fundidos pelo `_DELTA.md`, `meta/GUIA-DO-KIT.md` trocado, carimbos das skills e do molde de WO (DEC-020). Nada muda na extensão.
- Resposta da IA que só escreveu arquivo deixa de ser descartada; resposta sem nada a mostrar não abre título vazio no `(simples).md` (DEC-019).
- O `.cdc.json` carrega as escritas de arquivo (é o modelo inteiro) (DEC-019).

### Conferido
- Arquivos escritos pela IA: exportar, conversa sem escrita, reprocessar uma bruta e caixa lembrada — conferidos pelo dono no navegador em 2026-12-01 [relatado pelo dono].
- Página «Reprocessar»: a página inteira recebe o arquivo arrastado, não só a caixa pontilhada (pedido do dono, 2026-11-27).

## [0.2.0] — 2026-11-27
Guardar sem perder nada: a resposta bruta vira formato do «Exportar», e o «Reprocessar» gera os outros formatos dela depois. Também «Copiar» e a licença MIT.

### Adicionado
- «Copiar conversa» (Markdown simples, com as opções) e «Copiar última resposta» (texto cru da IA) no popup (wo0007, DEC-013); conferidos pelo dono em 2026-10-19.
- Licença MIT (`LICENSE`) e seção no README.
- Formato «Resposta bruta» no «Exportar»: a resposta da API como veio, em `cdc-raw/`, salva antes de normalizar — o único formato sem perda (wo0011, DEC-015).
- «Reprocessar arquivos guardados…»: página da extensão que gera os formatos a partir de respostas brutas ou JSONs do CDC já guardados, em `Downloads/cdc-reprocessado/<AAMMDD-HHMM>/` (DEC-017).

### Modificado
- Kit de contexto (KCM) atualizado de v1.124.0 para v1.162.1: CEREBRO e Instruções fundidos com o perfil do projeto transplantado, `meta/GUIA-DO-KIT.md` novo, skills `apply-wo`/`wrap`/`sondar` e molde de WO do kit, permissões do Code ampliadas (DEC-014). Nada muda na extensão.
- Padrão de primeiro uso do popup: Markdown simples + resposta bruta (antes: só Lunoda) (DEC-015).
- Kit de contexto atualizado de v1.162.1 para v1.169.0, com o método C: o chat grava, o dono versiona pelo bloco, a WO só quando se paga (DEC-016). Nada muda na extensão.
- Teste das capturas reais aceita resposta da IA sem texto quando há pensamento ou arquivo; reprova a conversa sem nenhum texto da IA.

### Removido
- Botão «Salvar resposta bruta (depuração)»: virou a caixa «Resposta bruta» (DEC-015).

## [0.1.0] — 2026-10-17
Primeira versão usável: F1 (uma conversa do Claude → Lunoda) e a primeira leva da F2 (formatos «simples» e opções).

### Adicionado
- **Exportar** a conversa aberta no claude.ai com um clique no popup, nos formatos marcados (DEC-011, DEC-012):
  - **Lunoda** — `<título>.json` (importável) e `<título>.md`, no layout do Lunoda; link da conversa na descrição e «IA Utilizada» marcada na entrada e nos blocos da IA.
  - **Markdown simples** — `<título> (simples).md`, para ler: `## Você · N` / `## Claude · N` por turno.
  - **JSON do CDC** — `<título>.cdc.json`, a conversa normalizada inteira, para guardar e reprocessar.
- Opções **pensamento** (resumos, em bloco próprio — DEC-008) e **lista de arquivos** anexados e gerados (por referência, nunca o binário — DEC-005), lembradas entre usos. Primeiro uso: só Lunoda, sem pensamento, com arquivos.
- Normalizador do Claude sobre o formato medido em capturas reais: só o ramo atual, texto de `content[]`, respostas seguidas unidas, mensagens vazias fora (DEC-011).
- Botão de depuração «Salvar resposta bruta» para capturar o formato real da API (DEC-010).
- Permissões mínimas: `activeTab`, `scripting`, `downloads`, `storage`; nenhuma permissão de site permanente (DEC-007, DEC-010).
- Base de desenvolvimento: WXT 0.21 + TypeScript 6.0 + Vitest 5, ESLint e Prettier; `npm run check` com 90 testes; par sintético versionado e oráculo privado do Lunoda e capturas reais fora do repositório (DEC-009).
- Documentação de contexto do KCM v1.124.0 (`meta/`, `specs/`, `logs/`, `CLAUDE.md`, `.claude/`), DEC-001 a DEC-012.

### Conferido
- O Lunoda importou exportações reais (com e sem pensamento) e as devolveu iguais — só o título e o `updatedAt` mudam.
