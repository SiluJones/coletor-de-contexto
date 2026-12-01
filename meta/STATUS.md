# STATUS.md — Estado Atual

> Arquivo **rolante**: só o AGORA. Resolvido sai para o CHANGELOG e para o log do dia.
> Médio e longo prazo vivem no ROADMAP.

---

## Versão Atual
**0.2.0** — 2026-11-27 — F2 quase inteira: copiar, resposta bruta como formato (padrão «simples + bruta») e reprocessar arquivos guardados, todos conferidos pelo dono. Commit `46c18ff`, tag `v0.2.0`; release publicada pelo dono em 2026-11-28 (conferida pela API: «Latest», `.zip` de 11.068 bytes). Anterior: 0.1.0 (2026-10-17, tag `v0.1.0`).

## ✅ Funcionando
- Estrutura do repositório (KCM v1.169.0, desde 2026-11-27 — DEC-014, DEC-016) com os `meta/` preenchidos para este projeto. Método C (DEC-016): o chat grava, o dono versiona pelo bloco.
- Base de código: WXT + TypeScript + Vitest, `npm run check` verde.
- Exportadores Lunoda JSON e MD: reproduzem os pares do Lunoda byte a byte no oráculo privado (6 pares em `CDC/oraculo-lunoda/`, um deles com blocos «Pensamento», DEC-009).
- Normalizador do Claude: capturas reais em `CDC/capturas-claude/cdc-raw/` (7 em 2026-10-19) sem turno vazio (DEC-011).
- «Copiar conversa» e «Copiar última resposta» (wo0007, DEC-013): conferidos pelo dono em 2026-10-19, texto colado inteiro, sem permissão `clipboardWrite`.
- Licença MIT (`LICENSE`).
- Resposta bruta como formato do «Exportar» (wo0011, DEC-015): conferida pelo dono no navegador em 2026-11-27, itens 1 a 5 ok.
- «Reprocessar arquivos guardados» (DEC-017, commit `a51da8a`): conferido pelo dono no navegador em 2026-11-27, itens 1 a 5 ok; os arquivos do teste (Hey Mother 3) conferidos pelo chat contra o histórico — `(simples).md` igual fora a data, `.cdc.json` com a conversa idêntica, Lunoda com os 20 blocos iguais.
- Releases no GitHub: v0.1.0 (2026-11-26) e **v0.2.0 (2026-11-28, «Latest»)**, cada uma com o seu `.zip`, publicadas pelo dono pela página.
- Página «Reprocessar» recebe o arraste em qualquer lugar (commit `d956c98`, «Não lançado»): testada pelo dono em 2026-11-28.
- Botão «Exportar» da F1: o dono exportou «CDC 1» e o Lunoda importou; a reexportação do Lunoda é igual (só título e `updatedAt` mudam). Exportações em `CDC/exportacoes-cdc/<AAMMDD-HHMM>/`.
- Formatos e opções da F2 (wo0005, DEC-012): os 4 arquivos saem, as caixas ficam lembradas, e o Lunoda importou o `.json` com pensamento e o devolveu igual (só título e `updatedAt` mudam) — conferido em 2026-10-17.

## 🔧 Em Progresso
- **F2:** levas «formatos e opções», «copiar», «resposta bruta» e «reprocessar» entregues e conferidas. **«Arquivos escritos pela IA»** (DEC-019, «Não lançado»): gravada e validada pelo chat em 2026-11-28 — `npm run check` verde (123 testes), fidelidade nos 140 pares, capturas reais, oráculo do Lunoda; falta a conferência do dono no navegador. Falta também «nome de arquivo configurável» (ROADMAP).
- **Alarme do método C (DEC-016):** erros que chegaram a um commit: 0 · WOs seguidas paradas por conteúdo: 0. Incidente externo, fora da conta: o commit `d956c98` (2026-11-27 18:41) foi feito neste repositório por outra sessão do Claude Code (`session_011ThgauW9c7g7b1vQB4YLA5`) com a mensagem de outro projeto («compra da A1 na eFacini…»); o conteúdo são as 6 mudanças do chat, íntegras (conferido). Já empurrado; histórico não reescrito.

## ❌ Quebrado / Com Problema
- Nada confirmado. **Em observação:** nome do arquivo em outro perfil do Chrome [relatado pelo dono, 2026-10-20]. Não reproduzido: a exportação de «KCM 1» feita no segundo perfil em 2026-10-20 23:41 saiu com o nome certo nos 4 arquivos [medido no disco, `CDC/exportacoes-cdc/261020-2341/`]. Suspeita antiga (extensão de downloads daquele perfil) não testada. Fechar se não voltar.

## 📋 Backlog (curto prazo)
- [ ] Colar o `INSTRUCOES-DO-PROJETO.md` no painel do Projeto (a linha do bloco simples, emenda da DEC-018).
- [ ] Conferir no navegador os arquivos escritos pela IA (DEC-019): exportar uma conversa com arquivos com a caixa «Arquivos escritos pela IA» ligada; reprocessar uma bruta guardada com ela.
- [ ] Próxima frente de produto depois disso: a decidir (candidatas: ícone, nome de arquivo configurável, F3 outras IAs).
- [ ] Ícone próprio da extensão (pedido do dono, IDEAS).

## 💬 Última conversa
**2026-11-28** — Conversa de chat 2: v0.2.0 publicada (conferida pela API); arraste na página inteira testado; commit `d956c98` com mensagem de outro projeto, avisado ao KCM; arquivos escritos pela IA medidos, analisados e implementados (DEC-019). Próximo: a conferência do dono no navegador.
