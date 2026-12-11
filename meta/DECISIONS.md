# DECISIONS.md — Registro de Decisões

> Arquivo que **cresce devagar**. Guarda o PORQUÊ — o que o código sozinho não conta.
> **DEC** = decisão de arquitetura/design · **FIX** = bug grave resolvido.
> Toda entrada traz `**Status:**` com valor fechado: aceita · aceita — emendada por DEC-X · substituída por X · resolvida · aberta.
> Entrada resolvida ou substituída vai para `DECISIONS-archive.md` por evento; ~700 linhas é só alarme.

---

## DEC-001 — Extensão de navegador Manifest V3 como forma do produto
**Data:** 2026-10-16 · **Status:** aceita (forma delegada pelo dono: «extensão do chrome, ou o que você achar melhor»)

### Contexto
A coleta precisa ler conversas de sites onde o usuário já está logado e entregar arquivos para baixar, com qualidade «profissional, completa e capaz».

### Decisão
Extensão Chrome Manifest V3, com popup de ação na barra e content script por plataforma.

### Alternativas consideradas
- **Userscript (Tampermonkey)** — mais rápido de começar, mas exige outra extensão instalada, não tem API de download nem de preferências, e soa menos produto.
- **Bookmarklet** — sem permissões, sem UI decente, limite de tamanho.
- **App desktop ou script Playwright** — teria de reautenticar nos sites (login, 2FA, captcha); a extensão já herda a sessão.
- **Export oficial das plataformas** — o do Claude e o do ChatGPT entregam a conta inteira por e-mail, sem escolher conversa; o do Gemini (Takeout) não traz as mensagens.

### Consequências
Herda a sessão sem guardar credencial; precisa de permissões de host por site; publicar na Web Store vira uma decisão separada. Melhor argumento contra: userscript entregaria um protótipo numa tarde — mas o MVP com WXT custa pouco a mais e não precisa ser refeito.

---

## DEC-002 — API interna do site primeiro, DOM como reserva, um adaptador por plataforma
**Data:** 2026-10-16 · **Status:** aceita

### Contexto
Há dois jeitos de ler a conversa: raspar a página (DOM) ou chamar os mesmos endpoints JSON que a página usa. A pesquisa de 2026-10-16 (HISTORY §1) mostrou que as extensões maduras para Claude usam a API interna.

### Decisão
Cada plataforma tem um adaptador próprio. Claude e ChatGPT usam a API interna (com a sessão do usuário); Gemini, sem API utilizável, usa DOM. Nenhum adaptador vaza detalhe da plataforma para fora do modelo canônico.

### Alternativas consideradas
- **Só DOM, para todas** — uniforme, mas perde o markdown original, o pensamento colapsado e os metadados de arquivo, e quebra a cada redesign.
- **Só API** — deixaria o Gemini de fora para sempre.

### Consequências
Endpoints não documentados podem mudar sem aviso: cada adaptador tem fixture e teste, e falha visível em vez de silenciosa. O uso é sob demanda e de baixo volume (DEC-007), o que reduz o risco de Termos de Uso e de limite de taxa.

---

## DEC-003 — Modelo canônico próprio; Lunoda é um exportador
**Data:** 2026-10-16 · **Status:** aceita

### Contexto
O formato do Lunoda não tem lugar para pensamento, anexos, ramos nem metadados da plataforma. Usá-lo como modelo interno jogaria informação fora antes de saber se ela será útil.

### Decisão
Os adaptadores produzem `Conversation` (esboço no CONTEXT); os exportadores (Lunoda JSON, Lunoda MD e outros futuros) consomem dele.

### Alternativas consideradas
- **Gerar o JSON do Lunoda direto no adaptador** — menos código hoje, mas multiplica o trabalho por plataforma e prende o projeto a um único destino.

### Consequências
N plataformas × M formatos custa N + M peças, não N × M. Formato novo (Obsidian, HTML) não mexe em adaptador.

---

## DEC-004 — Saída Lunoda espelha o par `mapsmith 12`
**Data:** 2026-10-16 · **Status:** aceita

### Contexto
O dono já usa o Lunoda, que importa `.json`. O par `mapsmith 12.json`/`.md`, montado à mão, é a referência concreta do resultado esperado.

### Decisão
O JSON reproduz a estrutura medida (CONTEXT, «Formato Lunoda»): `properties` padrão, uma entrada por conversa, um bloco por mensagem, `subtitle` "Prompt"/nome da IA, `version` = número do turno, IDs `Date.now()` em base36 + 4 aleatórios. O MD reproduz o export do Lunoda byte a byte. Teste de ouro: dado o `mapsmith 12.json`, o exportador MD tem de gerar o `mapsmith 12.md` idêntico.

### Alternativas consideradas
- **Formato próprio + conversor** — mais limpo, mas adia o único uso real que existe hoje.

### Consequências
Ainda não confirmado: se o Lunoda aceita `subtitle` fora de "Prompt"/"Claude" e se `version` significa «turno» ou «versão do mesmo bloco» (STATUS, Backlog). Preencher `p-ia` automaticamente com a IA de origem é proposta, não decisão (IDEAS).

---

## DEC-005 — Pensamento e arquivos: captura sempre, exportação por opção, nunca binário
**Data:** 2026-10-16 · **Status:** aceita

### Contexto
O dono deixou em aberto se valia obter o pensamento da IA e os arquivos (anexados e gerados).

### Decisão
O adaptador sempre captura pensamento e referências de arquivo no modelo. O exportador inclui cada um conforme uma opção do popup, que fica lembrada. Arquivo entra só como referência (nome, tipo, tamanho); conteúdo **textual** gerado pela IA (artefato de código ou documento) pode entrar como texto; binário nunca.

### Alternativas consideradas
- **Ignorar pensamento e arquivos** — mais simples, mas perde o que custa pouco capturar.
- **Baixar os binários junto (zip)** — exige mais endpoints, mais permissões e arquivos grandes; fica para o IDEAS.

### Consequências
O padrão de cada opção (ligada ou desligada) e o lugar do pensamento no Lunoda (bloco próprio ou dentro da resposta) ficam para o dono decidir (STATUS).

---

## DEC-006 — TypeScript + WXT + Vitest
**Data:** 2026-10-16 · **Status:** aceita

### Contexto
É preciso uma base de extensão MV3 tipada, com recarga em desenvolvimento e build para Chrome (e talvez Firefox).

### Decisão
TypeScript strict, WXT como framework de extensão, Vitest para testes com fixtures. Popup sem framework de UI no MVP.

### Alternativas consideradas
- **Vite + CRXJS** — bom, mas focado em Chrome e com manutenção menos ativa que o WXT.
- **Plasmo** — mais opinativo e mais pesado para uma extensão pequena.
- **JavaScript puro sem build** — zero ferramenta, mas sem tipos no modelo canônico, que é justamente o contrato que precisa de tipos.

