/**
 * «Arquivos escritos pela IA» (DEC-019): reconstroi, a partir das escritas por ferramenta do modelo
 * canonico, a versao final de cada arquivo que a IA criou na conversa, e gera `<titulo> (arquivos).md`.
 * Tambem da o indice de uma linha por turno que o Markdown simples mostra.
 *
 * A reconstrucao e APROXIMADA e diz isso: escrita por comando de shell nao chega ao modelo, e edicao
 * cujo trecho antigo nao aparece uma unica vez no arquivo reconstruido nao e aplicada — fica marcada.
 */

import { formatLunodaLocal } from '../core/dates';
import type { Conversation, Message } from '../core/model';
import { formatFileSize } from './lunoda-build';

/** Pasta de entrega do claude.ai: o que a IA grava ali e para o usuario baixar. */
const DELIVERY_PREFIX = '/mnt/user-data/outputs/';
/** Pastas de trabalho da IA: o que fica so ali e rascunho. */
const SCRATCH_PREFIXES = ['/home/claude/', '/tmp/'];
/** Prefixos tirados do nome curto mostrado no indice. */
const SHORT_PREFIXES = [DELIVERY_PREFIX, '/home/claude/', '/mnt/project/'];

/** Uma edicao guardada como trecho (arquivo que a conversa nao criou). */
export interface EditPiece {
  turn: number;
  oldText: string;
  newText: string;
}

/** Um arquivo escrito pela IA na conversa, ja reconstruido. */
export interface WrittenFile {
  path: string;
  /** Turno em que foi criado; ausente quando a conversa so o editou. */
  createdIn?: number;
  /** Turnos com edicao (sem repetir). */
  editedIn: number[];
  /** Versao final, quando a conversa criou o arquivo. */
  content?: string;
  /** Edicoes que nao puderam ser aplicadas sobre a versao reconstruida. */
  failedEdits: number;
  /** Trechos editados, quando a conversa nao criou o arquivo. */
  pieces: EditPiece[];
  /** Gravado na pasta de entrega do claude.ai. */
  delivered: boolean;
  /** Apresentado ao usuario (`present_files`). */
  presented: boolean;
}

/** Rascunho = so nas pastas de trabalho da IA, nunca entregue nem apresentado. */
export function isDraft(f: WrittenFile): boolean {
  return !f.delivered && !f.presented && SCRATCH_PREFIXES.some((p) => f.path.startsWith(p));
}

/** Nome curto para o indice: sem o prefixo das pastas conhecidas da IA. */
export function shortPath(path: string): string {
  const prefix = SHORT_PREFIXES.find((p) => path.startsWith(p));
  return prefix ? path.slice(prefix.length) : path;
}

const count = (text: string, piece: string): number =>
  piece === '' ? 0 : text.split(piece).length - 1;

/**
 * Reconstroi os arquivos escritos, na ordem em que aparecem. Criar de novo um arquivo substitui a
 * versao anterior; editar aplica a troca quando o trecho antigo aparece uma vez (ou sempre, com
 * `replaceAll`); senao a edicao conta como nao aplicada.
 */
export function collectWrittenFiles(c: Conversation): WrittenFile[] {
  const byPath = new Map<string, WrittenFile>();
  const presented = new Set<string>();
  for (const t of c.turns) for (const p of t.assistant?.presented ?? []) presented.add(p);
  const get = (path: string): WrittenFile => {
    let f = byPath.get(path);
    if (!f) {
      f = {
        path,
        editedIn: [],
        failedEdits: 0,
        pieces: [],
        delivered: path.startsWith(DELIVERY_PREFIX),
        presented: presented.has(path),
      };
      byPath.set(path, f);
    }
    return f;
  };
  for (const t of c.turns) {
    for (const w of t.assistant?.writes ?? []) {
      const f = get(w.path);
      if (w.kind === 'create') {
        f.content = w.text ?? '';
        f.createdIn ??= t.index;
        continue;
      }
      if (!f.editedIn.includes(t.index)) f.editedIn.push(t.index);
      const oldText = w.oldText ?? '';
      const newText = w.newText ?? '';
      if (f.content === undefined) {
        f.pieces.push({ turn: t.index, oldText, newText });
      } else if (oldText !== '' && (w.replaceAll || count(f.content, oldText) === 1)) {
        f.content = f.content.split(oldText).join(newText);
      } else {
        f.failedEdits++;
      }
    }
  }
  return [...byPath.values()];
}

/**
 * Indice de uma mensagem da IA para o Markdown simples:
 * «**Arquivos escritos:** `STATUS.md` (criado) · `CEREBRO.md` (editado)». '' quando nao escreveu nada.
 */
