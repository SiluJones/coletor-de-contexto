import { describe, expect, it } from 'vitest';
import { ClaudeFormatError } from './normalize';
import { normalizeClaudeRaw, normalizeClaudeSession, SESSION_RAW_FORMAT } from './session';

/** Sessao sintetica no formato medido (DEC-025): lembrete, pedido, ferramentas, resposta, entrega. */
const raw = () => ({
  format: SESSION_RAW_FORMAT,
  version: 1,
  uuid: '613afbee-0000-8000-8000-000000000001',
  name: 'Sintética 2',
  session: {
    id: 'cse_sintetico',
    title: 'Sintética 2',
    created_at: '2026-08-27T13:09:14Z',
    config: { model: 'claude-opus-5' },
  },
  // Fora de ordem de proposito: a bruta guarda como veio, e a conversao ordena por sequence_num.
  events: [
    {
      event_type: 'assistant',
      sequence_num: '5',
      created_at: '2026-08-27T13:11:00Z',
      payload: {
        uuid: 'a2',
        parent_tool_use_id: null,
        message: {
          content: [
            { type: 'text', text: 'Pronto: escrevi o arquivo.' },
            {
              type: 'tool_use',
              name: 'SendUserFile',
              input: { files: ['/mnt/outputs/nota.md'], caption: 'a nota' },
            },
          ],
        },
      },
    },
    {
      event_type: 'user',
      sequence_num: '1',
      created_at: '2026-08-27T13:10:00Z',
      payload: { uuid: 'u0', shouldQuery: false, message: { content: '<system-reminder>x' } },
    },
    {
      event_type: 'user',
      sequence_num: '2',
      created_at: '2026-08-27T13:10:01Z',
      payload: {
        uuid: 'u1',
        parent_tool_use_id: null,
        file_attachments: [{ file_name: 'print.png', is_image: true }],
        message: {
          content: [
            { type: 'image', source: { type: 'base64', data: 'AAAA' } },
            { type: 'text', text: 'Escreva a nota.' },
          ],
        },
      },
    },
    {
      event_type: 'assistant',
      sequence_num: '3',
      created_at: '2026-08-27T13:10:30Z',
      payload: {
        uuid: 'a1',
        parent_tool_use_id: null,
        message: {
          content: [
            { type: 'thinking', thinking: '', signature: 's' },
            {
              type: 'tool_use',
              name: 'Write',
              input: { file_path: '/mnt/outputs/nota.md', content: '# Nota\n' },
            },
          ],
        },
      },
    },
    {
      event_type: 'user',
      sequence_num: '4',
      created_at: '2026-08-27T13:10:31Z',
      payload: {
        uuid: 't1',
        parent_tool_use_id: null,
        message: { content: [{ type: 'tool_result', content: 'ok' }] },
      },
    },
    {
      event_type: 'system',
      sequence_num: '6',
      created_at: '2026-08-27T13:11:01Z',
      payload: { type: 'system' },
    },
  ],
});

