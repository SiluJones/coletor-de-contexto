/**
 * Partes puras do lote «Exportar todas» (DEC-026): os arquivos de cada conversa, o texto como
 * `data:` URL (o service worker nao tem `URL.createObjectURL`) e o texto do progresso no popup.
 */

import type { BuildContext } from '../exporters/lunoda-build';
import { buildExportDownloads, type DownloadFile } from './export';
import { exportFolder, inFolder } from './folder';
import { rawDownloadFile, summarizeRaw } from './raw-dump';
import { needsNormalization, type ExportSettings } from './settings';

/** Chave do progresso em `chrome.storage.session`. */
export const BATCH_KEY = 'cdc.batch';

/** Pausa entre uma conversa e a seguinte (DEC-007: sob demanda, com intervalo). */
export const BATCH_DELAY_MS = 1500;

/** Estado do lote, lido pelo popup. */
export interface BatchProgress {
  running: boolean;
  total: number;
  done: number;
  ok: number;
  files: number;
  current?: string;
  errors: { title: string; error: string }[];
  startedAt: string;
  finishedAt?: string;
  /** Erro que parou o lote inteiro (a lista nao veio, por exemplo). */
  error?: string;
}

/** Arquivos de uma conversa, ou o erro dela com os arquivos que ja sairam (a bruta vem primeiro). */
export type ConversationFiles =
  | { ok: true; title: string; turns: number; files: DownloadFile[] }
  | { ok: false; error: string; files: DownloadFile[] };

/**
 * Os arquivos de uma conversa do lote, como o «Exportar» do popup: a bruta (se marcada) e os
 * formatos derivados, todos na subpasta do modelo (DEC-022). Se o normalizador falhar, devolve o
 * erro e a bruta — que e o que serve para consertar (DEC-015).
 * @param text a resposta bruta (ou o embrulho da sessao, DEC-025).
 * @param id o id da conversa (ou da sessao), para o nome da bruta.
 */
export function conversationFiles(
  text: string,
  id: string,
  settings: ExportSettings,
  ctx: BuildContext & { date: Date },
): ConversationFiles {
  const summary = summarizeRaw(text);
  if (!summary.ok) return { ok: false, error: summary.error, files: [] };
  const folder = exportFolder(settings.folderTemplate, summary.title ?? '');
  const files: DownloadFile[] = [];
  if (settings.formats.raw) {
    const f = rawDownloadFile(text, id, ctx.date, summary.title);
    files.push({ ...f, filename: inFolder(folder, f.filename) });
  }
  if (!needsNormalization(settings.formats)) {
    return { ok: true, title: summary.title ?? id, turns: 0, files };
  }
  try {
    const out = buildExportDownloads(JSON.parse(text), settings, ctx);
    for (const f of out.files) files.push({ ...f, filename: inFolder(folder, f.filename) });
    return { ok: true, title: out.baseName, turns: out.turns, files };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), files };
  }
}

/** Texto -> `data:` URL em base64 (UTF-8), para o `downloads.download` do service worker. */
export function toDataUrl(text: string, mime: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${mime};base64,${btoa(bin)}`;
}

/** Uma linha para o popup: o andamento, ou o resumo quando terminou. */
export function describeBatch(p: BatchProgress): string {
  if (p.error) return `Lote parado: ${p.error}`;
  if (p.running) {
    return p.total
      ? `Exportando ${p.done + 1} de ${p.total}${p.current ? `: «${p.current}»` : ''}…`
      : 'Listando as conversas…';
  }
  const errs = p.errors.length;
  return (
    `Lote concluído: ${p.ok} de ${p.total} conversa(s), ${p.files} arquivo(s).` +
    (errs ? ` ${errs} com erro: ${p.errors.map((e) => `«${e.title}»`).join(', ')}.` : '')
  );
}
