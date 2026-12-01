# SPEC — F2: arquivos escritos pela IA

> Leva da F2 «conteúdo dos artefatos gerados», aprovada pelo dono em 2026-11-28 (opção 2 de `meta/analises/261128-ANALISE-arquivos-escritos-pela-ia.md`). Gravado e validado pelo chat em 2026-11-28, sem WO (método C, DEC-016); decisão DEC-019.

## Problema
A IA escreve arquivos por ferramenta (`create_file`, `Write`, `str_replace`, `Edit`) e o `(simples).md` não mostra nada disso: o turno parece não ter feito nada, ou nem aparece quando a IA só escreveu. A resposta bruta guarda tudo (DEC-015), mas não serve para ler.

## O que foi medido (2026-11-28, pelo chat, nas 140 brutas dos 49 históricos, só leitura)
- 122 conversas criam arquivos: 2.016 arquivos, 16,8 milhões de caracteres na versão final contra 8,0 milhões de texto da IA (2,1×; p90 9,6×). Dentro do `(simples).md` ele deixaria de ser leitura — daí o arquivo à parte.
- Entrega (`/mnt/user-data/outputs/`) 47% dos arquivos; rascunho (`/home/claude/`, `/tmp/`) 51%.
- Edições: 36,8% aplicam sobre o arquivo criado na conversa, 9,0% falham, 54,2% são em arquivos que a conversa não criou.
- Comandos de shell são 48,6% das entradas de ferramenta; o que escrevem não é reconstruível com segurança.
- **Depois do código:** 123 das 140 brutas geram o `(arquivos).md` (uma a mais que a medição: conversa que só edita arquivo de fora), 2.300 arquivos, 13,6 milhões de caracteres sem os rascunhos; o maior tem 628 KB (Mapoteca 10, 37 arquivos com o conteúdo final).

## Critérios de aceite (verificáveis)
- [x] O normalizador guarda em cada resposta da IA as escritas (`writes`: caminho, criado/editado, texto ou trecho antes/depois, `replace_all`) e os caminhos apresentados (`presented`, de `present_files`), na ordem; mensagem só com escrita não é vazia.
- [x] `(simples).md`, com a lista de arquivos ligada: uma linha por resposta com escrita — «**Arquivos escritos:** `x` (criado) · `y` (editado)» — nome curto (sem `/mnt/user-data/outputs/`, `/home/claude/`, `/tmp/`, `/mnt/project/`), criado vence editado. Desligada, a linha some.
- [x] Resposta sem nada a mostrar com as opções escolhidas não abre título vazio.
- [x] Formato novo «Arquivos escritos pela IA» → `<título> (arquivos).md`, desmarcado por padrão, no popup e na página «Reprocessar». Conversa sem escrita não gera o arquivo.
- [x] Cabeçalho: título, link, data de exportação, contagens (com o conteúdo final · rascunhos só pelo nome · só com os trechos editados) e o aviso fixo do que não cobre (shell, mudança fora da conversa).
- [x] Uma seção por arquivo, na ordem em que apareceu: caminho, turnos em que foi criado e editado, entrega/rascunho/apresentado, linhas e tamanho; o conteúdo final numa cerca maior que a maior sequência de crases do conteúdo.
- [x] Edição aplicada quando o trecho antigo aparece uma vez (ou com `replace_all`); a que falha deixa a marca «⚠ Reconstrução parcial» no arquivo.
- [x] Arquivo que a conversa não criou: só os trechos antes/depois, por turno.
- [x] Rascunho (pasta de trabalho, não apresentado): só o nome; com a caixa «Rascunhos inteiros», o conteúdo.
- [x] `npm run check` verde; fidelidade nos 140 pares (o índice e o turno só de escrita são as únicas diferenças, tiradas na normalização); capturas reais sem conversa vazia; oráculo do Lunoda igual.
- [x] No navegador (dono): exportar uma conversa com arquivos com a caixa nova ligada, e reprocessar uma bruta guardada com ela — ok em 2026-12-01 [relatado pelo dono].

## Plataformas e formatos afetados
- `src/core/model.ts` (`FileWrite`; `writes` e `presented` opcionais em `Message`), `src/adapters/claude/normalize.ts`.
- `src/exporters/written-files.ts` (novo), `src/exporters/simple-md.ts` (índice).
- `src/popup/settings.ts` (`formats.writtenFiles`, `includeDrafts`), `src/popup/export.ts`; popup e página do reprocessar (as duas caixas).
- O `.cdc.json` carrega os campos novos (é o modelo inteiro): cresce com o conteúdo escrito, e o reprocessar dele também gera o `(arquivos).md`.

## Decisões de design
- Registro: DEC-019. Por que arquivo à parte, por que a versão final e não cada versão, por que shell fica de fora: ver a análise.

## Fora de escopo
- Escrita por shell (heredoc, script).
- Extrair os arquivos para uma pasta de verdade (opção 3 da análise; fica como ideia).
- Ramos editados (o normalizador segue só o ramo atual).

## Passos
1. Modelo e normalizador, com teste sintético.
2. Exportador `written-files.ts` e o índice no simples, com teste sintético.
3. Preferências, «Exportar», popup e página do reprocessar.
4. Validação com os dados reais (fidelidade, capturas, oráculo) e prova de vida.
5. Conferência do dono no navegador.