### Consequências
Requer Node no ambiente do Code. Versões exatas fixadas no `package.json` na F1, conferidas na hora (não de memória).

---

## DEC-007 — Local, sob demanda, sem backend e com permissões mínimas
**Data:** 2026-10-16 · **Status:** aceita

### Contexto
As conversas são privadas e os endpoints são internos.

### Decisão
Nenhum dado sai do navegador; sem servidor, analytics ou telemetria. A coleta acontece só quando o usuário clica. Permissões: `activeTab`, `downloads`, `storage` e host apenas dos sites suportados.

### Alternativas consideradas
- **Backup automático periódico** (como a extensão do thirdbear, a cada 8 h) — útil, mas é a automação mais exposta a Termos de Uso e a limite de taxa; fica adiada no IDEAS.

### Consequências
Exportar em lote, se vier, também será disparado à mão, com intervalo entre requisições.

---

## DEC-008 — Pensamento, arquivos e versão no formato Lunoda
**Data:** 2026-10-16 · **Status:** aceita (decidido pelo dono)

### Contexto
A DEC-004 e a DEC-005 deixaram três pontos para o dono: o significado de `version`, onde o pensamento entra no Lunoda e o padrão das opções no primeiro uso.

### Decisão
- `version` é o número do turno: pedido, pensamento e resposta do mesmo turno têm a mesma versão.
- O pensamento, quando exportado, vira um bloco próprio com `subtitle: "Pensamento"`, entre o pedido e a resposta: Prompt vN → Pensamento vN → Claude vN.
- Primeiro uso: pensamento **desligado**, arquivos **ligados** (`DEFAULT_EXPORT_OPTIONS` em `src/core/model.ts`).
- Arquivos (proposta do chat, aceita junto): lista no fim do `content` do bloco da mensagem a que pertencem, depois de uma linha em branco — `**Arquivos anexados:**` no bloco Prompt, `**Arquivos gerados:**` no bloco da resposta —, um item por arquivo: `` - `nome.ext` — tipo, tamanho ``.

### Alternativas consideradas
- **Pensamento dentro do bloco da resposta** — um bloco a menos, mas mistura dois textos de natureza diferente no mesmo `content`.
- **`version` para respostas regeneradas** — ficaria sem número de turno; ramos alternativos, se vierem, ganham outro mecanismo (IDEAS, «Ramos como versões»).

### Consequências
Ainda não testado no Lunoda: se ele aceita `subtitle` «Pensamento» e o `content` com a lista de arquivos (STATUS, Backlog). O formato da lista é o mais fácil de ajustar depois: muda só o exportador.


---

## DEC-009 — Repositório público: fixture sintética e oráculo do Lunoda fora do repo
**Data:** 2026-10-16 · **Status:** aceita (repositório público decidido pelo dono)

### Contexto
O repositório no GitHub é público. O único exemplo do que o Lunoda grava, o `mapsmith 12`, é uma conversa real do dono (de outro projeto). Os testes de ouro precisam de um par que o próprio Lunoda produziu; um par gerado pelo código só prova que o código concorda consigo mesmo.

### Decisão
- Fixture versionada é sempre sintética: `src/tests/synthetic-conversation.ts` gera `src/tests/fixtures/lunoda/sintetico.json` e `.md`, gravados pelo próprio Vitest (`toMatchFileSnapshot`). Protege contra regressão.
- A fidelidade ao Lunoda é provada por pares `.json` + `.md` exportados PELO Lunoda numa pasta fora do repositório, apontada por `CDC_LUNODA_ORACLE_DIR` (hoje a pasta-pai, com o `mapsmith 12`). Sem a variável, o bloco é pulado.
- O `sintetico.json` importado no Lunoda e exportado de volta vira oráculo do par sintético e, de quebra, testa o bloco «Pensamento» e as listas de arquivos da DEC-008.

### Alternativas consideradas
- **Repositório privado com o `mapsmith 12` versionado** — o dono preferiu público.
- **Anonimizar o `mapsmith 12`** — trocar o texto muda justamente o que o teste mede (conteúdo longo, acentos, blocos reais).
- **Só o par sintético** — circular: o código gravaria o que ele mesmo confere.

### Consequências
O `npm test` comum não prova fidelidade; quem mexe em `src/exporters/` roda também o oráculo (comando no `CLAUDE.md`). Medido em 2026-10-16: `mapsmith 12.json` e `.md` reproduzidos byte a byte.

---

## DEC-010 — Claude: busca injetada na aba e captura bruta antes do normalizador
**Data:** 2026-10-16 · **Status:** aceita — emendada por DEC-015 (o botão de depuração virou o formato «Resposta bruta»)

### Contexto
O normalizador do Claude (passo 7 da spec) depende do formato da resposta de `chat_conversations`, que o projeto só conhece por relato de terceiro (HISTORY §1). Escrevê-lo em cima disso seria deduzir um formato não lido, e o erro apareceria em silêncio: arquivo exportado faltando partes.

### Decisão
- A busca roda DENTRO da aba do claude.ai: o popup injeta `fetchClaudeConversationRaw` com `chrome.scripting.executeScript` — mesma origem e mesma sessão da página. Permissões: `activeTab`, `scripting`, `downloads`; nenhuma host_permission permanente.
- Primeiro, a captura bruta (passo 6): o botão «Salvar resposta bruta (depuração)» baixa o corpo exato da API para `Downloads/cdc-raw/`; o dono move para `CDC/capturas-claude/`, fora do repo. O normalizador é escrito sobre capturas reais, e as fixtures versionadas do Claude serão sintéticas no MESMO formato (DEC-009).
- O botão fica visível em todo build durante a F1: o único usuário é o dono, e o build de desenvolvimento só funciona com o dev server rodando. Sai antes de qualquer publicação.
- O oráculo do Lunoda mudou para `CDC/oraculo-lunoda/` (a DEC-009 citava a pasta-pai).

### Alternativas consideradas
- **Fetch feito pelo próprio popup, com host_permission do claude.ai** — mais permissão permanente, e a origem da extensão pode ser tratada pelo site como terceira (cookies, verificação anti-robô).
- **Content script fixo no claude.ai** — rodaria em toda página do site sem o usuário pedir.
- **Normalizador já, pela memória do formato** — exatamente a dedução que o método proíbe.

### Consequências
A função injetada tem de ser autocontida (armadilha 14 do CONTEXT; um teste a recria só do próprio texto). Há um ciclo a mais — capturas do dono — antes do botão «Exportar».

---

## DEC-011 — Normalizador do Claude sobre o formato medido; o que vai para o Lunoda
**Data:** 2026-10-16 · **Status:** aceita (itens de nome, descrição e «IA Utilizada» pedidos pelo dono)

### Contexto
As 4 capturas reais (CONTEXT, «Formato da resposta do Claude») mostraram que o texto da mensagem não está no campo `text` e que o pensamento completo não vem. O dono pediu o título da conversa na frente do nome do arquivo, sugeriu o link na descrição do Lunoda e contou que marcava «IA Utilizada» à mão nos blocos da IA.

