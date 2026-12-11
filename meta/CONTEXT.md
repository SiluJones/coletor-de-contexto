# CONTEXT.md — Coletor de Contexto (CDC)

> Arquivo **estável**. Descreve o que o projeto É; o que está acontecendo agora vive no STATUS.

---

## Visão Geral
Extensão de navegador (Chrome, Manifest V3) que transforma uma conversa aberta no claude.ai — e, depois, no ChatGPT e no Gemini — em arquivos de texto estruturados: **`.json` importável no Lunoda** e **`.md` no mesmo layout do export do Lunoda**. Substitui o processo manual de copiar mensagem por mensagem (pedido do usuário + resposta da IA) para dentro do Lunoda. Opcionalmente inclui o pensamento da IA e a lista de arquivos anexados/gerados. Roda 100% local, sob demanda, usando a sessão já logada do usuário.

## Stack Tecnológica
- **Linguagem:** TypeScript (strict).
- **Framework de extensão:** WXT (Manifest V3; gera Chrome e Firefox a partir do mesmo código) — DEC-006.
- **UI:** popup em HTML/TS puro no MVP; Preact só se a UI crescer.
- **Persistência:** `chrome.storage.local` só para preferências (nunca para conversas) — formatos e opções do popup (DEC-012).
- **Testes:** Vitest com fixtures (respostas brutas salvas das APIs), par sintético versionado e oráculo privado do Lunoda fora do repositório (DEC-009).
- **Distribuição:** `.zip` carregado como extensão descompactada no início; Chrome Web Store é decisão futura (IDEAS).
- **Versões:** exatas no `package.json` (sem `^`). Trocar versão é decisão com motivo, não atualização de passagem.
- **Validação:** ver «Build e validação», abaixo.

## Build e validação (a rede deste projeto)
- **Rede automática:** `npm run check` = typecheck + lint + Prettier + testes (Vitest) + build; sai com código de erro. Roda antes de commitar mudança de código.
- **Linha de base:** o par sintético do Lunoda (`src/tests/fixtures/lunoda/sintetico.*`, gravado pelo Vitest com `toMatchFileSnapshot`; regravar só de propósito, com a flag no FIM — armadilha 16). Fora do repositório, por serem conteúdo real (DEC-009): o oráculo do Lunoda (`CDC_LUNODA_ORACLE_DIR=../oraculo-lunoda`) e as brutas reais do Claude, que são as dos históricos dos projetos (`CDC_CLAUDE_CAPTURES_DIR=<histórico>/cdc-raw`, DEC-021) — os comandos completos estão no `CLAUDE.md`; o `npm test` comum pula os dois.
- **Fidelidade do reprocessar:** `CDC_REPROCESS_PAIRS_DIR=<pasta>` aponta para um histórico (`cdc-raw/` + `(simples).md`) e confere o reprocessado contra o guardado, fora a data de exportação e o tamanho de imagem (DEC-017).
- **Na tela, pelo dono:** carregar `.output\chrome-mv3` em `chrome://extensions` no Chrome de uso diário (armadilha 11), abrir uma conversa no claude.ai, usar o popup e importar o `.json` no Lunoda.
- **O que o ambiente do chat não roda:** a extensão dentro do Chrome logado e o Lunoda. O chat tem Node na VM (o Prettier do repositório rodou lá em 2026-11-25); testes e build são do Code.

