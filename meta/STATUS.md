# STATUS.md — Estado Atual

> Arquivo **rolante**: só o AGORA. Resolvido sai para o CHANGELOG e para o log do dia.
> Médio e longo prazo vivem no ROADMAP.

---

## Versão Atual
**0.3.0** — 2026-12-01 — F2 quase inteira: arquivos escritos pela IA (DEC-019) e o arraste na página inteira do «Reprocessar», além de copiar, bruta como formato e reprocessar. Tag `v0.3.0`; release a publicar pelo dono na página do GitHub. Anterior: 0.2.0 (2026-11-27, tag `v0.2.0`, release de 2026-11-28).

## ✅ Funcionando
- Estrutura do repositório (KCM v1.170.0, desde 2026-12-01, commit `b409e12` — DEC-014, DEC-016, DEC-020) com os `meta/` preenchidos para este projeto. Método C (DEC-016): o chat grava, o dono versiona pelo bloco.
- Base de código: WXT + TypeScript + Vitest, `npm run check` verde.
- Exportadores Lunoda JSON e MD: reproduzem os pares do Lunoda byte a byte no oráculo privado (6 pares em `CDC/oraculo-lunoda/`, um deles com blocos «Pensamento», DEC-009).
- Normalizador do Claude: capturas reais em `CDC/capturas-claude/cdc-raw/` (7 em 2026-10-19) sem turno vazio (DEC-011).
- «Copiar conversa» e «Copiar última resposta» (wo0007, DEC-013): conferidos pelo dono em 2026-10-19, texto colado inteiro, sem permissão `clipboardWrite`.
- Licença MIT (`LICENSE`).
- Resposta bruta como formato do «Exportar» (wo0011, DEC-015): conferida pelo dono no navegador em 2026-11-27, itens 1 a 5 ok.
- «Reprocessar arquivos guardados» (DEC-017, commit `a51da8a`): conferido pelo dono no navegador em 2026-11-27, itens 1 a 5 ok; os arquivos do teste (Hey Mother 3) conferidos pelo chat contra o histórico — `(simples).md` igual fora a data, `.cdc.json` com a conversa idêntica, Lunoda com os 20 blocos iguais.
- Releases no GitHub: v0.1.0 (2026-11-26) e **v0.2.0 (2026-11-28, «Latest»)**, cada uma com o seu `.zip`, publicadas pelo dono pela página.
- Página «Reprocessar» recebe o arraste em qualquer lugar (commit `d956c98`, 0.3.0): testada pelo dono em 2026-11-28.
- Botão «Exportar» da F1: o dono exportou «CDC 1» e o Lunoda importou; a reexportação do Lunoda é igual (só título e `updatedAt` mudam). Exportações em `CDC/exportacoes-cdc/<AAMMDD-HHMM>/`.
- Arquivos escritos pela IA (DEC-019, commit `3ac6d13`, 0.3.0): índice no `(simples).md` e `<título> (arquivos).md` no popup e no «Reprocessar»; conferido pelo dono no navegador em 2026-12-01, roteiro itens 1 a 5 ok [relatado pelo dono].
- Formatos e opções da F2 (wo0005, DEC-012): os 4 arquivos saem, as caixas ficam lembradas, e o Lunoda importou o `.json` com pensamento e o devolveu igual (só título e `updatedAt` mudam) — conferido em 2026-10-17.

## 🔧 Em Progresso
- **F2:** levas «formatos e opções», «copiar», «resposta bruta» e «reprocessar» entregues e conferidas. **«Arquivos escritos pela IA»** (DEC-019, 0.3.0) entregue e conferida pelo dono em 2026-12-01. Falta «nome de arquivo configurável» (ROADMAP).
- **Alarme do método C (DEC-016):** erros que chegaram a um commit: 0 · WOs seguidas paradas por conteúdo: 0. Incidente externo, fora da conta: o commit `d956c98` (2026-11-27 18:41) foi feito neste repositório por outra sessão do Claude Code (`session_011ThgauW9c7g7b1vQB4YLA5`) com a mensagem de outro projeto («compra da A1 na eFacini…»); o conteúdo são as 6 mudanças do chat, íntegras (conferido). Já empurrado; histórico não reescrito. **Causa** (aviso do KCM `261128-kcm-corrige-leu-02`, que corrige o `261128-kcm-leu-02`) [relatado pelo KCM]: o bloco de git da Camada Zero rodou num terminal que estava na pasta do CDC, o `cd` dele não chegou e o resto commitou aqui com a identidade do dono; nada ficou sem commit em lugar nenhum. O remédio do kit é o `git -C "<pasta>"` em cada linha (v1.170.0, adotado pela DEC-020).

## ❌ Quebrado / Com Problema
- Nada confirmado. **Em observação:** nome do arquivo em outro perfil do Chrome [relatado pelo dono, 2026-10-20]. Não reproduzido: a exportação de «KCM 1» feita no segundo perfil em 2026-10-20 23:41 saiu com o nome certo nos 4 arquivos [medido no disco, `CDC/exportacoes-cdc/261020-2341/`]. Suspeita antiga (extensão de downloads daquele perfil) não testada. Fechar se não voltar.

## 📋 Backlog (curto prazo)
- [ ] **Release v0.3.0 no GitHub** — do dono, pela página (a API recusa: «Técnicas específicas» do CEREBRO): tag `v0.3.0`, `.zip` e notas em `CDC/261201-release-v0.3.0-notas.md`. Depois, o chat confere pela API.
- [ ] Próxima frente de produto, depois da limpeza: a decidir (candidatas: ícone, nome de arquivo configurável, F3 outras IAs).
- [ ] **Limpeza dos históricos do CDC** (pedido do dono, 2026-12-01; IDEAS): deixar em cada `- Histórico - <projeto> (CDC)/` só a bruta + o `(simples).md`. Vira análise com medição nova antes de mexer em qualquer arquivo; o dono decide.
- [ ] Ícone próprio da extensão (pedido do dono, IDEAS).

## 💬 Última conversa
**2026-12-01** — Conversa de chat 3: merge do KCM v1.170.0 fechado (DEC-020, commit `b409e12`, Instruções coladas no painel, aviso de lido `261201-coletor-de-contexto-leu-02.md` na pasta-pai do KCM, carta e pacote arquivados). Próximo: decidir a frente e a limpeza dos históricos.