### Decisão
- Ramo atual: da raiz até `current_leaf_message_uuid`. Texto: itens `content[].text`, juntos com linha em branco. Ferramentas (`tool_use`/`tool_result`) ficam de fora.
- Pensamento: o texto completo quando vier; senão, os resumos (`summaries`) em lista. Hoje só vêm os resumos.
- Mensagens vazias ficam de fora; respostas seguidas da IA viram uma resposta só.
- Arquivos: só referência (nome, tipo, tamanho); `extracted_content` nunca vai para a exportação.
- Lunoda: descrição = link da conversa; «IA Utilizada» marcada na entrada e nos blocos da IA.
- Nome de arquivo: `<título>.json` e `<título>.md`, com o título seguro para o Windows; a captura bruta vira `<título> — claude-<uuid8>-<carimbo>.json`.
- Teste com as capturas reais fora do repo, por `CDC_CLAUDE_CAPTURES_DIR` (mesmo desenho do oráculo do Lunoda, DEC-009).

### Alternativas consideradas
- **Ler `text` da mensagem** — vem vazio: exportaria conversas em branco sem erro.
- **Incluir as chamadas de ferramenta** — em conversas de trabalho são centenas por resposta (até 696 numa captura); viram ruído. Fica como opção futura (IDEAS).
- **Uuid no nome do arquivo** — atrapalha a ordem por título que o dono usa; o link vai na descrição.

### Consequências
A exportação reproduz o que a tela mostra, menos o raciocínio completo, que a API web não entrega. Mudança no formato do claude.ai aparece como erro «Formato da conversa do Claude mudou», e o teste das capturas reais reprova turno vazio.

---

## DEC-012 — Formatos «simples» e opções lembradas no popup
**Data:** 2026-10-17 · **Status:** aceita — emendada por DEC-015 (o `.cdc.json` deixa de ser o arquivo de guarda; padrão de primeiro uso novo)

### Contexto
O dono pediu um formato «original/simples», em `.md` e `.json`, além do par do Lunoda. A DEC-005 já previa as opções de pensamento e de arquivos no popup; até a F1 elas ficavam fixas no padrão da DEC-008.

### Decisão
- Três formatos, cada um com uma caixa no popup; um clique em «Exportar» baixa todos os marcados:
  - **Lunoda**: `<título>.json` + `<título>.md`, como na F1.
  - **Markdown simples**: `<título> (simples).md`. É para ler: cabeçalho com link, IA (com o modelo), datas e número de turnos; um `## Você · N` e um `## Claude · N` por turno; sem marcadores e sem IDs. Segue as opções de pensamento e de arquivos.
  - **JSON do CDC**: `<título>.cdc.json` = `{format: "coletor-de-contexto", version: 1, exportedAt, conversation}`, com o modelo canônico INTEIRO. Ignora as opções: é o arquivo de guarda, de onde outro formato pode ser refeito depois.
- O modelo canônico ganha `model?` (o modelo que a plataforma informa); o Lunoda não o usa.
- Formatos e opções ficam em `chrome.storage.local`, chave `cdc.exportSettings`, permissão `storage`. A leitura é tolerante: campo faltando ou com tipo errado volta ao padrão, sem erro.
- Padrão do primeiro uso: só o Lunoda, pensamento desligado, arquivos ligados (DEC-008 mantida).

### Alternativas consideradas
- **Escolha única de formato (botões de rádio)** — exige um clique por formato para quem quer mais de um.
- **JSON do CDC respeitando as opções** — perderia a função de guarda: o que ficou de fora não volta.
- **«JSON simples» com a forma do Lunoda** — repetiria o `.json` do Lunoda.
- **Preferências em `localStorage` do popup** — some ao limpar dados do site da extensão e não é a API própria de extensão.

### Consequências
Formato novo = um exportador, uma caixa e um campo em `ExportFormats`/`parseSettings`. A `version` do JSON do CDC só muda com mudança incompatível do modelo canônico, registrada aqui.

---

## DEC-013 — Copiar para a área de transferência
**Data:** 2026-10-18 · **Status:** aceita (leva escolhida pelo chat a pedido do dono)

### Contexto
A IDEAS registrava «copiar o MD (ou só a última resposta) com um clique — útil para colar num handoff». O dono deixou a escolha da próxima leva da F2 com o chat.

### Decisão
- Dois botões no popup: **Copiar conversa** (Markdown simples da conversa inteira, com as opções de pensamento e arquivos) e **Copiar última resposta** (o texto da última resposta da IA no ramo atual, como veio, sem lista de arquivos).
- Se o último turno não tem resposta, vale a do turno anterior; sem nenhuma resposta, o popup avisa e não mexe na área de transferência.
- `navigator.clipboard.writeText` no popup, sem a permissão `clipboardWrite`.

### Alternativas consideradas
- **Copiar o MD do Lunoda** — cheio de marcadores; serve para importar, não para colar.
- **Um botão só, com escolha num menu** — um clique a mais para o caso mais comum.
- **Permissão `clipboardWrite`** — só necessária para `execCommand`; a API assíncrona funciona no popup aberto. Se o navegador recusar, a mensagem de erro aparece no popup e a permissão entra numa correção.

### Consequências
Nenhum exportador muda. A busca da conversa roda a cada cópia, como no «Exportar» (DEC-007: só sob demanda).

---

## DEC-014 — Template-update do KCM v1.124.0 → v1.162.1 com o perfil transplantado
**Data:** 2026-11-25 · **Status:** aceita

### Contexto
O pacote `261124-kcm-update-dev-v1.162.1` foi gerado com o perfil vazio: nome vazio e sistema operacional «não informado». Com isso o CEREBRO e as Instruções do pacote saem sem a seção «Ambiente», sem a linha do CMD e sem o nome. O manifesto manda tratar campo de perfil diferente como pergunta ao dono antes de fundir, e diz que o remédio é regerar o pacote — a regra existe para impedir que um pacote feito com o formulário de outro projeto copie o perfil errado. O chat aplicou a regra ao pé da letra (vazio lido como diferente) e perguntou «regerar ou transplantar», recomendando regerar. O dono recusou regerar por um campo vazio — é a segunda vez que o perfil chega vazio (o nome já viera como placeholder em 2026-10-16) — e corrigiu o perfil: abre o Claude Code pelo PowerShell (no CMD o Code não funciona direito, causa desconhecida) e cola os comandos dele no CMD [relatado pelo dono].

