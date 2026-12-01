/**
 * Subpasta da exportacao dentro de Downloads, a partir de um modelo (DEC-022).
 * Parte pura: o popup so junta o resultado ao nome de cada arquivo.
 */

import { safeFileName } from '../core/filename';

/** Modelo do primeiro uso: o nome da pasta de historico que o dono usa nos projetos (DEC-015). */
export const DEFAULT_FOLDER_TEMPLATE = '- Histórico - {projeto} (CDC)';

/**
 * Nome do projeto a partir do titulo: o titulo sem o numero do fim, porque o dono numera as
 * conversas («Mapoteca 23» -> «Mapoteca»). Sem numero no fim, o titulo inteiro; titulo vazio,
 * «conversa».
 */
export function projectName(title: string): string {
  const full = title.trim();
  const base = full.replace(/\s*\d+$/, '').trim();
  return base || full || 'conversa';
}

/**
 * Monta a subpasta a partir do modelo. Campos: `{projeto}` (titulo sem o numero do fim) e
 * `{titulo}` ou `{título}` (titulo inteiro). `/` separa niveis; cada nivel passa pelo mesmo
 * saneamento do nome de arquivo, e nivel que fica vazio (ou so pontos) sai.
 * Modelo vazio -> `''`: os arquivos caem direto em Downloads, como antes.
 * @param template modelo escrito no popup.
 * @param title titulo da conversa.
 */
export function exportFolder(template: string, title: string): string {
  const filled = template
    .replace(/\{projeto\}/g, projectName(title))
    .replace(/\{t[ií]tulo\}/g, title.trim() || 'conversa');
  return filled
    .split(/[/\\]/)
    .map((part) => safeFileName(part, ''))
    .filter((part) => part !== '' && !/^\.+$/.test(part))
    .join('/');
}

/** Junta a subpasta ao caminho do arquivo (relativo a Downloads). */
export function inFolder(folder: string, filename: string): string {
  return folder ? `${folder}/${filename}` : filename;
}