## Estrutura do Projeto
```
coletor-de-contexto/
├── CLAUDE.md, .claude/          # arranque do Claude Code (skills apply-wo, wrap, sondar)
├── INSTRUCOES-DO-PROJETO.md     # fonte das Instruções do Projeto no claude.ai
├── meta/                        # arquivos de contexto (este, STATUS, DECISIONS…)
│   └── workorders/              # WOs chat → Code (só quando se pagam — método C, DEC-016)
├── specs/                       # uma spec por feature (AAMMDD-nome.md)
├── logs/                        # um arquivo por dia (AAAA-MM-DD.md)
└── src/                         # F1 (scaffold: wo0001)
    ├── entrypoints/             # popup, content script, background (convenção WXT; `background.ts` roda o lote, DEC-026) · `reprocess/` (página «Configurações e reprocessar», aberta pela engrenagem do popup — DEC-017, DEC-023)
    ├── adapters/claude/         # url.ts (reconhece a conversa) · fetch-raw.ts (busca bruta, injetada na aba) · list.ts (lista do lote, DEC-026) · normalize.ts (resposta → Conversation) · session.ts (sessão de agente → formato do chat, DEC-025)
    ├── popup/                   # partes puras do popup: export.ts (resposta → arquivos dos formatos marcados) · copy.ts (texto do «Copiar») · settings.ts (preferências) · folder.ts (subpasta em Downloads, DEC-022) · batch.ts (partes puras do lote, DEC-026) · raw-dump.ts (formato «Resposta bruta») · reprocess.ts (reconhece o arquivo guardado e gera os formatos)
    ├── core/                    # model.ts (modelo canônico), ids.ts, dates.ts; testes *.test.ts ao lado
    ├── exporters/               # lunoda-types.ts · lunoda-build.ts (Conversation → entrada) · lunoda-json.ts · lunoda-md.ts · simple-md.ts · cdc-json.ts
    └── tests/                   # synthetic-conversation.ts + fixtures/ (par sintético do Lunoda; respostas do Claude, sintéticas, depois das capturas)
```

## Convenções de Código
- **Nomes:** arquivos, funções e variáveis em inglês; `camelCase` para funções/variáveis, `PascalCase` para tipos, arquivos em `kebab-case`.
- **Comentários:** PT-BR; docstring em função pública; comentário explica o porquê.
- **Commits:** PT-BR, imperativo curto, Conventional Commits (`feat(adapter-claude): ...`), **sem acento** (CMD do Windows).
- **Estilo:** ESLint + Prettier (configurados na F1).
- **Organização:** adaptador nunca conhece formato de saída; exportador nunca conhece plataforma.

## Como o pipeline funciona (CRÍTICO)

```
página aberta ──► adapter da plataforma ──► Conversation (modelo canônico) ──► exporter ──► download
                  (API interna; DOM é reserva)                                 (Lunoda JSON / Lunoda MD)
```

1. **Detecção:** o popup identifica a plataforma pela URL da aba (`claude.ai/chat/<uuid>`, `chatgpt.com/c/<id>`, `gemini.google.com/app/<id>`).
2. **Aquisição (adapter):** roda no contexto da página, com os cookies da sessão do usuário: o popup injeta `fetchClaudeConversationRaw` na aba com `chrome.scripting.executeScript` (permissão `activeTab`, sem host_permission permanente — DEC-010). No Claude, chama `GET /api/organizations` (as orgs com capacidade `chat`; com mais de uma, tenta cada uma até a conversa não dar 404 — DEC-023) e depois `GET /api/organizations/{org}/chat_conversations/{uuid}?tree=True&rendering_mode=messages&render_all_tools=true`. O formato da resposta foi medido em capturas reais (seção «Formato da resposta do Claude», abaixo). Sem `rendering_mode=messages` a resposta só tem texto achatado e perde partes — **não remova o parâmetro**. Endpoints não oficiais (ver Armadilhas).
3. **Ramo atual:** a conversa é uma árvore (edições e regenerações criam ramos). O adapter segue o caminho da raiz até a folha atual (`current_leaf_message_uuid`) e descarta os outros ramos no MVP.
4. **Normalização:** tudo vira o modelo canônico abaixo — o único contrato entre adapters e exporters.
5. **Exportação:** o exporter decide o que entra conforme as opções (pensamento sim/não, arquivos sim/não) e gera o arquivo. O modelo **sempre** guarda tudo; filtrar é papel do exporter (DEC-005).