### Decisão
- Fusão a partir do pacote (CEREBRO e Instruções), com transplante marcado do que é deste projeto: os 4 itens de «Técnicas específicas deste projeto»; a seção «Ambiente (sistema operacional)», agora com CMD (comandos do dono) e PowerShell (onde ele abre o Code); o aviso de sistema operacional em «Commit pronto ao final»; o título e a linha do Windows nas Instruções.
- Duas regras locais novas em «Técnicas específicas»: (1) campo de perfil VAZIO no pacote e já declarado aqui = transplante sem pergunta; só campo PREENCHIDO com valor diferente é pergunta; (2) os insumos permanentes da pasta-pai são `oraculo-lunoda/`, `capturas-claude/cdc-raw/` e `exportacoes-cdc/<AAMMDD-HHMM>/` — desvio da convenção `material/` do kit; `exportacoes-cdc/` é dado de teste do produto, não a «pasta de histórico das conversas» do kit, e o chat arquiva nela movendo.
- Os choques do inventário foram resolvidos pelo pacote: o bloco de commit é da WO quando houver WO; a config sai sempre, por raia; skill muda por WO e o `settings.json` o chat grava inteiro e confere; a pasta-pai segue o desvio acima.
- Entram inteiros do pacote: `meta/GUIA-DO-KIT.md` (novo), as skills `apply-wo`/`wrap`/`sondar` e `meta/workorders/_TEMPLATE.md`. `settings.json` ganha `git show`, `git cat-file`, `wc`, `grep`, `head`; `.gitignore` ganha `.claude/settings.local.json`; `CLAUDE.md` ganha a seção «Auditoria das instruções» e a linha do terminal do dono, e perde a linha «Parou…» (a skill nova grava o relatório também na parada); CONTEXT ganha «Build e validação»; LOG-TEMPLATE ganha «Entregas».

### Alternativas consideradas
- **Regerar o pacote com nome e SO** — recusada pelo dono: regerar por campo vazio é custo recorrente, e o projeto já declara o perfil.
- **Fundir sem o transplante** — apagaria o perfil e as técnicas que este projeto aprendeu.
- **Ficar no kit v1.124.0** — perderia as correções (relatório na parada, idempotência das WOs, contagem de caracteres com locale) e o GUIA.

### Consequências
Os 6 carimbos do kit dizem v1.162.1. O perfil vive no CEREBRO e nas Instruções como transplante marcado, e o próximo update o transplanta de novo sem perguntar. As Instruções novas só valem para o chat depois que o dono as colar no painel do Projeto. Feedback ao kit no IDEAS.

---

## DEC-015 — Resposta bruta como formato do «Exportar»; padrão «simples + bruta»
**Data:** 2026-11-26 · **Status:** aceita (decisão do dono sobre a análise `meta/analises/261126-ANALISE-formatos-de-exportacao.md`)

### Contexto
O dono exportava 5 arquivos por conversa (Lunoda `.json` e `.md`, `(simples).md`, `.cdc.json` e a bruta do botão de depuração). Medido em 51 conversas de 28 projetos (2026-11-26): os quatro formatos processados têm o mesmo conteúdo; só a bruta guarda as entradas e resultados de ferramenta (12,1 e 14,1 milhões de caracteres, contra 2,86 milhões de texto) e os ramos editados (52 mensagens em 11 conversas); os projetos só leem o `(simples).md`. O dono não importa mais no Lunoda.

### Decisão
- Caixa «Resposta bruta (.json, sem perda)» no popup, lembrada em `formats.raw`; o arquivo é o texto da API byte a byte, em `cdc-raw/` com o nome do antigo botão.
- O popup salva a bruta ANTES de normalizar: se o formato do site mudou, ela sobrevive à falha do normalizador, e o aviso diz que ela foi salva.
- Padrão de primeiro uso: Markdown simples + resposta bruta; preferência salva sem `formats.raw` ganha a bruta marcada. Pensamento e arquivos seguem a DEC-008.
- O botão «Salvar resposta bruta (depuração)» sai (emenda a DEC-010). O `.cdc.json` continua disponível, mas deixa de ser o arquivo de guarda (emenda a DEC-012): a bruta é a fonte, e o reprocessar (leva seguinte) partirá dela.
- O teste das capturas reais aceita resposta da IA sem texto quando há pensamento ou arquivo, e reprova a conversa sem nenhum texto da IA (armadilha 18 do CONTEXT).

### Alternativas consideradas
- **Manter os 5 arquivos** — é o problema.
- **Só o `(simples).md`** — perde o que só a bruta tem e não se refaz se a conversa sumir do claude.ai.
- **`.cdc.json` como guarda** — não guarda ferramentas nem ramos.
- **Manter o botão de depuração ao lado da caixa** — duas formas de fazer a mesma coisa; a caixa salva antes de normalizar, que era o papel do botão.

### Consequências
Por conversa, 2 arquivos em vez de 5 no uso do dono. Formato que deixou de ser exportado só se refaz exportando de novo até o reprocessar existir. As 50 brutas reais dos projetos viram corpus do teste de capturas.

**Correção (2026-11-27):** os números do Contexto acima saíram de uma busca cortada em silêncio por `timeout`. Remedido sem corte: 49 pastas de histórico, 141 conversas (284,1 MB, 209,5 MB de brutas); nas 140 brutas, 45,9 milhões de caracteres nas entradas de ferramenta contra 10,0 milhões de texto, e 211 mensagens fora do ramo em 29 conversas. A decisão não muda. O teste das capturas reais passa nas 140 brutas.

---

## DEC-016 — Método C: o chat grava tudo; o dono versiona pelo bloco; a WO só quando se paga
**Data:** 2026-11-27 · **Status:** aceita (proposta do kit v1.169.0, adotada pelo dono: «Adoto o método C»)

### Contexto
Até a wo0011, o chat escrevia a WO com âncora e o Code aplicava, validava e commitava; o Code também escrevia STATUS, DECISIONS e CHANGELOG. Na wo0011 o chat já tinha escrito e validado o código numa cópia do repositório (`npm ci` limpo + `npm run check`) e o traduziu em 33 âncoras só para o Code reaplicar — o Code chegou ao mesmo resultado byte a byte. As wo0009 e wo0010 eram só documentos. O kit v1.169.0 propôs o método C, com a regra de só fundir essa parte com o sim do dono.

### Decisão
- O chat grava na pasta tudo o que entra no commit — código e documentos, STATUS, DECISIONS e CHANGELOG inclusive — por troca exata (arquivo novo inteiro, em LF); com build ou teste, roda-os numa cópia do HEAD fora da pasta, com os arquivos dele por cima, antes de entregar.
- O dono versiona pelo bloco de git: **um bloco de código só, para copiar uma vez** (pedido do dono em 2026-11-27), em CMD, abrindo com `cd /d` do repositório. O bloco pode rodar a validação do projeto antes do commit, encadeada com `&&`.
- A WO (forma «conferência») só vem com um dos quatro motivos do CEREBRO: passo que o chat não roda, git arriscado, lote grande, ou `.claude/`.
- Alarme: um erro que chegue a um commit, ou duas WOs seguidas paradas por conteúdo, suspende o método (linha no STATUS).

