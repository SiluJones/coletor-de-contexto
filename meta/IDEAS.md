# IDEAS.md — Brainstorm e Visão

> **Segundo cérebro** do projeto. Captura tudo, mesmo solto.
> Nunca perde: implementada vai para «Concluídas»; recusada vai para «Descartadas» com o motivo.

---

## 💡 Ideias Ativas — Usuário
### 2026-10 — Suporte a outras IAs (ChatGPT, Gemini…)
Além do Claude, coletar do ChatGPT, do Gemini e de outras. Viável: ChatGPT por API interna, Gemini só por DOM (mais frágil). Planejado na F3 do ROADMAP. O dono perguntou de novo em 2026-11-09 (nota `261109-0952`); resposta: sim — o modelo canônico já separa a plataforma do formato (DEC-002, DEC-003), cada IA é um adaptador novo.

### 2026-10 — Capturar o pensamento da IA
Incluir o processo de pensamento quando a plataforma o expõe. Coberto por DEC-005 e DEC-008: bloco próprio «Pensamento», desligado por padrão.

### 2026-10 — Arquivos anexados e gerados
Registrar os arquivos que o usuário anexa e os que a IA gera — ou ignorá-los. Coberto por DEC-005 (referência sim, binário não).

### 2026-10 — Lunoda importar o `.md` no futuro
Hoje o Lunoda importa só `.json`. Os marcadores `<!-- CONTEUDO:INICIO/FIM -->` do MD já permitem um importador. A mudança é no Lunoda, não aqui.

---

## 🤖 Ideias Ativas — Assistente
### 2026-10-16 — Modo «continuar entrada»
Exportar só os turnos novos de uma conversa já exportada e anexá-los à entrada existente do Lunoda, preservando os IDs dos blocos antigos. Combina com o uso real: projetos longos com conversas que continuam.

### 2026-10-16 — Ramos como versões
Exportar respostas regeneradas ou pedidos editados (ramos da árvore) em vez de só o ramo atual. Como `version` já é o número do turno (DEC-008), os ramos precisariam de outro mecanismo — por exemplo, um bloco a mais com subtítulo «Claude (alternativa 2)».

### 2026-10-16 — Detectar o bloco de fecho do KCM
Reconhecer nas respostas o bloco «Próximo / Peça no próximo turno» e expô-lo à parte (ex.: copiar só a frase do próximo turno). Específico do fluxo do dono.

### 2026-10-16 — Firefox
O WXT gera build para Firefox a partir do mesmo código; custo baixo depois do MVP.

### 2026-10-16 — Outros formatos de saída
Obsidian com front matter próprio, HTML. Cada um é só mais um exportador (DEC-003) e mais uma caixa no popup (DEC-012). O pedido do dono de um formato «original/simples» (`.md` e `.json`) foi feito na wo0005 — ver «Concluídas».

### 2026-11-27 — Reprocessar uma pasta inteira
Na página «Reprocessar», escolher uma pasta (`webkitdirectory`) em vez de arquivos — por exemplo um `- Histórico - <projeto> (CDC)` inteiro, com o `cdc-raw/` dentro. Fora da primeira leva (DEC-017); volta se escolher arquivo a arquivo pesar.
### 2026-11-28 — Extrair os arquivos escritos para uma pasta
Os arquivos escritos pela IA como arquivos de verdade (`<título> (arquivos)/…`), não dentro de um `.md`. Opção 3 da análise de 2026-11-28, fora da DEC-019: até 77 downloads por conversa (ou dependência para zip) e arquivo com edição não aplicada sairia quebrado sem aviso. Volta se o dono precisar reaproveitar código direto do histórico.

### 2026-11-28 — Escrita por shell no `(arquivos).md`
Metade das entradas de ferramenta são comandos de shell (heredoc, `python - <<`). Reconhecer o caso simples (`cat > arquivo <<'EOF'`) daria parte desses arquivos; o resto não é reconstruível. Fora da DEC-019; medir quantos são heredoc simples antes de decidir.