### Modelo canônico (esboço — fecha na spec da F1)
```ts
interface Conversation {
  platform: 'claude' | 'chatgpt' | 'gemini';
  sourceId: string;          // uuid/id da conversa na plataforma
  title: string;
  url: string;
  model?: string;            // modelo informado pela plataforma (DEC-012)
  createdAt: string;         // ISO 8601 UTC
  updatedAt: string;
  turns: Turn[];             // só o ramo atual
}
interface Turn {
  index: number;             // 1, 2, 3… — vira a "versão" no Lunoda
  user: Message;
  assistant?: Message;       // ausente quando a conversa termina num pedido sem resposta
}
interface Message {
  text: string;              // markdown, como a API devolve
  thinking: string[];        // blocos de pensamento, em ordem
  attachments: FileRef[];    // anexados pelo usuário
  generated: FileRef[];      // criados pela IA (artefatos, arquivos)
  writes?: FileWrite[];      // escritos pela IA por ferramenta, em ordem (DEC-019)
  presented?: string[];      // caminhos apresentados ao usuário (present_files)
  createdAt?: string;
}
interface FileRef { name: string; kind: string; size?: number; textContent?: string; }
interface FileWrite { path: string; kind: 'create' | 'edit'; text?: string; oldText?: string; newText?: string; replaceAll?: boolean; }
```

### Formato Lunoda — medido nos pares do oráculo (`mapsmith 12`, `sintetico-lunoda`, `sintetico-lunoda-ia`; 2026-10-16)
**JSON:**
- Raiz: `{ "properties": [...], "entries": [...] }`. O arquivo é exatamente `JSON.stringify(doc, null, 2)`: LF, acentos crus (sem `\u`) e **sem quebra de linha no fim** (medido: o `mapsmith 12.json` é reproduzido byte a byte assim).
- `properties` padrão: `p-tags` "Tags" (opções `o1` Ideia/yellow, `o2` Pesquisa/blue, `o3` Geral/slate) e `p-ia` "IA Utilizada" (`o4` Claude/violet, `o5` Gemini/green, `o6` ChatGPT/orange).
- Cada entrada: `id`, `title`, `description`, `propertyValues` (`{"p-tags": [], "p-ia": []}`), `propertyAutoFlags` (`{}`), `blocks`, `createdAt`, `updatedAt`.
- Cada bloco: `id`, `subtitle`, `version`, `content`, `blockProps` (`{}`).
- **Um bloco por mensagem.** Pedido do usuário → `subtitle: "Prompt"`; resposta → `subtitle: "Claude"` (nome da IA). `version` = número do turno: Prompt v1, Claude v1, Prompt v2…
- **IDs:** 12 caracteres = `Date.now().toString(36)` (8) + 4 caracteres aleatórios em base36. Ex.: `mtke7wavx3ge` decodifica para 2026-09-02T17:51:44.455Z, 4 ms depois do `createdAt` da entrada.
- `content` é o markdown cru da mensagem.
- **Pensamento** (quando exportado — DEC-008): bloco próprio com `subtitle: "Pensamento"` e a mesma `version` do turno, entre o pedido e a resposta: Prompt v1 → Pensamento v1 → Claude v1.
- **Arquivos** (exportados por padrão — DEC-008): lista no fim do `content` do bloco da mensagem a que pertencem, depois de uma linha em branco — `**Arquivos anexados:**` no bloco Prompt, `**Arquivos gerados:**` no bloco da resposta — com um item por arquivo: `` - `nome.ext` — tipo, tamanho ``.

