// Popup da extensao (F1 + F2). Reconhece a conversa do Claude e oferece:
// - «Exportar»: baixa os formatos marcados — Markdown simples, resposta bruta, Lunoda, JSON do CDC
//   (DEC-011, DEC-012, DEC-015); a bruta sai primeiro, como veio da API;
// - «Copiar conversa» / «Copiar última resposta»: poe o texto na area de transferencia (DEC-013);
// - «Exportar todas as conversas da conta»: o lote, em qualquer pagina do claude.ai; roda no service
//   worker (`background.ts`) e o popup mostra o progresso (DEC-026);
// - a engrenagem abre a pagina `reprocess.html`, «Configuracoes e reprocessar» (DEC-017, DEC-023).
// Formatos, opcoes e o modelo da subpasta (DEC-022) se escolhem nessa pagina e ficam em
// chrome.storage.local; o popup so os le e mostra o resumo (DEC-023).
import { browser } from 'wxt/browser';
import { fetchClaudeConversationRaw } from '../../adapters/claude/fetch-raw';
import { ClaudeFormatError } from '../../adapters/claude/normalize';
import { parseClaudeConversationUrl } from '../../adapters/claude/url';
import { createIdGenerator } from '../../core/ids';
import {
  BATCH_KEY,
  canResumeBatch,
  describeBatch,
  isBatchAlive,
  type BatchProgress,
} from '../../popup/batch';
import { buildCopyText, type CopyKind } from '../../popup/copy';
import { buildExportDownloads } from '../../popup/export';
import { exportFolder, inFolder } from '../../popup/folder';
import { rawDownloadFile, summarizeRaw } from '../../popup/raw-dump';
import {
  describeSettings,
  needsNormalization,
  parseSettings,
  SETTINGS_KEY,
  type ExportSettings,
} from '../../popup/settings';

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;
const statusEl = $<HTMLParagraphElement>('status');
const controls = $<HTMLDivElement>('controls');
const exportButton = $<HTMLButtonElement>('export');
const copyConversationButton = $<HTMLButtonElement>('copy-conversation');
const copyLastButton = $<HTMLButtonElement>('copy-last');
const actionButtons = [exportButton, copyConversationButton, copyLastButton];
const summaryEl = $<HTMLParagraphElement>('summary');
const batchArea = $<HTMLDivElement>('batch');
const exportAllButton = $<HTMLButtonElement>('export-all');
const batchStatus = $<HTMLParagraphElement>('batch-status');

/** Preferencias lidas ao abrir o popup (a pagina de configuracoes as muda; o popup fecha ao abri-la). */
let settings: ExportSettings = parseSettings(undefined);

function say(text: string, kind: 'info' | 'ok' | 'error' = 'info'): void {
  statusEl.textContent = text;
  statusEl.dataset.kind = kind;
}

/** Baixa um texto como arquivo (caminho relativo a Downloads). */
async function download(text: string, filename: string, type: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([text], { type }));
  await browser.downloads.download({ url, filename, saveAs: false });
  // O download ja comecou; liberar a URL logo depois evita segurar o texto na memoria.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Busca a resposta bruta na aba. Devolve o texto, ou null depois de dizer o erro no popup. */
async function fetchRaw(tabId: number, conversationId: string): Promise<string | null> {
  const [injection] = await browser.scripting.executeScript({
    target: { tabId },
    func: fetchClaudeConversationRaw,
    args: [conversationId],
  });
  const result = injection?.result;
  if (!result || !result.ok) {
    const error = result ? result.error : 'O script na página não devolveu resultado.';
    // 404 da conversa E nenhuma sessao de agente com o titulo da aba (DEC-025): aba desatualizada,
    // conversa apagada, ou sessao com outro titulo.
    const hint = /conversa respondeu 404/.test(error)
      ? ' O CDC não achou esta conversa nem uma sessão de agente com o título desta aba. Recarregue a página e tente de novo.'
      : '';
    say(error + hint, 'error');
    return null;
  }
  return result.text;
}

// O «Reprocessar» funciona em qualquer aba: nao depende de conversa aberta. O endereco sai da origem
// do proprio popup (chrome-extension://<id>/), sem depender dos tipos gerados pelo WXT.
$<HTMLButtonElement>('settings').addEventListener('click', () => {
  void browser.tabs.create({ url: new URL('/reprocess.html', location.origin).href });
  window.close();
});