### Alternativas consideradas
- **Seguir com a WO de edições para tudo** — custo dobrado sem ganho medido: o chat já valida, e o Code só reaplicava.
- **Método C sem a validação no bloco** — perde a segunda conferência no Windows do dono; o `npm run check` no bloco a devolve sem custo.

### Consequências
Some a leitura independente do Code nos ciclos sem WO: o que escapar ao chat só é pego pelo `npm run check` do bloco, pela leitura do dono e pela conferência de volta (`git show --stat`) no turno seguinte. O CEREBRO, as Instruções, o `CLAUDE.md` e as skills passam ao kit v1.169.0.

---

## DEC-017 — Reprocessar arquivos guardados numa página da extensão
**Data:** 2026-11-27 · **Status:** aceita (aprovada pelo dono em 2026-11-26; spec `specs/261127-f2-reprocessar.md`)

### Contexto
Com a DEC-015 o dono passa a guardar só a bruta e o `(simples).md`. Para ter outro formato sem exportar de novo (e sem depender de a conversa existir no claude.ai), falta gerar a partir do arquivo guardado. Medido nos 49 históricos: da bruta, o `(simples).md` reprocessado é igual ao guardado em 128 de 140, e as 12 restantes diferem só no tamanho de imagens; do `.cdc.json`, 141 de 141.

### Decisão
- Página da extensão `reprocess.html` (entrypoint `src/entrypoints/reprocess/`), aberta numa aba pelo botão «Reprocessar arquivos guardados…» do popup, com ou sem conversa aberta.
- Entrada: vários arquivos de uma vez (escolher ou arrastar); reconhece a resposta bruta do Claude (`chat_messages`) e o JSON do CDC versão 1. Outro conteúdo é erro só daquele arquivo.
- Saída: os formatos marcados (simples, Lunoda, JSON do CDC; a caixa da bruta não existe ali), com os mesmos nomes do «Exportar», em `Downloads/cdc-reprocessado/<AAMMDD-HHMM>/`. Preferências compartilhadas com o popup.
- `buildExportDownloads` passa a chamar `buildConversationDownloads` (a partir da conversa já normalizada), que o reprocessar usa — os dois dão os mesmos arquivos.
- Teste de fidelidade por variável de ambiente (`CDC_REPROCESS_PAIRS_DIR`): reprocessado = guardado, fora a data de exportação e o tamanho de imagem.

### Alternativas consideradas
- **No popup** — ele fecha quando perde o foco, e o seletor de arquivos tira o foco.
- **Só a bruta como entrada** — deixaria de fora a conversa que só tem `.cdc.json` (1 das 141) e o atalho para as 141 antigas.
- **Gravar ao lado do arquivo de origem** — a extensão só escreve em Downloads.

### Consequências
Nenhuma permissão nova. O tamanho de imagem é o único ponto em que o reprocessado pode diferir de um `(simples).md` antigo (hipótese: a API às vezes omite o `size_bytes`).

---

## DEC-018 — Blocos para o dono em PowerShell, sem linha de comentário dentro
**Data:** 2026-11-27 · **Status:** aceita — emendada por DEC-020 (pedido do dono, nota `261127-1652`; desvio do kit v1.169.0)

### Contexto
O kit v1.169.0 manda todo bloco de terminal dizer na 1ª linha para qual shell foi escrito (`REM CMD` ou `# PowerShell`). O primeiro bloco nesse formato (o do commit `a51da8a`) rodou certo, mas o dono não quer texto que não faz nada dentro de algo feito para copiar e colar; e achou o PowerShell mais fácil de abrir no Windows 11 que o CMD. Ele já abre o Claude Code pelo PowerShell.

### Decisão
- Os comandos que o dono roda — o bloco de git do método C, sobretudo — vêm em PowerShell, compatível com o Windows PowerShell 5.1: sem `&&` (encadeamento por `if ($LASTEXITCODE -eq 0) { … }`), `npm.cmd` em vez de `npm` (o `npm.ps1` cai na política de execução padrão), `Set-Location "<pasta>"`.
- Um bloco só, sem linha de comentário dentro; o shell se diz no texto, antes do bloco.
- CMD só quando o comando exigir, e dito antes.

### Alternativas consideradas
- **Seguir o kit (shell na 1ª linha, como comentário)** — o dono recusou: atrapalha o copiar e colar.
- **PowerShell 7 com `&&`** — não é o que vem no Windows 11; o bloco quebraria no 5.1.

### Consequências
CEREBRO («Ambiente»), Instruções e `CLAUDE.md` dizem PowerShell; as Instruções voltam ao painel. Feedback ao KCM no aviso de lido da carta 01 e no IDEAS.

**Emenda (2026-11-27, mesmo dia):** o dono mostrou o modelo que quer (print `Captura de tela 2026-11-26 104723.png`, bloco de outro projeto): `cd "<pasta>"`, `git add -A`, `git commit -m "…"`, `git push`, um por linha — roda igual no CMD e no PowerShell, sem nada exclusivo de um shell. Os encadeamentos do PowerShell (`if ($LASTEXITCODE -eq 0) { … }`, `Set-Location`) saem: complicam um bloco que só precisa ser colado, e a validação que justificaria parar no erro o chat já roda antes, numa cópia. Ficam: um bloco só, sem comentário dentro, e `npm.cmd` quando o dono precisar rodar `npm`.

---

## DEC-019 — Arquivos escritos pela IA: índice no simples e `(arquivos).md` à parte
**Data:** 2026-11-28 · **Status:** aceita (opção 2 da análise `meta/analises/261128-ANALISE-arquivos-escritos-pela-ia.md`, aprovada pelo dono; spec `specs/261128-f2-arquivos-escritos.md`)

### Contexto
A IA escreve arquivos por ferramenta e o `(simples).md` não mostra nada disso. Medido nas 140 brutas: 122 conversas criam 2.016 arquivos, 2,1× o texto da IA (p90 9,6×); metade em rascunho; 54% das edições são em arquivos que a conversa não criou; shell é 48,6% das entradas de ferramenta.

### Decisão
- O modelo canônico ganha, em `Message`, `writes` (`FileWrite`: caminho, `create`/`edit`, texto ou trecho antes/depois, `replace_all`) e `presented` (caminhos de `present_files`), opcionais. O normalizador os lê de `create_file`/`Write` e `str_replace`/`Edit`, só nas respostas da IA. Resposta só com escrita deixa de ser «vazia».
- `(simples).md`, com a lista de arquivos ligada: uma linha «**Arquivos escritos:** …» por resposta, nome curto, criado vence editado. Resposta sem nada a mostrar não abre título.
- Formato novo `<título> (arquivos).md`, **desmarcado por padrão**, no popup e no «Reprocessar»: versão final de cada arquivo, na ordem em que apareceu; edição aplicada só quando o trecho é único (ou `replace_all`), senão «⚠ Reconstrução parcial»; arquivo de fora só com os trechos; rascunho só pelo nome, com a caixa «Rascunhos inteiros»; aviso fixo de que shell fica de fora.