export function writesIndexLine(m: Message): string {
  const seen = new Map<string, 'criado' | 'editado'>();
  for (const w of m.writes ?? []) {
    if (w.kind === 'create') seen.set(w.path, 'criado');
    else if (!seen.has(w.path)) seen.set(w.path, 'editado');
  }
  if (seen.size === 0) return '';
  const items = [...seen].map(([path, what]) => `\`${shortPath(path)}\` (${what})`);
  return `**Arquivos escritos:** ${items.join(' · ')}`;
}

/** Cerca de codigo maior que qualquer sequencia de crases do texto (no minimo tres). */
function fence(text: string): string {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((r) => r.length));
  return '`'.repeat(Math.max(3, longest + 1));
}

function codeBlock(text: string, lang = ''): string[] {
  const f = fence(text);
  return [`${f}${lang}`, text.endsWith('\n') ? text.slice(0, -1) : text, f];
}

const langOf = (path: string): string => {
  const m = /\.([A-Za-z0-9]+)$/.exec(path);
  return m ? m[1]!.toLowerCase() : '';
};

const utf8 = (s: string): number => new TextEncoder().encode(s).length;

const turns = (list: number[]): string =>
  list.length === 1 ? `no turno ${list[0]}` : `nos turnos ${list.join(', ')}`;

/** Opcoes do «(arquivos).md». */
export interface WrittenFilesOptions {
  /** Inclui o conteudo dos rascunhos (senao, so o nome e o tamanho). */
  includeDrafts: boolean;
}

/** Dados da exportacao que nao estao na conversa. */
export interface WrittenFilesContext {
  now: string;
  timeZone?: string;
}

/**
 * Gera `<titulo> (arquivos).md`; null quando a conversa nao escreveu arquivo nenhum.
 */
export function renderWrittenFiles(
  c: Conversation,
  options: WrittenFilesOptions,
  ctx: WrittenFilesContext,
): string | null {
  const files = collectWrittenFiles(c);
  if (files.length === 0) return null;
  const draftsOmitted = files.filter(
    (f) => f.content !== undefined && isDraft(f) && !options.includeDrafts,
  );
  const full = files.filter((f) => f.content !== undefined && !draftsOmitted.includes(f));
  const onlyPieces = files.filter((f) => f.content === undefined);
  const lines: string[] = [
    `# ${c.title} — arquivos escritos pela IA`,
    '',
    `- **Link:** ${c.url}`,
    `- **Exportada em:** ${formatLunodaLocal(ctx.now, ctx.timeZone)}`,
    `- **Arquivos:** ${files.length} (${full.length} com o conteúdo final · ${draftsOmitted.length} rascunhos só pelo nome · ${onlyPieces.length} só com os trechos editados)`,
    '',
    '> Reconstruído das ferramentas que escrevem arquivo (`create_file`, `Write`, `str_replace`, `Edit`) no ramo atual da conversa. **Não cobre** arquivo escrito por comando de shell (heredoc, script) nem o que mudou fora da conversa. Edição que não pôde ser aplicada fica marcada no próprio arquivo. A resposta bruta guarda tudo.',
    '',
  ];
  for (const f of files) {
    lines.push('---', '', `## \`${f.path}\``, '');
    const where = [
      f.delivered ? 'entrega' : '',
      f.presented ? 'apresentado' : '',
      isDraft(f) ? 'rascunho' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    const history = [
      f.createdIn !== undefined ? `Criado no turno ${f.createdIn}` : 'Não criado nesta conversa',
      f.editedIn.length ? `editado ${turns(f.editedIn)}` : '',
      where,
    ]
      .filter(Boolean)
      .join(' · ');
    lines.push(`- ${history}`);
    if (f.content !== undefined) {
      lines.push(`- ${f.content.split('\n').length} linhas · ${formatFileSize(utf8(f.content))}`);
      if (f.failedEdits > 0) {
        lines.push(
          `- ⚠ Reconstrução parcial: ${f.failedEdits} ${f.failedEdits === 1 ? 'edição não aplicada' : 'edições não aplicadas'} (o trecho antigo não aparecia uma única vez).`,
        );
      }
      lines.push('');
      if (draftsOmitted.includes(f)) {
        lines.push(
          '_Rascunho: conteúdo não incluído (marque «Rascunhos inteiros» para incluir)._',
          '',
        );
      } else {
        lines.push(...codeBlock(f.content, langOf(f.path)), '');
      }
      continue;
    }
    lines.push('- Só os trechos editados: o arquivo inteiro não aparece na conversa.', '');
    for (const p of f.pieces) {
      lines.push(
        `### Turno ${p.turn}`,
        '',
        'Antes:',
        '',
        ...codeBlock(p.oldText),
        '',
        'Depois:',
        '',
        ...codeBlock(p.newText),
        '',
      );
    }
  }
  return lines.join('\n');
}