**MD:**
- Front matter: `title`, `id`, `created`, `updated` (ISO UTC, entre aspas) e `blocks` (número).
- `# <título>`, depois `<!-- ENTRADA -->` e os campos ID / Criado em / Modificado em / Total de blocos, com datas em **hora local `dd/mm/aa HH:MM`** e quebra de linha por **dois espaços no fim da linha**.
- Separador: linha com **40 × `━`** (U+2501), após o cabeçalho e após cada bloco (7 blocos → 8 separadores).
- Cada bloco: `## [Bloco N] <subtítulo> · v<versão>`, `<!-- BLOCO N -->`, Subtítulo/Versão (dois espaços no fim), `**Conteúdo:**`, e o conteúdo entre `<!-- CONTEUDO:INICIO bloco=N -->` e `<!-- CONTEUDO:FIM bloco=N -->`.
- O Lunoda importa só o JSON hoje; o MD é para leitura humana e para um importador futuro — os marcadores HTML já o tornam parseável.
- **Propriedade marcada** (medido com «IA Utilizada = Claude»): `"p-ia": ["o4"]` em `propertyValues` da entrada e, só nos blocos «Claude», em `blockProps`. No MD: `ia_utilizada:` + `  - "Claude"` no front matter (depois de `blocks:`); `**IA Utilizada:** Claude  ` + linha em branco no cabeçalho (antes do separador) e em cada bloco marcado (entre `**Versão:**` e `**Conteúdo:**`). Não medido: duas propriedades ou dois valores ao mesmo tempo, nome de propriedade com acento.
- **Importação** (medido): o Lunoda importa o `.json` gerado sem erro, aceita o bloco «Pensamento» e as listas de arquivos, e **mantém** os IDs e o `createdAt`; editar a entrada muda o `updatedAt`. Exportar de volta sem editar devolve o arquivo byte a byte. Conferido também com blocos «Pensamento» (par `CDC 1 - Lunoda c pensamento`, 2026-10-17).
- **Descrição preenchida** (medido, uma linha): no MD vira `> **Descrição/Resumo:** <texto>` + linha em branco, entre o `# título` + linha em branco e o `<!-- ENTRADA -->`; o front matter não muda. O exportador põe ali o link da conversa (DEC-011).

### Formato da resposta do Claude — medido em 4 capturas reais (2026-10-16)
- Raiz: `uuid`, `name` (título; pode vir vazio), `created_at`/`updated_at` (ISO com microssegundos), `model`, `current_leaf_message_uuid`, `chat_messages[]` e campos que o projeto ignora (`settings`, `project_uuid`, `is_starred`…).
- Mensagem: `uuid`, `sender` (`human` | `assistant`), `parent_message_uuid` (a raiz aponta para `00000000-0000-4000-8000-000000000000`), `index`, `created_at`, `content[]`, `attachments[]`, `files[]`, `truncated`, `stop_reason` (só da IA).
- **O campo `text` da mensagem vem VAZIO.** O texto está nos itens `content[].type === "text"` (`text`), intercalados com `thinking`, `tool_use` e `tool_result`; os pedaços de texto sempre vêm separados por ferramenta ou pensamento e se juntam com linha em branco.
- **Pensamento completo não vem:** em 747 itens `thinking`, o campo `thinking` estava vazio (464 com `thinking_hidden: true`); vêm só `summaries[].summary` — os títulos curtos que o claude.ai mostra recolhidos. O bloco «Pensamento» é feito deles.
- Ramos: 2 das 4 capturas tinham pedido editado; o ramo da tela vai da raiz até `current_leaf_message_uuid`.
- Duas mensagens seguidas da IA acontecem (continuação depois de `stop_reason: tool_use`, ou mensagem vazia de resposta abortada): viram UMA resposta.
- Arquivos: do usuário em `attachments[]` (`file_name`, `file_type`, `file_size`, `extracted_content`) e `files[]` (`file_kind` como `image`, `file_name`, `size_bytes`); gerados pela IA em `files[]` da mensagem dela (`file_kind: blob`, `download_source`). O exportador nunca leva `extracted_content`.

