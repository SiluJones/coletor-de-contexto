/**
 * Preferencias de exportacao do popup, lembradas entre usos em `chrome.storage.local` (DEC-012).
 * Parte pura: leitura tolerante e valores padrao. O acesso ao storage fica no popup.
 */

import { DEFAULT_EXPORT_OPTIONS, type ExportOptions } from '../core/model';
import { DEFAULT_FOLDER_TEMPLATE } from './folder';

/** Formatos que o botao «Exportar» baixa. */
export interface ExportFormats {
  /** `.json` + `.md` do Lunoda. */
  lunoda: boolean;
  /** Markdown simples, para ler. */
  simpleMd: boolean;
  /** JSON do CDC: a conversa normalizada inteira. */
  cdcJson: boolean;
  /** Resposta bruta da API, como veio: o unico formato sem perda (DEC-015). */
  raw: boolean;
  /** `<titulo> (arquivos).md`: a versao final dos arquivos que a IA escreveu (DEC-019). */
  writtenFiles: boolean;
}

/** Tudo o que o popup lembra. */
export interface ExportSettings extends ExportOptions {
  formats: ExportFormats;
  /** No «(arquivos).md», incluir o conteudo dos rascunhos (senao, so o nome) — DEC-019. */
  includeDrafts: boolean;
  /** Modelo da subpasta em Downloads (`{projeto}`, `{titulo}`); vazio = direto em Downloads — DEC-022. */
  folderTemplate: string;
}

/** Chave no `chrome.storage.local`. */
export const SETTINGS_KEY = 'cdc.exportSettings';

/** Primeiro uso: Markdown simples + resposta bruta (DEC-015), sem pensamento, com arquivos (DEC-008). */
export const DEFAULT_SETTINGS: Readonly<ExportSettings> = Object.freeze({
  ...DEFAULT_EXPORT_OPTIONS,
  formats: Object.freeze({
    lunoda: false,
    simpleMd: true,
    cdcJson: false,
    raw: true,
    writtenFiles: false,
  }),
  includeDrafts: false,
  folderTemplate: DEFAULT_FOLDER_TEMPLATE,
});

const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);

/**
 * Le preferencias salvas, completando com o padrao o que faltar ou vier com tipo errado.
 * Nunca lanca: preferencia quebrada nao pode travar a exportacao.
 */
export function parseSettings(raw: unknown): ExportSettings {
  const o = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const f =
    typeof o.formats === 'object' && o.formats !== null
      ? (o.formats as Record<string, unknown>)
      : {};
  const d = DEFAULT_SETTINGS;
  return {
    includeThinking: bool(o.includeThinking, d.includeThinking),
    includeFiles: bool(o.includeFiles, d.includeFiles),
    formats: {
      lunoda: bool(f.lunoda, d.formats.lunoda),
      simpleMd: bool(f.simpleMd, d.formats.simpleMd),
      cdcJson: bool(f.cdcJson, d.formats.cdcJson),
      raw: bool(f.raw, d.formats.raw),
      writtenFiles: bool(f.writtenFiles, d.formats.writtenFiles),
    },
    includeDrafts: bool(o.includeDrafts, d.includeDrafts),
    // Vazio e escolha valida (sem subpasta); so outro tipo volta ao padrao.
    folderTemplate: typeof o.folderTemplate === 'string' ? o.folderTemplate : d.folderTemplate,
  };
}

/**
 * Algum formato marcado precisa da conversa normalizada? A resposta bruta sozinha nao precisa:
 * ela sai como veio, mesmo quando o formato do site mudou e o normalizador falharia.
 */
export function needsNormalization(formats: ExportFormats): boolean {
  return formats.lunoda || formats.simpleMd || formats.cdcJson || formats.writtenFiles;
}

/**
 * Resumo de uma linha do que o «Exportar» vai fazer, para o popup (as escolhas moram na pagina de
 * configuracoes — DEC-023). Ex.: `simples + bruta → - Histórico - {projeto} (CDC)`.
 */
export function describeSettings(s: ExportSettings): string {
  const names: [boolean, string][] = [
    [s.formats.simpleMd, 'simples'],
    [s.formats.raw, 'bruta'],
    [s.formats.lunoda, 'Lunoda'],
    [s.formats.cdcJson, 'JSON do CDC'],
    [s.formats.writtenFiles, 'arquivos'],
  ];
  const on = names.filter(([marked]) => marked).map(([, name]) => name);
  const formats = on.length ? on.join(' + ') : 'nenhum formato';
  const thinking = s.includeThinking ? ' · com pensamento' : '';
  const folder = s.folderTemplate.trim() || 'direto em Downloads';
  return `${formats}${thinking} → ${folder}`;
}