### 2026-10-16 — Incluir as chamadas de ferramenta (opção)
As respostas de trabalho do Claude têm centenas de `tool_use`/`tool_result` (até 696 numa captura). Hoje ficam de fora (DEC-011); uma opção poderia listá-las resumidas (nome da ferramenta + uma linha) para quem quiser o rastro completo.

---

### 2026-12-11 — Conversa em andamento no lote
Uma conversa aberta há minutos («Aguardando você») deu erro de formato no lote (`current_leaf_message_uuid` não é texto). Em vez de erro, dizer «conversa em andamento — exporte depois» (ou pular no lote). Ver STATUS, «Quebrado».

### 2026-12-12 — Pular as não mudadas, com registro local [proposto pelo assistente]
Forma barata do «pular as já exportadas» da F4: a cada exportação, guardar em `chrome.storage.local` o `uuid` → `updated_at` exportado; o lote pula a conversa cujo `updated_at` não mudou. Não precisa ler o disco (a extensão não lê pastas sem o dono escolher uma). Limite: o registro é por navegador e se perde ao trocar a pasta da extensão (armadilha 17). Ressalva: como o dono apaga as conversas depois de exportar (DEC-026), o que sobra na conta tende a ser conversa viva, que mudou — medir quantas pulariam antes de construir. O «continuar entrada» (anexar à entrada do Lunoda) só vale se o dono ainda importa no Lunoda: o padrão hoje é «simples + bruta» (DEC-015).

## 🛌 Adiadas
- **Backup automático periódico** — adiada porque automação contínua de endpoint interno é a parte mais exposta a Termos de Uso e a limite de taxa (DEC-007) — **volta quando** o dono pedir explicitamente backup sem clique.
- **Baixar os binários dos arquivos (zip)** — adiada porque exige mais endpoints, permissões e tamanho (DEC-005) — **volta quando** a referência por nome não bastar num caso real.
- **Publicar na Chrome Web Store** — adiada porque o único usuário hoje é o dono; publicar pede política de privacidade e revisão — **volta quando** a F3 estiver estável e houver interesse em público externo.

---

## ✅ Concluídas
- **Exportar uma pasta de Projeto do claude.ai inteira** (ideia de 2026-10-16) — virou «Exportar todas as conversas da conta» em 2026-12-11 (DEC-026), porque o dono apaga as conversas depois de exportar (22 na conta, 1 por Projeto na maioria). As medições da lista por Projeto (`projects/{uuid}/conversations_v2`) estão no log de 2026-12-10.
- **Ler sessões de agente (Cowork remoto)** (2026-12-03; pedido do dono depois do 404 do mapsmith 13) — feito no mesmo dia (DEC-025): busca pelo título da aba, bruta em embrulho de eventos, normalizador do chat reaproveitado. Aberto: achar a regra uuid → sessão, para não depender do título.
- **Ícone próprio da extensão** (pedido do dono, nota `261109-0952`) — feito em 2026-12-01 (DEC-022): proposta B, «conversa vira página», de quatro num canvas de design.
- **Exportar já na pasta do histórico** (proposta do chat, 2026-12-01; a forma escolhida do «nome de arquivo configurável») — feito em 2026-12-01 (DEC-022): subpasta com modelo, padrão `- Histórico - {projeto} (CDC)`.
- **Limpar e padronizar os históricos do CDC** (pedido do dono, 2026-12-01) — feito em 2026-12-01 (DEC-021, análise `meta/analises/261201-ANALISE-limpeza-dos-historicos.md`): bruta + `(simples).md` em todos os históricos; o resto movido para um descarte por área. Adiada: compressão do NTFS nas brutas.
- **Conteúdo dos arquivos que a IA escreve** (frente da F2, pedida pelo dono em 2026-11-28) — implementado em 2026-11-28 (DEC-019): índice no `(simples).md` e `<título> (arquivos).md`.
- **Reprocessar a partir do JSON do CDC** (ideia de 2026-10-17; a fonte passou a ser a resposta bruta, DEC-015) — implementado em 2026-11-27 (DEC-017): página `reprocess.html`, aceita a bruta e o `.cdc.json`.
- **Botão de depuração «salvar resposta bruta»** — implementado na wo0003 (DEC-010), visível em todo build durante a F1. Substituído em 2026-11-26 pela caixa «Resposta bruta» do «Exportar» (wo0011, DEC-015).
- **Preencher `p-ia` sozinho** — implementado na wo0004 (DEC-011): na entrada e nos blocos da IA, como o dono marcava à mão.
- **Link da conversa na descrição do Lunoda** (ideia do dono, 2026-10-16) — implementado na wo0004 (DEC-011).
- **Copiar para a área de transferência** — implementado na wo0007 (DEC-013): conversa em Markdown simples ou só a última resposta.
- **Formatos «simples» — Markdown simples e JSON do CDC** (pedido do dono, 2026-10-16) — implementados na wo0005 (DEC-012), escolhidos em caixas no popup.

