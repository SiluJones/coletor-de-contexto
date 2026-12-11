import { afterEach, describe, expect, it, vi } from 'vitest';
import { listClaudeConversations, type ConversationListResult } from './list';

const ORG = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const reply = (status: number, body: unknown) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Fetch falso: conversas em duas paginas (100 + 1) e duas sessoes, uma ja listada. */
function stub(): string[] {
  const calls: string[] = [];
  const page1 = Array.from({ length: 100 }, (_, i) => ({ uuid: `c${i}`, name: `Conversa ${i}` }));
  page1[0] = { uuid: 'c0', name: 'Conversa 0', workspace_session_id: 'cse_listada' } as never;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      calls.push(input);
      expect(init?.credentials).toBe('include');
      if (input === '/api/organizations') {
        return reply(200, [
          { uuid: 'org-api', capabilities: ['api'] },
          { uuid: ORG, capabilities: ['chat'] },
        ]);
      }
      if (input.includes('chat_conversations_v2') && input.includes('offset=0')) {
        return reply(200, { data: page1, pagination: { has_more: true } });
      }
      if (input.includes('chat_conversations_v2') && input.includes('offset=100')) {
        return reply(200, [{ uuid: 'c100', name: 'Conversa 100' }]);
      }
      if (input.startsWith('/v1/code/sessions?')) {
        expect((init?.headers as Record<string, string>)['x-organization-uuid']).toBe(ORG);
        return reply(200, {
          data: [
            { id: 'cse_listada', title: 'Já está na lista' },
            { id: 'cse_fora', title: 'Sessão fora da lista' },
          ],
        });
      }
      return reply(404, 'nao mapeado');
    }),
  );
  return calls;
}

describe('listClaudeConversations', () => {
  it('junta as paginas de conversas e as sessoes que nao estao na lista', async () => {
    const calls = stub();
    const r = await listClaudeConversations();
    expect(r.ok).toBe(true);
    const items = r.ok ? r.items : [];
    expect(items).toHaveLength(102);
    expect(items[0]).toEqual({ id: 'c0', title: 'Conversa 0' });
    expect(items[100]).toEqual({ id: 'c100', title: 'Conversa 100' });
    expect(items[101]).toEqual({
      id: 'cse_fora',
      title: 'Sessão fora da lista',
      sessionId: 'cse_fora',
    });
    expect(calls.filter((c) => c.includes('chat_conversations_v2'))).toHaveLength(2);
  });

  it('erro na lista de conversas vira resultado com o status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) =>
        input === '/api/organizations'
          ? reply(200, [{ uuid: ORG, capabilities: ['chat'] }])
          : reply(429, 'devagar'),
      ),
    );
    expect(await listClaudeConversations()).toEqual({
      ok: false,
      error: 'GET da lista de conversas respondeu 429: devagar',
    });
  });

  it('funciona reconstruida so a partir do proprio texto (como o executeScript a injeta)', async () => {
    const rebuilt = new Function(
      `return (${listClaudeConversations.toString()});`,
    )() as () => Promise<ConversationListResult>;
    stub();
    expect((await rebuilt()).ok).toBe(true);
  });
});