### Formatos do próprio CDC (DEC-012, DEC-015)
- **Markdown simples** — `<título> (simples).md`: `# título`; lista com Link, IA (modelo), Criada em · Exportada em, Turnos; por turno `---`, `## Você · N` (texto + «Arquivos anexados») e `## Claude · N` (`### Pensamento (resumo)` opcional, texto, «Arquivos gerados»). Segue as opções. Datas locais `dd/mm/aa HH:MM`.
- **JSON do CDC** — `<título>.cdc.json`: `{"format": "coletor-de-contexto", "version": 1, "exportedAt": …, "conversation": …}`, 2 espaços e quebra de linha no fim. O `conversation` é o modelo canônico inteiro; ignora as opções.
- **Resposta bruta** (DEC-015) — `cdc-raw/<título> — claude-<uuid8>-<AAAAMMDDTHHMMSSZ>.json`: o texto da API byte a byte. De sessão de agente (DEC-025), o mesmo nome com um embrulho `{format: 'claude-session-events', version: 1, uuid, name, session, events}` — os eventos como vieram, todas as páginas. É o único formato sem perda: guarda as entradas e resultados de ferramenta (os arquivos que a IA escreveu), os ramos editados e o conteúdo extraído dos anexos, que o normalizador descarta. O popup a salva ANTES de normalizar. Padrão de primeiro uso: Markdown simples + resposta bruta.
- **Arquivos escritos pela IA** (DEC-019) — `<título> (arquivos).md`, desmarcado por padrão: a versão final de cada arquivo escrito por `create_file`/`Write`/`str_replace`/`Edit`, na ordem; rascunho (`/home/claude/`, `/tmp/`, não apresentado) só pelo nome, salvo «Rascunhos inteiros»; edição que não fecha marcada; arquivo de fora só com os trechos; shell fora. No `(simples).md`, com a lista de arquivos, uma linha «Arquivos escritos» por resposta.
- **Reprocessar** (DEC-017) — página `reprocess.html`: arquivos guardados (resposta bruta ou JSON do CDC versão 1) → os formatos marcados, com os nomes do «Exportar», em `Downloads/cdc-reprocessado/<AAMMDD-HHMM>/`.
- O popup lembra formatos, opções e o modelo da subpasta em `chrome.storage.local` (`cdc.exportSettings`). O «Exportar» grava em `Downloads/<subpasta>/`, padrão `- Histórico - {projeto} (CDC)` (`{projeto}` = título sem o número do fim; vazio = direto em `Downloads`; DEC-022) — pronto para ir ao histórico do projeto, onde o dono guarda a bruta e o `(simples).md` (DEC-015, DEC-021). Ícone: `public/icon/` (16/32/48/128 px), fonte em `src/assets/icon/`.

## Arquitetura — pontos-chave
- Extensão MV3, não userscript nem app desktop — DEC-001.
- API interna do site primeiro, DOM como reserva, um adaptador por plataforma — DEC-002.
- Modelo canônico próprio; o Lunoda é um exportador, não o modelo — DEC-003.
- Saída JSON e MD espelham o par `mapsmith 12` — DEC-004.
- Pensamento e arquivos: sempre capturados, exportados por opção; arquivo nunca em binário — DEC-005.
- `version` = turno; pensamento em bloco próprio; primeiro uso com pensamento desligado e arquivos ligados — DEC-008.
- TypeScript + WXT + Vitest — DEC-006.
- Tudo local, sob demanda, sem backend, sem varredura em segundo plano — DEC-007.
- Normalizador do Claude sobre o formato medido; descrição = link; «IA Utilizada» na entrada e nos blocos da IA; arquivo com o nome da conversa — DEC-011.
- Formatos em caixas no popup (Lunoda, Markdown simples, JSON do CDC inteiro); preferências em `chrome.storage.local` — DEC-012.
- «Copiar conversa» (Markdown simples) e «Copiar última resposta» (texto cru), sem permissão nova — DEC-013.
- Resposta bruta como formato do «Exportar», salva antes de normalizar; padrão «simples + bruta»; sem botão de depuração — DEC-015.
- Reprocessar numa página da extensão, a partir da bruta ou do `.cdc.json`; «Exportar» e «Reprocessar» geram pela mesma função (`buildConversationDownloads`) — DEC-017.
- Arquivos escritos pela IA: índice no simples, conteúdo final em `(arquivos).md` à parte, shell fora — DEC-019.