---

## 🚫 Descartadas
- **Exportar PDF** — descartada porque o objetivo é texto reutilizável; quem quiser PDF imprime o MD.

---

## 📮 Feedback para o Kit
- **[2026-10-16]** As Instruções e o `CLAUDE.md` gerados vieram com o nome do projeto como placeholder (`[NOME]`, `<NOME DO PROJETO>`) e o README com o título «projeto», embora o Projeto do claude.ai já se chamasse «Coletor de Contexto (CDC)». O formulário de montagem poderia preencher o nome nos três.
- **[2026-10-16]** Seção «Feedback para o ASU» removida deste IDEAS: o projeto não usa o modo ASU, e seção sem uso só ocupa leitura.
- **[2026-10-16]** O pedido de abertura listava `SPEC.md` entre os arquivos a preencher, mas no kit ele é modelo. Solução adotada: modelo especializado em `meta/SPEC.md` e a spec real em `specs/`. O kit poderia dizer isso no próprio pedido de abertura.
- **[2026-10-17]** A skill `apply-wo` do kit manda gravar o relatório em arquivo no fim, depois do push; quando o Code PARA (divergência na Edição 0 da wo0004), ele não gravou nada e o dono teve de copiar a tela para o chat. Ajuste local: a skill e o `CLAUDE.md` dizem que a parada também gera relatório em arquivo, antes do menu. O kit poderia trazer isso de fábrica. **[2026-11-25] Absorvido no kit v1.162.1** (skill `apply-wo`, «A parada também grava o relatório em arquivo»); a linha local saiu do `CLAUDE.md` (DEC-014).
- **[2026-11-25]** **Pacote de update com o perfil vazio, de novo — e a regra do manifesto transforma isso em pedido de regerar.** O pacote v1.162.1 veio com todos os campos de perfil vazios e o SO «não informado»; em 2026-10-16 o nome já viera como placeholder. O manifesto trata campo vazio como «diferente», manda perguntar antes de fundir e nomeia «regerar o pacote» como remédio; o assistente seguiu isso e custou um turno ao dono, que não vai regerar pacote por qualquer coisa. Propostas ao kit: (1) a regra separar **vazio** (ausência: transplanta-se o valor vivo, marcado, sem pergunta) de **preenchido com valor diferente** (aí sim pergunta); (2) o texto que depende do perfil (seção «Ambiente», linha do SO nas Instruções, aviso no commit) vir em bloco marcado e transplantável, para o merge se adaptar sem regerar; (3) o gerador de pacote ler o perfil do projeto que vai atualizar, ou avisar na tela que o perfil está vazio antes de baixar. Adaptação local: DEC-014 e «Técnicas específicas deste projeto» no CEREBRO.
- **[2026-11-25]** **Sistema operacional com um terminal só não descreve este dono.** Ele cola os comandos no CMD, mas abre o Claude Code pelo PowerShell (no CMD o Code não funciona direito). O formulário poderia separar «terminal onde o dono cola comandos» de «terminal onde ele abre o Claude Code». Adaptação local: seção «Ambiente» do CEREBRO e linha do `CLAUDE.md`.
- **[2026-11-27]** **Merge pelo `_DELTA.md` (v1.162.1 → v1.169.0): funcionou.** Dos 12 trechos do CEREBRO, 11 entraram por troca exata e 1 não bateu (o aviso de sistema operacional em «Commit pronto ao final», que este projeto já tinha transplantado igual) — ajustado sem pergunta; 0 perguntas ao dono. Skills e molde de WO estavam iguais ao pacote anterior e foram trocados inteiros; nenhum arquivo «igual» precisou de comparação. A seção «Ambiente» do pacote, agora gerada com o perfil, substituiu a transplantada (mais um item do projeto). Resultado conferido: CEREBRO = pacote + transplantes, só a linha «vazio» de «Técnicas» saiu.
- **[2026-11-27]** **Bloco de git num bloco só:** o dono pediu, na mesma conversa em que o pacote chegou, que todos os comandos venham num bloco para copiar uma vez — o kit v1.169.0 já trazia a regra. Sinal de que ela estava certa; e o dono abre o Code pelo PowerShell mas cola os comandos no CMD, o que o perfil «CMD e PowerShell» do kit cobre.
- **[2026-11-27]** **O shell na 1ª linha do bloco, como comentário, atrapalha — e o bloco do dono é melhor em PowerShell.** O kit v1.169.0 manda abrir o bloco com `REM CMD`/`# PowerShell`; o dono recusou (nota `261127-1652`): texto que não faz nada dentro de algo para copiar e colar. Ele prefere PowerShell para os comandos dele (mais fácil de abrir no Windows 11). Duas armadilhas do PowerShell 5.1, que é o que vem no Windows 11: não tem `&&`, e o `npm` cai na política de execução (`npm.ps1`) — o bloco usa `npm.cmd` e `if ($LASTEXITCODE -eq 0) { … }`. Proposta ao kit: o shell se diz no texto, antes do bloco; o bloco de git sai em PowerShell compatível com o 5.1 para todos os projetos Windows; CMD só quando exigido, e avisado. Desvio local: DEC-018. Levado ao KCM no aviso de lido da carta 01.
- **[2026-11-27]** **O melhor bloco é o que roda nos dois shells.** Emenda ao item acima, no mesmo dia: o dono mostrou o bloco que quer (de outro projeto): `cd "<pasta>"`, `git add -A`, `git commit -m "…"`, `git push`, um por linha — roda igual no CMD e no PowerShell, então nem precisa dizer o shell. Proposta ao kit, no lugar da anterior: o bloco do dono usa só comandos comuns aos dois shells; a validação fica com o chat (cópia do HEAD), não com encadeamentos no bloco; `npm.cmd` quando o dono tiver de rodar `npm`. Levado ao KCM num adendo ao aviso de lido.
- **[2026-12-03]** **Merge pelo `_DELTA.md` (v1.170.0 → v1.172.0): 15 trechos, 15 entraram, 0 perguntas.** O pedido do aviso 02 (comparar com o painel que já chega no contexto) voltou no GUIA. O parser de hunks com contexto (linha de contexto = antes e depois) aplicou também os trechos só de inserção, como o da skill `/wrap`. Adaptação local: DEC-024.
- **[2026-12-01]** **Merge pelo `_DELTA.md` (v1.169.0 → v1.170.0): 12 linhas, 12 entraram, 0 perguntas.** Três linhas vivas não batiam com o «antes» porque o projeto já as tinha especializado (DEC-018); o próprio pacote trazia a resposta (o kit absorveu a DEC-018 e a emenda), e a carta já dizia «vale o pacote, diga qual linha saiu» — não houve dúvida. O painel das Instruções foi conferido contra o arquivo do repositório pelo texto que a sessão recebe, sem pedir ao dono para colar. Duas regras deste projeto voltaram do kit: o `timeout` 124 (que estava em «Técnicas») e o bloco que roda nos dois shells (DEC-018); a técnica do `timeout` ficou como caso medido. Adaptação local: DEC-020.

---

> **Fim do IDEAS.** Acréscimo entra sob o título da seção certa, nunca aqui embaixo: o fim do arquivo é a seção de feedback, e o que cai nela se perde do lugar dele.
