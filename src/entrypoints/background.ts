// Service worker da extensao: roda o lote «Exportar todas» (DEC-026), que leva mais tempo do que o
// popup fica aberto. O popup manda `cdc.batch.start` com a aba do claude.ai onde foi aberto (a
// permissao `activeTab` dela vale ate a aba mudar de pagina); o progresso fica em
// `chrome.storage.session`, que o popup le.
import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { fetchClaudeConversationRaw } from '../adapters/claude/fetch-raw';
import { listClaudeConversations } from '../adapters/claude/list';
import { createIdGenerator } from '../core/ids';
import {
  BATCH_DELAY_MS,
  BATCH_KEY,
  conversationFiles,
  toDataUrl,
  type BatchProgress,
} from '../popup/batch';
import { parseSettings, SETTINGS_KEY } from '../popup/settings';

/** Um lote por vez. */
let running = false;

async function save(p: BatchProgress): Promise<void> {
  await browser.storage.session.set({ [BATCH_KEY]: p });
}

/** Exporta, uma por vez e com pausa entre elas, todas as conversas da conta (DEC-026). */
async function runBatch(tabId: number): Promise<void> {
  if (running) return;
  running = true;
  const p: BatchProgress = {
    running: true,
    total: 0,
    done: 0,
    ok: 0,
    files: 0,
    errors: [],
    startedAt: new Date().toISOString(),
  };
  try {
    await save(p);
    const stored = await browser.storage.local.get(SETTINGS_KEY);
    const settings = parseSettings(stored[SETTINGS_KEY]);
    const [listed] = await browser.scripting.executeScript({
      target: { tabId },
      func: listClaudeConversations,
    });
    const list = listed?.result;
    if (!list || !list.ok) {
      p.error = list ? list.error : 'o script na página não devolveu a lista';
      return;
    }
    p.total = list.items.length;
    await save(p);
    for (const item of list.items) {
      p.current = item.title || item.id;
      await save(p);
      const [fetched] = await browser.scripting.executeScript({
        target: { tabId },
        func: fetchClaudeConversationRaw,
        args: [
          item.id,
          item.sessionId ? { sessionId: item.sessionId, title: item.title } : { title: item.title },
        ],
      });
      const res = fetched?.result;
      if (!res || !res.ok) {
        p.errors.push({ title: p.current, error: res ? res.error : 'sem resultado do script' });
      } else {
        const date = new Date();
        const out = conversationFiles(res.text, item.id, settings, {
          newId: createIdGenerator(),
          now: date.toISOString(),
          date,
        });
        for (const f of out.files) {
          await browser.downloads.download({
            url: toDataUrl(f.content, f.mime),
            filename: f.filename,
            saveAs: false,
          });
          p.files++;
        }
        if (out.ok) p.ok++;
        else p.errors.push({ title: p.current, error: out.error });
      }
      p.done++;
      await save(p);
      if (p.done < p.total) await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
    }
  } catch (err) {
    p.error = err instanceof Error ? err.message : String(err);
  } finally {
    p.running = false;
    delete p.current;
    p.finishedAt = new Date().toISOString();
    await save(p);
    running = false;
  }
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((msg: unknown) => {
    const m = msg as { type?: unknown; tabId?: unknown };
    if (m?.type === 'cdc.batch.start' && typeof m.tabId === 'number') void runBatch(m.tabId);
  });
});