### Alternativas consideradas
- **Tudo dentro do `(simples).md`** — ~3× no total, 10× no p90; deixa de ser leitura.
- **Extrair para uma pasta de arquivos** — até 77 downloads por conversa, caminho Linux no Windows, arquivo quebrado sem aviso. Fica como ideia.
- **Só os apresentados** — perde o trabalho de bastidor.

### Consequências
- O `.cdc.json` (modelo inteiro) cresce com o conteúdo escrito; em troca, o reprocessar a partir dele também gera o `(arquivos).md`.
- Turno em que a IA só escreveu arquivo, antes descartado, agora aparece: no simples com o índice (lista ligada); no Lunoda como bloco da IA vazio — o mesmo que já acontecia com resposta só de pensamento e pensamento desligado (armadilha 18). O dono não importa mais no Lunoda (DEC-015); fica assim.
- O teste de fidelidade tira o índice e o título que ficaria vazio sem ele: os 140 `(simples).md` guardados são anteriores.

---

## DEC-020 — Template-update do KCM v1.169.0 → v1.170.0: `git -C` no bloco do dono
**Data:** 2026-12-01 · **Status:** aceita (carta 02 do KCM e pacote `261128-kcm-update-dev-v1.170.0/`; merge pelo `_DELTA.md`)

### Contexto
O kit v1.170.0 troca o `cd "<pasta>"` que abria o bloco de git por `git -C "<pasta>"` em cada linha: o terminal não para num `cd` que falha, e o resto commita onde ele estava — foi a causa do `d956c98` (um bloco de outro projeto commitou aqui). O kit também absorveu o que a DEC-018 e a emenda pediam: sai a regra «a 1ª linha diz o shell», e o bloco leva só comandos que rodam iguais no CMD e no PowerShell, sem comentário, com `npm.cmd`.

### Decisão
- Fusão pelo `_DELTA.md` (12 linhas): CEREBRO (3 trechos + carimbo), Instruções (2), `CLAUDE.md` (1); `GUIA-DO-KIT.md` trocado inteiro; carimbo nas 3 skills e no molde de WO. Os 12 trechos entraram; 0 perguntas ao dono. Revogadas: 0 a varrer (projeto já na v1.169.0). Modos: Code sim, marcador presente; ASU e grupo sem marcador. Perfil: nome e SO iguais, o resto vazio (transplante, DEC-014).
- Três linhas vivas não batiam com o «antes» do delta, porque este projeto já as tinha especializado (DEC-018). Vale o pacote, com o que é só deste projeto transplantado: (1) na linha do sistema nas Instruções saem os exemplos `cd "<pasta>"`, `git add -A`, `git commit -m`, `git push`, e ficam «comando de um shell só vem avisado antes» e «o Claude Code eu abro pelo PowerShell»; (2) o item «Neste projeto» da seção «Ambiente» do CEREBRO deixa de ser «desvio do item acima» e vira complemento, com `git -C` no lugar do `cd`; (3) a linha «Terminal do dono» do `CLAUDE.md` troca os mesmos exemplos pelo `git -C`.
- A DEC-018 fica emendada por esta: o bloco do dono é `git -C "<pasta>" add -A`, `git -C "<pasta>" commit -m "…"`, `git -C "<pasta>" push`, um por linha, num bloco só.

### Alternativas consideradas
- **Manter o `cd` (o modelo do print do dono)** — é o que deixou passar o `d956c98`; com o `-C`, a pasta errada vira erro em cada linha.
- **Merge completo, arquivo por arquivo** — o delta está muito abaixo do teto (12 de 400 linhas), e os arquivos «igual» não mudaram.

### Consequências
As Instruções mudaram: o merge só fecha quando o dono colar o `INSTRUCOES-DO-PROJETO.md` no painel do Projeto (pendência no STATUS). Os seis carimbos dizem v1.170.0. Nada muda na extensão.

---

## DEC-021 — Históricos do CDC só com bruta + simples; as brutas dos históricos viram o corpus de teste
**Data:** 2026-12-01 · **Status:** aceita (opção 2 da análise `meta/analises/261201-ANALISE-limpeza-dos-historicos.md`, aprovada pelo dono: «aprovo a opção 2 por movimento»)

### Contexto
Os históricos dos projetos tinham os 5 formatos de antes da DEC-015. Medido em 2026-12-01: 64 pastas, 1.186 arquivos, 549 MB; o reprocessar refaz o `(simples).md` de todas as 235 brutas com fidelidade total. Na pasta-pai do CDC, `capturas-claude/` (7 brutas de outubro, de conversas que têm bruta mais nova nos históricos) e `exportacoes-cdc/` (exportações de outubro de duas conversas) tinham ficado redundantes.

### Decisão
- Em todos os históricos ficam a bruta e o `(simples).md` de cada conversa. Saem, por movimento para `<área>/_descarte-cdc-261201/` (caminho original preservado, `_LISTA.txt` em cada uma), o Lunoda `.json`, o Lunoda `.md` e o `.cdc.json` que tenham bruta, e os `.cdc.json` soltos em subpastas de tópico com bruta ao lado: 721 arquivos, 103,2 MB, em 12 áreas. Ficam as exceções sem bruta (1 `.cdc.json`, 4 Lunoda `.md`). A pasta de histórico sem `(CDC)` no nome ganhou o sufixo. O dono apaga os descartes quando quiser.
- O teste do normalizador (`CDC_CLAUDE_CAPTURES_DIR`) passa a ler as brutas dos históricos; a cobertura inteira é uma pasta de atalhos montada pelo chat. `capturas-claude/`, `exportacoes-cdc/`, `cdc-reprocessado/` e a cópia avulsa da bruta do Hey Mother 3 foram para `CDC/-para-excluir/`. `oraculo-lunoda/` fica: é o único gabarito do exportador Lunoda.
- Fecha a observação do nome de arquivo no segundo perfil do Chrome (2026-10-20): não voltou em seis semanas.

### Alternativas consideradas
- **Apagar direto** — sem volta; o movimento custa o mesmo e deixa a janela de conferência.
- **Compactar as brutas em `.zip`** — o «Reprocessar» não lê `.zip`. A compressão do NTFS fica adiada.

### Consequências
Históricos de 549 MB para 447 MB. Depois do movimento: 241 `(simples).md`, 236 brutas, 1 `.cdc.json` e 4 Lunoda `.md`; teste do reprocessar sobre os pares e do normalizador sobre as 237 brutas: 500 testes verdes. `CLAUDE.md`, CONTEXT, CEREBRO («Técnicas») e GLOSSARY passam a apontar para os históricos.

---

## DEC-022 — Exportação numa subpasta com modelo; ícone «conversa vira página»
**Data:** 2026-12-01 · **Status:** aceita (escolhas do dono: «Ícone b, e no nome de arquivo vamos de (1) subpasta com modelo»; spec `specs/261201-f2-subpasta-e-icone.md`)