describe('normalizeClaudeSession', () => {
  const c = normalizeClaudeSession(raw());

  it('le a sessao como conversa: titulo, link, modelo e datas', () => {
    expect(c).toMatchObject({
      platform: 'claude',
      sourceId: '613afbee-0000-8000-8000-000000000001',
      title: 'Sintética 2',
      url: 'https://claude.ai/chat/613afbee-0000-8000-8000-000000000001',
      model: 'claude-opus-5',
      createdAt: '2026-08-27T13:09:14Z',
      updatedAt: '2026-08-27T13:11:00Z',
    });
  });

  it('um turno: o lembrete do sistema e o resultado de ferramenta nao viram pedido', () => {
    expect(c.turns).toHaveLength(1);
    expect(c.turns[0]!.user.text).toBe('Escreva a nota.');
    expect(c.turns[0]!.user.attachments).toEqual([{ name: 'print.png', kind: 'image' }]);
  });

  it('a resposta junta texto, escrita de arquivo e a entrega do SendUserFile', () => {
    const a = c.turns[0]!.assistant!;
    expect(a.text).toBe('Pronto: escrevi o arquivo.');
    expect(a.thinking).toEqual([]);
    expect(a.writes).toEqual([{ path: '/mnt/outputs/nota.md', kind: 'create', text: '# Nota\n' }]);
    expect(a.presented).toEqual(['/mnt/outputs/nota.md']);
    expect(a.generated).toEqual([{ name: 'nota.md', kind: 'blob' }]);
  });

  it('mensagem de subagente fica de fora', () => {
    const r = raw();
    r.events.push({
      event_type: 'user',
      sequence_num: '7',
      created_at: '2026-08-27T13:12:00Z',
      payload: {
        uuid: 'sub',
        parent_tool_use_id: 'toolu_1',
        message: { content: [{ type: 'text', text: 'pedido do subagente' }] },
      } as never,
    });
    expect(normalizeClaudeSession(r).turns).toHaveLength(1);
  });

  it('AskUserQuestion: a pergunta entra na resposta da IA e a resposta vira pedido do dono', () => {
    const r = raw();
    r.events.push(
      {
        event_type: 'assistant',
        sequence_num: '7',
        created_at: '2026-08-27T13:12:00Z',
        payload: {
          uuid: 'a3',
          parent_tool_use_id: null,
          message: {
            content: [
              {
                type: 'tool_use',
                name: 'AskUserQuestion',
                id: 'toolu_q',
                input: {
                  questions: [{ question: 'Qual?', options: [{ label: 'A' }, { label: 'B' }] }],
                },
              },
            ],
          },
        },
      } as never,
      {
        event_type: 'user',
        sequence_num: '8',
        created_at: '2026-08-27T13:12:30Z',
        payload: {
          uuid: 't2',
          parent_tool_use_id: null,
          toolUseResult: { answers: { 'Qual?': 'A' } },
          message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_q', content: 'x' }] },
        },
      } as never,
    );
    const c2 = normalizeClaudeSession(r);
    expect(c2.turns).toHaveLength(2);
    expect(c2.turns[0]!.assistant!.text).toContain(
      '**Perguntas ao dono:**\n- Qual? — opções: A · B',
    );
    expect(c2.turns[1]!.user.text).toBe('**Respostas:**\n- Qual? → A');
  });

  it('embrulho sem eventos ou de outra versao vira erro de formato', () => {
    expect(() => normalizeClaudeSession({ ...raw(), events: [] })).toThrow(ClaudeFormatError);
    expect(() => normalizeClaudeSession({ ...raw(), version: 2 })).toThrow(ClaudeFormatError);
  });

  it('com `url` no embrulho (sessao achada pela lista, DEC-026), o link e ele', () => {
    const c2 = normalizeClaudeSession({
      ...raw(),
      uuid: 'cse_sintetico',
      url: 'https://claude.ai/code/x',
    });
    expect(c2.url).toBe('https://claude.ai/code/x');
    expect(c2.sourceId).toBe('cse_sintetico');
  });

  it('normalizeClaudeRaw escolhe pelo formato', () => {
    expect(normalizeClaudeRaw(raw()).title).toBe('Sintética 2');
    expect(() => normalizeClaudeRaw({ uuid: 'x' })).toThrow(ClaudeFormatError);
  });
});

const sessionsDir = process.env.CDC_CLAUDE_SESSIONS_DIR;
describe.skipIf(!sessionsDir)('sessoes reais (CDC_CLAUDE_SESSIONS_DIR)', () => {
  it('cada bruta de sessao normaliza com turnos e texto da IA', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const files = readdirSync(sessionsDir!).filter((f) => f.endsWith('.json'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const parsed: unknown = JSON.parse(readFileSync(join(sessionsDir!, f), 'utf8'));
      if (!(parsed as { format?: unknown }).format) continue;
      const c = normalizeClaudeSession(parsed);
      expect(c.turns.length, f).toBeGreaterThan(0);
      expect(
        c.turns.some((t) => t.assistant?.text),
        f,
      ).toBe(true);
    }
  });
});
