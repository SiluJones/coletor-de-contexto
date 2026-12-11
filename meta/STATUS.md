# STATUS.md — Estado Atual

> Arquivo **rolante**: só o AGORA. Resolvido sai para o CHANGELOG e para o log do dia.
> Médio e longo prazo vivem no ROADMAP.

---

## Versão Atual
**0.4.0** — 2026-12-03 — F2 completa: exportar direto para a subpasta do histórico, ícone próprio, popup enxuto com a engrenagem e sessões de agente (DEC-022, DEC-023, DEC-025), todos conferidos pelo dono. Commit `9f6f1e4`, tag `v0.4.0`; release publicada pelo dono em 2026-12-10 (conferida pela API: «Latest», `.zip` de 26.495 bytes). Anterior: 0.3.0 (2026-12-01).

## ✅ Funcionando
- Sessão de agente (Cowork remoto) exporta (DEC-025, 0.4.0): roteiro do dono no navegador em 2026-12-03, itens 1 a 3 ok [relatado pelo dono]; a bruta do mapsmith 13 exportada pelo popup tem os 705 eventos, `sequence_num` 1..705 sem repetição [medido no histórico do projeto].
- Popup enxuto com engrenagem e página «Configurações e reprocessar» (DEC-023, 0.4.0): conferido pelo dono em 2026-12-03 [relatado pelo dono].
- Estrutura do repositório (KCM v1.170.0, desde 2026-12-01, commit `b409e12` — DEC-014, DEC-016, DEC-020) com os `meta/` preenchidos para este projeto. Método C (DEC-016): o chat grava, o dono versiona pelo bloco.
- Base de código: WXT + TypeScript + Vitest, `npm run check` verde.
- Exportadores Lunoda JSON e MD: reproduzem os pares do Lunoda byte a byte no oráculo privado (6 pares em `CDC/oraculo-lunoda/`, um deles com blocos «Pensamento», DEC-009).
- Normalizador do Claude: as 237 brutas dos históricos dos projetos normalizam sem turno vazio (DEC-011, DEC-021; medido em 2026-12-01).
- «Copiar conversa» e «Copiar última resposta» (wo0007, DEC-013): conferidos pelo dono em 2026-10-19, texto colado inteiro, sem permissão `clipboardWrite`.
- Licença MIT (`LICENSE`).
- Resposta bruta como formato do «Exportar» (wo0011, DEC-015): conferida pelo dono no navegador em 2026-11-27, itens 1 a 5 ok.
- «Reprocessar arquivos guardados» (DEC-017, commit `a51da8a`): conferido pelo dono no navegador em 2026-11-27, itens 1 a 5 ok; os arquivos do teste (Hey Mother 3) conferidos pelo chat contra o histórico — `(simples).md` igual fora a data, `.cdc.json` com a conversa idêntica, Lunoda com os 20 blocos iguais.
- Releases no GitHub: v0.1.0, v0.2.0, v0.3.0 e **v0.4.0 (2026-12-10, «Latest»)**, cada uma com o seu `.zip`, publicadas pelo dono pela página.
- Página «Reprocessar» recebe o arraste em qualquer lugar (commit `d956c98`, 0.3.0): testada pelo dono em 2026-11-28.
- Botão «Exportar» da F1: o dono exportou «CDC 1» e o Lunoda importou; a reexportação do Lunoda é igual (só título e `updatedAt` mudam). Exportações reais nos históricos dos projetos (DEC-021).
- Arquivos escritos pela IA (DEC-019, commit `3ac6d13`, 0.3.0): índice no `(simples).md` e `<título> (arquivos).md` no popup e no «Reprocessar»; conferido pelo dono no navegador em 2026-12-01, roteiro itens 1 a 5 ok [relatado pelo dono].
- Formatos e opções da F2 (wo0005, DEC-012): os 4 arquivos saem, as caixas ficam lembradas, e o Lunoda importou o `.json` com pensamento e o devolveu igual (só título e `updatedAt` mudam) — conferido em 2026-10-17.

## 🔧 Em Progresso
- **F2:** concluída na 0.4.0 (todas as levas entregues e conferidas pelo dono). Próxima fase no ROADMAP: F3 (outras IAs) ou F4 (lote e continuidade) — a decidir.
- **F4 (lote):** «Exportar todas as conversas da conta» entregue (DEC-026, «Não lançado»); roteiro de 2026-12-11 achou dois defeitos (ver «Quebrado»).
- **Alarme do método C (DEC-016):** erros que chegaram a um commit: 0 · WOs seguidas paradas por conteúdo: 0. Incidente externo, fora da conta: o commit `d956c98` (2026-11-27 18:41) foi feito neste repositório por outra sessão do Claude Code (`session_011ThgauW9c7g7b1vQB4YLA5`) com a mensagem de outro projeto («compra da A1 na eFacini…»); o conteúdo são as 6 mudanças do chat, íntegras (conferido). Já empurrado; histórico não reescrito. **Causa** (aviso do KCM `261128-kcm-corrige-leu-02`, que corrige o `261128-kcm-leu-02`) [relatado pelo KCM]: o bloco de git da Camada Zero rodou num terminal que estava na pasta do CDC, o `cd` dele não chegou e o resto commitou aqui com a identidade do dono; nada ficou sem commit em lugar nenhum. O remédio do kit é o `git -C "<pasta>"` em cada linha (v1.170.0, adotado pela DEC-020).

## ❌ Quebrado / Com Problema
- **Lote rodou duas vezes** (2026-12-11, medido pelos horários em `Downloads`): a 1.ª parou na 7.ª conversa, a 2.ª recomeçou do zero; 7 conversas com arquivo duplo. Causa a fechar com o resumo final do popup.
- **A sessão de agente do lote («Reclamação para Anthropic») não saiu**, embora responda 200 lida à mão.

## 📋 Backlog (curto prazo)
- [ ] **Do dono:** mover `Downloads/- Histórico - mapsmith (CDC)/` (15 conversas, conferidas inteiras) para o histórico do projeto do mapsmith; apagar `CDC/.tmp-chat/` (arquivo temporário do chat).
- [ ] **Do dono:** print do resumo final do popup do lote (abrir o popup numa aba do claude.ai, sem clicar em nada).
- [ ] **Do dono, quando quiser:** apagar as 12 pastas `<área>/_descarte-cdc-261201/` (721 arquivos, 103,2 MB, lista em `_LISTA.txt` dentro de cada uma) e `CDC/-para-excluir/` (DEC-021). Compressão do NTFS nas brutas: adiada (análise, opção 4).

## 💬 Última conversa
**2026-12-11** — Conversa de chat 3 (continuação): lote «Exportar todas as conversas da conta» gravado (DEC-026), esperando o roteiro do dono.