### Contexto
O «nome de arquivo configurável» da F2 nunca teve forma definida. O que dói no uso real é o destino, não o nome: a exportação cai solta em `Downloads` e o dono a leva à mão para `- Histórico - <projeto> (CDC)/` (DEC-015, DEC-021). A extensão usava o ícone genérico do Chrome.

### Decisão
- Preferência `folderTemplate`, padrão `- Histórico - {projeto} (CDC)`; `{projeto}` = título sem o número do fim, `{título}` = título inteiro; `/` cria níveis; vazio = direto em `Downloads`. Vale para todos os arquivos do «Exportar», a bruta em `<subpasta>/cdc-raw/`. Partes puras em `src/popup/folder.ts`.
- Ícone: proposta B de quatro (canvas de design de 2026-12-01), PNG de 16/32/48/128 px em `public/icon/`, fonte SVG em `src/assets/icon/`; o de 16 px sem a linha de baixo.

### Alternativas consideradas
- **Modelo do nome do arquivo** (opção 2) — não resolve o mover à mão; o nome atual já começa pelo título.
- **Gravar direto na pasta do projeto** — a API de downloads do Chrome só grava dentro de `Downloads`.
- **Ícone gerado por IA de imagem** — raster com ruído e ilegível em 16 px; o SVG é exato em todo tamanho.

### Consequências
- Quem já usava a extensão passa a exportar na subpasta no primeiro uso depois da atualização (preferência sem o campo ganha o padrão); apagar o modelo devolve o comportamento antigo.
- O «Reprocessar» continua em `Downloads/cdc-reprocessado/`; o «Copiar» não muda.
- Os arquivos gravados pelo chat chegam ao disco com metadados de procedência (C2PA) embutidos pela plataforma; a imagem é a mesma.

---

## DEC-023 — Popup só com a ação; configurações na página da engrenagem; 404 tenta as outras organizações
**Data:** 2026-12-03 · **Status:** aceita (pedido do dono, nota `261201-1218`; o erro da nota `261201-1217` e o print `Captura de tela 2026-12-01 121633.png`)

### Contexto
- Com a «Pasta em Downloads» (DEC-022), o popup ficou longo e o «Exportar» desceu para o fim. O dono pediu uma engrenagem que leve à página do «Reprocessar» («lá já tem as configurações»), tirar o botão «Reprocessar», e um «Exportar» maior e mais fácil de achar, com os «Copiar» menores e mais afastados.
- Em 2026-12-01 a exportação em lote do mapsmith parou em «mapsmith 13» com `GET da conversa respondeu 404 … chat_conversation_not_found`. Medido: as outras 15 conversas saíram inteiras (fidelidade do reprocessar e normalizador, 56 testes verdes; ramo da raiz à folha completo, nenhuma mensagem `truncated`); a 13 não foi salva. Causa **não confirmada**: o 404 vem do claude.ai, e o CDC usava só a PRIMEIRA organização com «chat» — uma conversa de outra organização da mesma conta daria exatamente esse erro; também daria uma conversa apagada ou uma aba desatualizada.

### Decisão
- Popup: título, engrenagem (abre `reprocess.html`), estado, «Exportar» grande (46 px, verde do ícone), uma linha com o resumo das escolhas (`describeSettings`) e os dois «Copiar» menores, 18 px abaixo. O popup só LÊ as preferências.
- `reprocess.html` vira «Configurações e reprocessar»: todas as caixas (a da bruta inclusive), o modelo da subpasta, e o «Reprocessar» numa seção abaixo.
- `fetchClaudeConversationRaw` tenta cada organização com «chat»; só o 404 passa para a seguinte; outro erro para ali. 404 em todas → erro que diz quantas; o popup acrescenta a dica de recarregar a página da conversa.

### Alternativas consideradas
- **Recolher as configurações num `<details>` no popup** — continua empurrando o botão quando aberto, e o dono pediu a página.
- **Pedir a organização ao dono** — ele não sabe o id; a lista da conta já diz quais têm chat.

### Consequências
Mudar uma preferência pede abrir a engrenagem (uma aba nova). Se o 404 do mapsmith 13 era de outra organização, ele exporta agora; se persistir, a conversa não existe para esta sessão.

**Emenda (2026-12-03):** a hipótese da organização estava errada para o mapsmith 13 — a conta tem uma organização de chat só, e o HAR da aba mostrou que ele é uma sessão de agente do Cowork remoto (`/v1/code/sessions/cse_…`, tag `product:cowork-remote`), que não existe em `chat_conversations` (armadilha 20). A busca em todas as organizações continua (custa um pedido a mais só no 404); a dica do popup passa a dizer que provavelmente é uma sessão de agente, em vez de «apagada ou de outra conta».

---

## DEC-024 — Template-update do KCM v1.170.0 → v1.172.0
**Data:** 2026-12-03 · **Status:** aceita (carta 03 do KCM e pacote `261201-kcm-update-dev-v1.172.0/`; merge pelo `_DELTA.md`)

### Contexto
O delta mediu 6 arquivos com mudança, 21 linhas: o CEREBRO encolhe (o detalhe de duas regras longas de higiene vai para a seção nova do GUIA, «Higiene — o detalhe das regras longas»), o método C completo na skill `/wrap`, no molde de WO e no `CLAUDE.md`, e o bloco de terminal que não é de git abre com `pushd "<pasta>"` no Windows.

### Decisão
- Os 15 trechos do delta entraram por troca exata, cada âncora com 1 ocorrência; 0 perguntas ao dono. `GUIA-DO-KIT.md`, as três skills e o molde de WO ficaram iguais aos do pacote (comparados byte a byte); CEREBRO = pacote + «Técnicas» + o item «Neste projeto» de «Ambiente»; `CLAUDE.md` e Instruções = pacote + o que já era deste projeto. Revogadas: 0 a varrer. Seis carimbos em v1.172.0.
- O texto que saiu do CEREBRO para o GUIA não volta pelo transplante.

### Consequências
As Instruções mudaram (uma linha: «a pasta-pai (sem acesso a ela, peça)»): o merge fecha quando o dono colar o `INSTRUCOES-DO-PROJETO.md` no painel. Blocos de terminal que não são de git passam a abrir com `pushd`.

---

## DEC-025 — Sessões de agente (Cowork remoto): bruta em embrulho de eventos, lidas pelo normalizador do chat
**Data:** 2026-12-03 · **Status:** aceita (pedido do dono: «façamos agora o negócio do agente»; a exportação de dados do claude.ai não serve, porque exporta tudo, não uma conversa)

