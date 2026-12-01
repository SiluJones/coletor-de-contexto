# GLOSSARY.md — Termos do Projeto

> Só o que não é óbvio para alguém de fora.

---

## Conceitos do projeto
- **CDC** — Coletor de Contexto, este projeto.
- **Lunoda** — aplicação do dono para guardar e organizar textos em entradas e blocos; importa `.json`. É o destino principal das exportações.
- **Entrada (entry)** — no Lunoda, uma conversa exportada: título, propriedades e lista de blocos.
- **Bloco (block)** — no Lunoda, uma mensagem: `subtitle` + `version` + `content`.
- **Subtítulo** — rótulo do bloco: `Prompt` (pedido do usuário) ou o nome da IA (`Claude`, `ChatGPT`, `Gemini`).
- **Versão** — no Lunoda, hoje usada como número do turno (Prompt v1, Claude v1…). Significado a confirmar (STATUS).
- **Turno** — um pedido do usuário mais a resposta da IA a ele.
- **Pensamento (thinking)** — raciocínio que a IA mostra antes da resposta; no Claude vem como item `thinking` do `content`.
- **Ramo / folha atual** — a conversa é uma árvore (editar um pedido ou regenerar uma resposta cria um ramo); a folha atual é a última mensagem do ramo que está na tela.
- **Oráculo do Lunoda** — par `.json` + `.md` exportado PELO Lunoda, guardado fora do repositório (é conteúdo real); o teste lê a pasta de `CDC_LUNODA_ORACLE_DIR` e exige reprodução byte a byte. Pasta: `CDC/oraculo-lunoda/`; pares `mapsmith 12`, `sintetico-lunoda`, `sintetico-lunoda-ia`, `sintetico-lunoda-desc`, `CDC 1 - Lunoda`, `CDC 1 - Lunoda c pensamento` (DEC-009).
- **Captura bruta** — resposta JSON do claude.ai salva como veio; hoje é o formato «Resposta bruta» do «Exportar» (DEC-015), em `cdc-raw/`, guardada no histórico de cada projeto (privado, fora do repo). Matéria-prima do normalizador e das fixtures sintéticas do Claude (DEC-010); o teste lê a pasta de `CDC_CLAUDE_CAPTURES_DIR` (DEC-011, DEC-021).
- **Resumo do pensamento** — `summaries[].summary` da resposta do Claude: os títulos curtos do raciocínio. É o único pensamento que a API web devolve; o bloco «Pensamento» é feito deles.
- **Markdown simples** — formato do CDC para LER: `<título> (simples).md`, um `## Você · N` / `## Claude · N` por turno, sem marcadores do Lunoda (DEC-012).
- **JSON do CDC** — formato de guarda do CDC: `<título>.cdc.json`, com o modelo canônico inteiro num envelope `format`/`version` (DEC-012).
- **Histórico do CDC** — `- Histórico - <projeto> (CDC)/`, na pasta de notas arquivadas de cada projeto: as exportações reais, bruta (`cdc-raw/`) + `(simples).md` por conversa (DEC-015, DEC-021). Substitui a antiga `CDC/exportacoes-cdc/`.
- **Par sintético** — `src/tests/fixtures/lunoda/sintetico.*`, gerado pelo código a partir de uma conversa inventada; protege contra regressão, não prova fidelidade ao Lunoda.

## Arquiteturas / módulos
- **Adaptador (adapter)** — código de uma plataforma que lê a conversa (API interna ou DOM) e devolve o modelo canônico.
- **Modelo canônico** — `Conversation`/`Turn`/`Message`/`FileRef`; único contrato entre adaptadores e exportadores (DEC-003).
- **Exportador (exporter)** — transforma o modelo canônico num formato de saída (Lunoda JSON, Lunoda MD).
- **WXT** — framework de extensões de navegador usado no projeto (DEC-006).

## Comandos / artefatos
- **WO** — work order: instrução de aplicação que o chat escreve e o Claude Code aplica (`meta/workorders/AAMMDD-woNNNN-desc.md`, comando `/apply-wo`).
- **Spec** — o que construir e quando está pronto (`specs/AAMMDD-nome.md`).
- **KCM** — Kit de Contexto Universal, que gerou a estrutura `meta/` e o `.claude/`.
- **FlatDrop** — ferramenta do dono que achata o repositório para subir ao Projeto do claude.ai; respeita o `.flatdropignore`.

## Identificadores
- **ID Lunoda** — 12 caracteres: `Date.now()` em base36 (8) + 4 aleatórios em base36. Ex.: `mtke7wavx3ge`.
- **`p-tags` / `p-ia`** — IDs das propriedades padrão do Lunoda (Tags; IA Utilizada). Opções `o1`–`o3` (Ideia, Pesquisa, Geral) e `o4`–`o6` (Claude, Gemini, ChatGPT).
- **DEC-N / FIX-N** — entradas do DECISIONS.