## Armadilhas Conhecidas (o que NÃO fazer)
1. **Tratar endpoint interno como contrato** — `/api/organizations/...` (Claude) e `/backend-api/...` (ChatGPT) não são documentados e mudam sem aviso → isolar cada um num adapter, com fixture e teste, e mostrar erro claro («formato da plataforma mudou») em vez de exportar meia conversa.
2. **Raspar o DOM quando há API** — o DOM entrega HTML renderizado (perde o markdown original: código, tabelas, listas) e quebra a cada redesign → DOM só onde não há alternativa (Gemini).
3. **Achatar a árvore da conversa** — percorrer todas as mensagens em ordem mistura ramos abandonados com o ramo atual → seguir o caminho até `current_leaf_message_uuid`.
4. **Gerar datas do MD em UTC** — o Lunoda escreve o cabeçalho em hora local (`02/09/26 14:51` para `17:51Z` em UTC-3) → ISO UTC no front matter e no JSON, hora local só nos campos «Criado em/Modificado em».
5. **Perder os dois espaços no fim da linha** — editor ou formatter que remove espaço final quebra o layout do MD → excluir os exporters e as fixtures `.md` do trim automático e cobrir no teste de ouro.
6. **Varrer o histórico em segundo plano** — automação contínua de endpoint interno é área cinzenta nos Termos de Uso e chama limitação de taxa → só sob demanda, uma conversa por clique no MVP (DEC-007). O lote «Exportar todas» (DEC-026) é sob demanda: um clique, uma conversa por vez, 1,5 s entre elas.
7. **Título como nome de arquivo cru** — título com `: ? / \ * " < > |` quebra o download no Windows → sanitizar o nome do arquivo, nunca o `title` do conteúdo.
8. **`npm install` antes de existir entrypoint** — o `postinstall` roda `wxt prepare`, que falha com «No entrypoints found» se `src/entrypoints/` estiver vazio → em projeto novo, criar os arquivos antes de instalar.
9. **Subir o TypeScript para a versão mais nova** — em 2026-10-16 o `typescript-eslint` 8.71 exigia `typescript <6.1.0`, e a mais nova era a 7.0 → o projeto fixa a 6.0; só subir quando o `typescript-eslint` aceitar (`npm view typescript-eslint peerDependencies`).
10. **Formatar Markdown com Prettier ou editor que apaga espaço final** — destrói a quebra de linha do MD do Lunoda → `.prettierignore` exclui `**/*.md` e o `.editorconfig` desliga o trim em `*.md`; não remover nenhum dos dois.
11. **Esperar que o `npm run dev` abra um Chrome sozinho** — no WXT 0.21 o `web-ext` é dependência opcional e não vem instalado; sem ele o dev server só avisa «Load .output\chrome-mv3-dev as an unpacked extension manually» (medido em 2026-10-16) → carregar à mão em `chrome://extensions` no Chrome de uso diário. É o certo para este projeto: o adaptador usa a sessão logada do claude.ai, que um perfil novo aberto pelo `web-ext` não teria.
12. **Arquivo de configuração fora do Prettier entrar no `prettier --check`** — o `.claude/settings.json` entregue pelo chat reprovou o `npm run check` da wo0001, e o dono escolheu formatá-lo → todo JSON/TS que o chat entrega passa antes pelo `prettier --check` com a config do repositório (o `.prettierrc.json`), inclusive o que vai para `.claude/`.
13. **Conversa real como fixture** — o repositório é público (DEC-009) → fixture versionada é sempre sintética; par real do Lunoda vive em `CDC/oraculo-lunoda/`, bruta e exportação real do Claude nos históricos dos projetos (`- Histórico - <projeto> (CDC)/`), todas fora do repo.
14. **Usar algo de fora no corpo de `fetchClaudeConversationRaw`** — o `executeScript` serializa a função como texto e a recria na página; import, constante do módulo ou função vizinha viram `ReferenceError` só no navegador → tudo dentro do corpo; o teste «funciona reconstruída só a partir do próprio texto» pega isso antes.
15. **Ler o campo `text` da mensagem do Claude** — vem vazio em toda mensagem medida; exportaria conversas em branco sem erro nenhum → o texto vem de `content[]`; o teste das capturas reais (`CDC_CLAUDE_CAPTURES_DIR`) reprova turno vazio.
16. **`vitest -u` (ou `--update`) ANTES dos caminhos** — no Vitest 5 a flag engole o caminho seguinte como valor: `-u A B` roda só o B, `--update A` roda a suíte inteira e regrava toda fixture divergente (medido em 2026-10-16) → flag sempre no FIM (`npx vitest run A B --update`) e conferir os hashes das fixtures logo depois.
17. **Mudar a pasta do projeto e esperar que a extensão continue igual** — extensão descompactada ganha o ID pelo caminho da pasta: outro caminho = outra extensão, com `chrome.storage.local` vazio (as caixas do popup voltam ao padrão) → remover a antiga em `chrome://extensions` e carregar `.output\chrome-mv3` do caminho novo.
18. **Supor que toda resposta da IA tem texto** — a IA às vezes trabalha só com ferramentas e para, e o dono manda «Continuar»: 155 turnos assim em 21 de 50 conversas reais (2026-11-26). A resposta vem só com pensamento e ferramentas, e o `(simples).md` mostra só o pensamento, fiel à bruta → o teste das capturas reais aceita resposta sem texto quando há pensamento ou arquivo, e reprova a conversa sem NENHUM texto da IA (o sintoma da armadilha 15).
19. **Supor que a conta tem uma organização só** — `/api/organizations` pode listar mais de uma com «chat» (pessoal + Team), e a conversa existe só numa: usar a primeira dá 404 `chat_conversation_not_found` (visto no lote do mapsmith, 2026-12-01; causa não confirmada) → tentar cada organização de chat, e só o 404 passa para a seguinte (DEC-023).
20. **Supor que todo `claude.ai/chat/<id>` é conversa de chat** — sessão de agente do Cowork remoto (tag `product:cowork-remote`) também abre em `claude.ai/chat/<id>`, mas mora no serviço de sessões (`/v1/code/sessions/cse_…`): `chat_conversations/{id}` responde 404 e ela não está em `chat_conversations_v2` (medido em 2026-12-03 no «mapsmith 13») → o CDC acha a sessão pelo título da aba e lê os eventos (DEC-025); o título é a chave, então sessão com título repetido ou renomeada não exporta.

