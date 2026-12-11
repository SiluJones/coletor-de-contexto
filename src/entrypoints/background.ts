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
  canResumeBatch,
  conversationFiles,
  toDataUrl,
  type BatchProgress,
} from '../popup/batch';
import { parseSettings, SETTINGS_KEY } from '../popup/settings';

/** Um lote por vez neste service worker (se ele morrer, o lote morre junto). */
let running = false;

async function save(p: BatchProgress): Promise<void> {
  p.updatedAt = new Date().toISOString();
  await browser.storage.session.set({ [BATCH_KEY]: p });
}

/**
 * Exporta, uma por vez e com pausa entre elas, todas as conversas da conta (DEC-026). Se o lote
 * anterior parou no meio (aba fechada, Chrome desligou o service worker), segue de onde parou com a
 * lista guardada, em vez de recomecar e baixar de novo o que ja saiu.
 * @param tabId a aba do claude.ai onde o popup foi aberto (o lote roda nela).
 */
async function runBatch(tabId: number): Promise<void> {
  if (running) return;
  running = true;
  const stored = await browser.storage.session.get(BATCH_KEY);
  const prev = stored[BATCH_KEY] as BatchProgress | undefined;
  const p: BatchProgress =
    prev && canResumeBatch(prev, Date.now())
      ? { ...prev, running: true }
      : {
          running: true,
          total: 0,
          done: 0,
          ok: 0,
          files: 0,
          errors: [],
          startedAt: new Date().toISOString(),
        };
  delete p.error;
  delete p.finishedAt;
  try {
    await save(p);
    const local = await browser.storage.local.get(SETTINGS_KEY);
    const settings = parseSettings(local[SETTINGS_KEY]);
    if (!p.items) {
      const [listed] = await browser.scripting.executeScript({
        target: { tabId },
        func: listClaudeConversations,
      });
      const list = listed?.result;
      if (!list || !list.ok) {
        p.error = list ? list.error : 'o script na página não devolveu a lista';
        return;
      }
      p.items = list.items;
      p.total = list.items.length;
      await save(p);
    }
    const items = p.items;
    while (p.done < items.length) {
      const item = items[p.done]!;
      p.current = item.title || item.id;
      await save(p);
      // A aba fechou ou mudou de pagina: para o lote inteiro, guardado para continuar.
      let res;
      try {
        const [fetched] = await browser.scripting.executeScript({
          target: { tabId },
          func: fetchClaudeConversationRaw,
          args: [
            item.id,
            item.sessionId
              ? { sessionId: item.sessionId, title: item.title }
              : { title: item.title },
          ],
        });
        res = fetched?.result;
      } catch (err) {
        p.error =
          `a aba do lote fechou ou mudou de página (${err instanceof Error ? err.message : String(err)}). ` +
          'Abra o claude.ai, abra o popup e clique em «Continuar»';
        return;
      }
      // Erro de uma conversa fica nela; o lote segue para a proxima.
      try {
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
      } catch (err) {
        p.errors.push({
          title: p.current,
          error: err instanceof Error ? err.message : String(err),
        });
      }
      p.done++;
      delete p.current;
      await save(p);
      if (p.done < items.length) await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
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
