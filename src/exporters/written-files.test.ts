import { describe, expect, it } from 'vitest';
import type { Conversation, FileWrite, Message } from '../core/model';
import { renderSimpleMarkdown } from './simple-md';
import {
  collectWrittenFiles,
  renderWrittenFiles,
  shortPath,
  writesIndexLine,
} from './written-files';

const ai = (writes: FileWrite[], presented: string[] = []): Message => ({
  text: 'Feito.',
  thinking: [],
  attachments: [],
  generated: [],
  writes,
  ...(presented.length ? { presented } : {}),
});
const user = (text: string): Message => ({ text, thinking: [], attachments: [], generated: [] });

const OUT = '/mnt/user-data/outputs/';
/** Conversa sintetica: entrega criada e editada, edicao que falha, arquivo de fora e rascunho. */
const conv: Conversation = {
  platform: 'claude',
  sourceId: 'x',
  title: 'Sintética — arquivos',
  url: 'https://claude.ai/chat/x',
  createdAt: '2026-11-28T10:00:00Z',
  updatedAt: '2026-11-28T10:10:00Z',
  turns: [
    {
      index: 1,
      user: user('Crie o STATUS.'),
      assistant: ai([
        { path: `${OUT}STATUS.md`, kind: 'create', text: '# STATUS\n\n- a\n- b\n' },
        { path: '/home/claude/rascunho.py', kind: 'create', text: 'print(1)\n' },
      ]),
    },
    {
      index: 2,
      user: user('Troque a por c e mexa no CEREBRO.'),
      assistant: ai(
        [
          { path: `${OUT}STATUS.md`, kind: 'edit', oldText: '- a', newText: '- c' },
          { path: `${OUT}STATUS.md`, kind: 'edit', oldText: 'nao existe', newText: 'x' },
          { path: '/mnt/project/CEREBRO.md', kind: 'edit', oldText: 'velho', newText: 'novo' },
          { path: '/home/claude/apresentado.md', kind: 'create', text: 'com ``` dentro\n' },
        ],
        ['/home/claude/apresentado.md'],
      ),
    },
  ],
};

describe('collectWrittenFiles', () => {
  const files = collectWrittenFiles(conv);
  const by = (p: string) => files.find((f) => f.path === p)!;

  it('reconstroi a versao final na ordem em que os arquivos aparecem', () => {
    expect(files.map((f) => f.path)).toEqual([
      `${OUT}STATUS.md`,
      '/home/claude/rascunho.py',
      '/mnt/project/CEREBRO.md',
      '/home/claude/apresentado.md',
    ]);
    expect(by(`${OUT}STATUS.md`)).toMatchObject({
      content: '# STATUS\n\n- c\n- b\n',
      createdIn: 1,
      editedIn: [2],
      failedEdits: 1,
      delivered: true,
    });
  });

  it('arquivo que a conversa nao criou guarda so os trechos', () => {
    const f = by('/mnt/project/CEREBRO.md');
    expect(f.content).toBeUndefined();
    expect(f.pieces).toEqual([{ turn: 2, oldText: 'velho', newText: 'novo' }]);
  });

  it('o apresentado ao usuario nao e rascunho, mesmo na pasta de trabalho', () => {
    expect(by('/home/claude/apresentado.md').presented).toBe(true);
  });
});

describe('renderWrittenFiles', () => {
  const ctx = { now: '2026-11-28T10:20:00Z', timeZone: 'America/Sao_Paulo' };
  const md = renderWrittenFiles(conv, { includeDrafts: false }, ctx)!;

  it('cabecalho com as contagens e o aviso do que nao cobre', () => {
    expect(md).toContain('# Sintética — arquivos — arquivos escritos pela IA');
    expect(md).toContain(
      '- **Arquivos:** 4 (2 com o conteúdo final · 1 rascunhos só pelo nome · 1 só com os trechos editados)',
    );
    expect(md).toContain('**Não cobre** arquivo escrito por comando de shell');
  });

  it('versao final na cerca, com a marca de reconstrucao parcial', () => {
    expect(md).toContain('```md\n# STATUS\n\n- c\n- b\n```');
    expect(md).toContain('⚠ Reconstrução parcial: 1 edição não aplicada');
  });

  it('rascunho so pelo nome; com a opcao, inteiro', () => {
    expect(md).toContain('_Rascunho: conteúdo não incluído');
    expect(md).not.toContain('print(1)');
    expect(renderWrittenFiles(conv, { includeDrafts: true }, ctx)).toContain(
      '```py\nprint(1)\n```',
    );
  });

  it('cerca maior que as crases do conteudo', () => {
    expect(md).toContain('````md\ncom ``` dentro\n````');
  });

  it('trechos do arquivo de fora, antes e depois', () => {
    expect(md).toContain('Antes:\n\n```\nvelho\n```\n\nDepois:\n\n```\nnovo\n```');
  });

  it('conversa sem escrita -> null (o arquivo nao sai)', () => {
    const none = { ...conv, turns: [{ index: 1, user: user('oi') }] };
    expect(renderWrittenFiles(none, { includeDrafts: false }, ctx)).toBeNull();
  });
});

describe('indice no Markdown simples', () => {
  it('uma linha por resposta, nome curto, criado vence editado', () => {
    expect(writesIndexLine(conv.turns[1]!.assistant!)).toBe(
      '**Arquivos escritos:** `STATUS.md` (editado) · `/mnt/project/CEREBRO.md` (editado) · `apresentado.md` (criado)'.replace(
        '`/mnt/project/CEREBRO.md`',
        '`CEREBRO.md`',
      ),
    );
    expect(shortPath('C:\\x\\y.md')).toBe('C:\\x\\y.md');
  });

  it('sai com a lista de arquivos ligada e some com ela desligada', () => {
    const on = renderSimpleMarkdown(
      conv,
      { includeThinking: false, includeFiles: true },
      { now: conv.updatedAt },
    );
    const off = renderSimpleMarkdown(
      conv,
      { includeThinking: false, includeFiles: false },
      { now: conv.updatedAt },
    );
    expect(on).toContain('**Arquivos escritos:** `STATUS.md` (criado) · `rascunho.py` (criado)');
    expect(off).not.toContain('Arquivos escritos');
  });

  it('resposta que so escreveu arquivo: titulo com o indice; sem a lista, nada (sem titulo vazio)', () => {
    const only: Conversation = {
      ...conv,
      turns: [
        {
          index: 1,
          user: user('Continuar'),
          assistant: {
            ...ai([{ path: `${OUT}ENREDO.md`, kind: 'edit', oldText: 'a', newText: 'b' }]),
            text: '',
          },
        },
      ],
    };
    const opts = (includeFiles: boolean) =>
      renderSimpleMarkdown(only, { includeThinking: false, includeFiles }, { now: conv.updatedAt });
    expect(opts(true)).toContain('## Claude · 1\n\n**Arquivos escritos:** `ENREDO.md` (editado)');
    expect(opts(false)).not.toContain('## Claude · 1');
  });
});