## 📁 Arquivos Críticos (não mexer sem contexto)
- `meta/CEREBRO.md` — comportamento do assistente; mudança aqui muda como todo turno trabalha.
- `src/core/model.ts` *(F1)* — contrato entre adapters e exporters; mudar um campo afeta os dois lados.
- `src/exporters/lunoda-json.ts` *(F1)* — contrato com o Lunoda; reler «Formato Lunoda» acima antes de tocar.
- `src/tests/fixtures/` — fixture alterada à mão mascara quebra real da plataforma; só se regrava capturando de novo. O par `lunoda/sintetico.*` é gravado pelo Vitest (`toMatchFileSnapshot`): para regravar de propósito, `npx vitest run -u` e o diff explicado no commit.

## Contexto de Produto
- **Usuário-alvo:** o dono do projeto — usa o Claude intensamente em projetos longos com handoff entre conversas e guarda as conversas no Lunoda. Público externo é hipótese futura.
- **Dor que resolve:** copiar à mão cada pedido e cada resposta para dentro do Lunoda, bloco a bloco.
- **O que é sucesso:** um clique na conversa aberta gera um `.json` que o Lunoda importa e que fica igual ao que o dono montaria à mão, mais o `.md` correspondente.
- **O que o projeto deliberadamente NÃO é:** serviço de backup na nuvem, sincronizador, robô que varre todo o histórico sozinho, cliente de chat alternativo, nem exportador de PDF.