async function main(): Promise<void> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const conversationId = parseClaudeConversationUrl(tab?.url);
  // O lote vale em qualquer pagina do claude.ai (DEC-026).
  if (tab?.id && tab.url?.startsWith('https://claude.ai/')) await showBatch(tab.id);
  if (!tab?.id || !conversationId) {
    say(
      batchArea.hidden
        ? 'Abra uma conversa do Claude (claude.ai/chat/…) e clique no ícone de novo.'
        : 'Abra uma conversa para exportá-la, ou exporte todas abaixo.',
    );
    return;
  }
  const tabId = tab.id;

  // Preferencias: so leitura aqui; mudam na pagina de configuracoes (DEC-023).
  const stored = await browser.storage.local.get(SETTINGS_KEY);
  settings = parseSettings(stored[SETTINGS_KEY]);
  summaryEl.textContent = describeSettings(settings);

  say(`Conversa ${conversationId.slice(0, 8)}… encontrada.`);
  controls.hidden = false;

  /** Onde a resposta bruta foi salva nesta acao (vazio = nao salva). Muda a dica quando o formato do site mudou. */
  let rawSaved = '';

  /** Roda uma acao com os botoes travados e erro inesperado no popup. */
  const run = (action: () => Promise<void>) => async () => {
    for (const b of actionButtons) b.disabled = true;
    rawSaved = '';
    say('Buscando a conversa…');
    try {
      await action();
    } catch (err) {
      const hint = !(err instanceof ClaudeFormatError)
        ? ''
        : rawSaved
          ? ` A resposta bruta foi salva em Downloads/${rawSaved}: leve-a ao chat.`
          : ' Exporte só a «Resposta bruta» e leve-a ao chat.';
      say(`${err instanceof Error ? err.message : String(err)}.${hint}`, 'error');
    } finally {
      for (const b of actionButtons) b.disabled = false;
    }
  };

  exportButton.addEventListener(
    'click',
    run(async () => {
      if (!Object.values(settings.formats).some(Boolean)) {
        return say('Nenhum formato marcado: escolha na engrenagem (Configurações).', 'error');
      }
      const text = await fetchRaw(tabId, conversationId);
      if (text === null) return;
      const summary = summarizeRaw(text);
      if (!summary.ok) return say(summary.error, 'error');
      const now = new Date();
      const folder = exportFolder(settings.folderTemplate, summary.title ?? '');
      const where = `Downloads${folder ? `/${folder}` : ''}`;
      // A bruta sai PRIMEIRO: se o formato do site mudou e o normalizador falhar abaixo, ela ja
      // esta salva — e e justamente o que o chat precisa para consertar (DEC-015).
      if (settings.formats.raw) {
        const f = rawDownloadFile(text, conversationId, now, summary.title);
        await download(f.content, inFolder(folder, f.filename), f.mime);
        rawSaved = inFolder(folder, 'cdc-raw');
      }
      if (!needsNormalization(settings.formats)) {
        return say(`Exportado: resposta bruta (${summary.kb} KB) em Downloads/${rawSaved}.`, 'ok');
      }
      const out = buildExportDownloads(JSON.parse(text), settings, {
        newId: createIdGenerator(),
        now: now.toISOString(),
      });
      for (const f of out.files) await download(f.content, inFolder(folder, f.filename), f.mime);
      const count = out.files.length + (rawSaved ? 1 : 0);
      say(
        `Exportado: ${count} arquivo(s) de «${out.baseName}» (${out.turns} turnos) em ${where}.`,
        'ok',
      );
    }),
  );

  /** Copia o texto pedido. Le o texto antes de escrever: a area de transferencia so muda se der certo. */
  const copy = (kind: CopyKind) =>
    run(async () => {
      const text = await fetchRaw(tabId, conversationId);
      if (text === null) return;
      const summary = summarizeRaw(text);
      if (!summary.ok) return say(summary.error, 'error');
      const out = buildCopyText(JSON.parse(text), kind, settings, {
        now: new Date().toISOString(),
      });
      if (out.text === null) return say('A conversa ainda não tem resposta da IA.', 'error');
      await navigator.clipboard.writeText(out.text);
      const what = kind === 'conversation' ? `conversa (${out.turns} turnos)` : 'última resposta';
      say(`Copiado: ${what}, ${out.text.length} caracteres.`, 'ok');
    });
  copyConversationButton.addEventListener('click', copy('conversation'));
  copyLastButton.addEventListener('click', copy('lastReply'));
}

/** Mostra o lote: o botao e o progresso, que o service worker grava em `storage.session`. */
async function showBatch(tabId: number): Promise<void> {
  batchArea.hidden = false;
  const defaultLabel = exportAllButton.textContent ?? '';
  let last: BatchProgress | undefined;
  // Lote marcado «rodando» sem sinal de vida (o service worker morreu) nao trava o botao: vira
  // «Continuar», que segue de onde parou.
  const render = (p: BatchProgress | undefined) => {
    last = p;
    const now = Date.now();
    batchStatus.textContent = p ? describeBatch(p, now) : '';
    exportAllButton.disabled = isBatchAlive(p, now);
    exportAllButton.textContent = canResumeBatch(p, now)
      ? `Continuar o lote (faltam ${p!.items!.length - p!.done})`
      : defaultLabel;
  };
  const stored = await browser.storage.session.get(BATCH_KEY);
  render(stored[BATCH_KEY] as BatchProgress | undefined);
  browser.storage.session.onChanged.addListener((changes) => {
    if (changes[BATCH_KEY]) render(changes[BATCH_KEY].newValue as BatchProgress | undefined);
  });
  setInterval(() => render(last), 10_000);
  exportAllButton.addEventListener('click', () => {
    exportAllButton.disabled = true;
    batchStatus.textContent = 'Começando… (não feche nem mude esta aba de página até o fim)';
    void browser.runtime.sendMessage({ type: 'cdc.batch.start', tabId });
  });
}

void main();