### Contexto
O «mapsmith 13» é uma sessão `product:cowork-remote` (armadilha 20): abre em `claude.ai/chat/<uuid>`, mas não existe em `chat_conversations`. Medido no Chrome do dono (2026-12-03): `/v1/code/sessions?tags=cowork-remote` lista a sessão pelo título; `/v1/code/sessions/cse_…/events` (cabeçalhos `anthropic-version: 2023-06-01`, `anthropic-beta: ccr-byoc-2025-07-29`, `x-organization-uuid`) devolve os eventos em páginas (`limit` e `cursor`/`next_cursor`), mais novos primeiro: 705 eventos, `sequence_num` de 1 a 705, sem buraco. O uuid da página não aparece em nenhum campo da sessão: a página o deriva do id da sessão por uma regra não encontrada.

### Decisão
- A busca do popup, depois do 404 em todas as organizações, procura entre as sessões `cowork-remote` a de título igual ao da aba (`document.title` sem « - Claude»); mais de uma com o mesmo título é erro que pede renomear. Grava um **embrulho**: `{format: 'claude-session-events', version: 1, uuid, name, session, events}` — o objeto da sessão e os eventos como vieram, em ordem. Não é o texto byte a byte de uma resposta (são várias páginas juntadas); é a fonte sem perda da sessão.
- `src/adapters/claude/session.ts` converte o embrulho no formato de `chat_messages` e chama o normalizador do chat (ramo, junção de respostas, escritas da DEC-019). Fora: eventos que não são mensagem, subagentes, lembretes do sistema (`shouldQuery: false`), ecos de comando (`isReplay`) e as imagens em base64 (o anexo vira referência pelo nome). `SendUserFile` vira entrega e arquivo gerado; `AskUserQuestion` entra como «Perguntas ao dono» na resposta da IA e a resposta do dono como «Respostas», num turno dele — como na tela.
- «Exportar», «Copiar» e «Reprocessar» aceitam as duas brutas (`normalizeClaudeRaw`).

### Alternativas consideradas
- **Exportação de dados do claude.ai** — exporta a conta inteira; o dono quer uma conversa.
- **Reconstruir do HAR** — o HAR da aba não trazia nenhuma mensagem da sessão (medido).
- **Achar a sessão pelo uuid** — a regra que liga o uuid ao id da sessão não foi encontrada; o título é a chave disponível, com o erro explícito quando é ambíguo.
- **Ler o DOM** — perde ferramentas, escritas e anexos.

### Consequências
- O pensamento da sessão vem vazio (só assinatura): o bloco «Pensamento» não aparece para sessões.
- Sessão renomeada depois de aberta a aba, ou duas com o mesmo título, não exporta até a aba e o título baterem.
- Teste com sessões reais fora do repositório: `CDC_CLAUDE_SESSIONS_DIR` (pasta com brutas de sessão).
- Medido no mapsmith 13: `(simples).md` com 7 turnos (5 pedidos e 2 respostas a perguntas), 30,7 KB.

---

## DEC-026 — «Exportar todas as conversas da conta», no service worker, uma por vez
**Data:** 2026-12-11 · **Status:** aceita (escolha do dono: «vamos de (A) exportar todas as conversas da conta, com a sessão de agente pelo identificador»; spec `specs/261211-f4-exportar-todas.md`)

### Contexto
O dono apaga as conversas depois de exportar: em 2026-12-10 a conta tinha 22 conversas não arquivadas, uma por Projeto na maioria — o lote por Projeto economizaria pouco. Medido em 2026-12-11: as 23 da lista respondem em `chat_conversations/{uuid}`, inclusive as 11 com `workspace_session_id`; uma sessão `cowork-remote` fica fora da lista. O `workspace_session_id` não serve para a sessão de agente aberta numa aba (ela não está na lista), então a exportação de UMA sessão pelo popup segue pelo título (DEC-025).

### Decisão
- Botão «Exportar todas as conversas da conta» no popup, em qualquer página do claude.ai. O lote roda no service worker (`src/entrypoints/background.ts`), com `executeScript` na aba onde o popup abriu (a permissão `activeTab` dela); o popup pode fechar. Nenhuma permissão nova.
- Lista (`listClaudeConversations`, na página): as conversas não arquivadas de cada organização com chat (`chat_conversations_v2`, páginas de 100) e as sessões `cowork-remote` fora dela — estas buscadas direto pelo id (`fetchClaudeConversationRaw(id, {sessionId})`), sem título; a bruta guarda o id da sessão como `uuid` e o `session_url` como `url`.
- Uma conversa por vez, 1,5 s entre elas; cada uma como o «Exportar» (formatos marcados, subpasta do modelo, bruta primeiro). Erro numa conversa entra no resumo e o lote segue. Downloads como `data:` URL (o service worker não tem `createObjectURL`).
- Progresso e resumo em `chrome.storage.session` (`cdc.batch`), lidos pelo popup.

### Alternativas consideradas
- **Lote por Projeto** — hoje 1 conversa por Projeto na maioria.
- **Rodar no popup** — o popup fecha ao perder o foco e mataria o lote.
- **Rodar na página de configurações** — precisaria achar a aba do claude.ai sem a permissão `tabs`.

### Consequências
- Emenda a DEC-007 no ponto «uma conversa por clique»: o lote é um clique para N conversas, ainda sob demanda e com intervalo, nunca em segundo plano sozinho.
- A aba não pode mudar de página durante o lote (a permissão `activeTab` cai); o popup avisa.
- Conversa já exportada sai de novo (o Chrome numera o nome repetido); pular as já exportadas fica para depois.

**Emenda (2026-12-11, roteiro do dono):** o dono fechou a aba no meio do lote para testar; o lote parou na 7.ª conversa e o novo clique recomeçou do zero, baixando de novo as 7 (arquivos `(1)`) [relatado pelo dono; medido pelos horários em `Downloads`]. Agora: (1) o lote guarda a lista em `cdc.batch` e, se parou no meio (aba fechada, ou o service worker morreu sem gravar o fim — «rodando» sem sinal de vida há mais de 90 s), o botão vira «Continuar o lote (faltam N)» e segue de onde parou; (2) aba fechada para o lote com esse motivo, em vez de um erro solto; (3) erro inesperado numa conversa (no download, por exemplo) fica nela e o lote segue; (4) o resumo diz o motivo de cada erro. Pendente: a «Reclamação para Anthropic» (sessão, 24.ª) não saiu na 2.ª rodada e a causa não foi achada (a sessão responde 200 lida à mão, uma organização só); o motivo agora aparece no resumo. A conversa em curso quando o lote parou pode sair duas vezes ao continuar.

**Fecho da emenda (2026-12-11, roteiro curto):** fechar a aba no meio, reabrir e «Continuar o lote» seguiu de onde parou, itens 1 a 5 ok; a «Reclamação para Anthropic» saiu na rodada nova [relatado pelo dono, prints do popup e do `chrome://downloads`]. A falta dela na rodada de antes ficou sem causa achada (a hipótese de outra organização foi medida e refutada: a conta tem uma só). Entra na 0.5.0.
