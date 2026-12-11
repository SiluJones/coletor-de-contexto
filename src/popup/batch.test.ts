import { describe, expect, it } from 'vitest';
import { SYNTHETIC_CLAUDE_RAW } from '../tests/synthetic-claude-raw';
import { SYNTHETIC_NOW, syntheticIds } from '../tests/synthetic-conversation';
import { conversationFiles, describeBatch, toDataUrl, type BatchProgress } from './batch';
import { DEFAULT_SETTINGS } from './settings';

const ctx = () => ({
  newId: syntheticIds(),
  now: SYNTHETIC_NOW,
  date: new Date('2026-12-11T09:00:00Z'),
});

describe('conversationFiles', () => {
  it('bruta primeiro e o simples, os dois na subpasta do modelo', () => {
    const text = JSON.stringify(SYNTHETIC_CLAUDE_RAW);
    const out = conversationFiles(text, SYNTHETIC_CLAUDE_RAW.uuid, DEFAULT_SETTINGS, ctx());
    expect(out.ok).toBe(true);
    const names = out.files.map((f) => f.filename);
    expect(names).toEqual([
      expect.stringMatching(
        /^- Histórico - Sintética 1 — contar palavras \(CDC\)\/cdc-raw\/.+\.json$/,
      ),
      '- Histórico - Sintética 1 — contar palavras (CDC)/Sintética 1 — contar palavras (simples).md',
    ]);
    expect(out.files[0]!.content).toBe(text);
  });

  it('formato que o normalizador nao le: erro, mas a bruta ja vem', () => {
    const text = JSON.stringify({ name: 'Quebrada 2', chat_messages: 'nao e lista' });
    const out = conversationFiles(text, 'x', DEFAULT_SETTINGS, ctx());
    expect(out.ok).toBe(false);
    expect(out.files.map((f) => f.filename)).toEqual([
      expect.stringMatching(/^- Histórico - Quebrada \(CDC\)\/cdc-raw\//),
    ]);
  });

  it('texto que nao e JSON: erro sem arquivo', () => {
    expect(conversationFiles('<html>', 'x', DEFAULT_SETTINGS, ctx())).toMatchObject({
      ok: false,
      files: [],
    });
  });
});

describe('toDataUrl', () => {
  it('guarda o texto em UTF-8, acentos inclusive', () => {
    const url = toDataUrl('olá — ✓', 'text/markdown');
    expect(url.startsWith('data:text/markdown;base64,')).toBe(true);
    const b64 = url.split(',')[1]!;
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    expect(new TextDecoder().decode(bytes)).toBe('olá — ✓');
  });
});

describe('describeBatch', () => {
  const base: BatchProgress = {
    running: true,
    total: 0,
    done: 0,
    ok: 0,
    files: 0,
    errors: [],
    startedAt: '2026-12-11T09:00:00Z',
  };
  it('andamento e resumo', () => {
    expect(describeBatch(base)).toBe('Listando as conversas…');
    expect(describeBatch({ ...base, total: 23, done: 4, current: 'mapsmith 19' })).toBe(
      'Exportando 5 de 23: «mapsmith 19»…',
    );
    expect(
      describeBatch({
        ...base,
        running: false,
        total: 23,
        done: 23,
        ok: 22,
        files: 45,
        errors: [{ title: 'X', error: 'e' }],
      }),
    ).toBe('Lote concluído: 22 de 23 conversa(s), 45 arquivo(s). 1 com erro: «X».');
    expect(describeBatch({ ...base, error: 'sem lista' })).toBe('Lote parado: sem lista');
  });
});
