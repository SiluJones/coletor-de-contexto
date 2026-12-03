import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchClaudeConversationRaw, type RawFetchResult } from './fetch-raw';

const CONV = '0f1e2d3c-4b5a-4968-8776-655443322110';
const ORG = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

/** Resposta minima no formato que `fetch` devolve. */
function reply(status: number, body: string): Response {
  return new Response(body, { status });
}

/** Instala um fetch falso que responde por caminho e guarda as chamadas. */
function stubFetch(routes: Record<string, () => Response>): ReturnType<typeof vi.fn> {
  const spy = vi.fn(async (input: string, init?: RequestInit) => {
    // Toda chamada tem de levar a sessao do usuario.
    expect(init?.credentials).toBe('include');
    const path = input.split('?')[0]!;
    const route = routes[path];
    return route ? route() : reply(404, 'nao mapeado no teste');
  });
  vi.stubGlobal('fetch', spy);
  return spy;
}

const orgsOk = () =>
  reply(
    200,
    JSON.stringify([
      { uuid: 'org-api', capabilities: ['api'] },
      { uuid: ORG, capabilities: ['chat', 'claude_pro'] },
    ]),
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchClaudeConversationRaw', () => {
  it('escolhe a organizacao com "chat" e pede a conversa com os parametros que trazem tudo', async () => {
    const body = '{"uuid":"x","qualquer":"coisa"}';
    const spy = stubFetch({
      '/api/organizations': orgsOk,
      [`/api/organizations/${ORG}/chat_conversations/${CONV}`]: () => reply(200, body),
    });
    const result = await fetchClaudeConversationRaw(CONV);
    expect(result).toEqual({
      ok: true,
      orgId: ORG,
      endpoint: `/api/organizations/${ORG}/chat_conversations/${CONV}?tree=True&rendering_mode=messages&render_all_tools=true`,
      text: body,
    });
    // Usa a sessao do usuario nas duas chamadas.
    expect(spy.mock.calls.map((c) => c[1]?.credentials)).toEqual(['include', 'include']);
  });

  it('devolve o texto como veio, sem reformatar', async () => {
    const body = '{\n  "a": 1,\n  "b": "olá"\n}';
    stubFetch({
      '/api/organizations': orgsOk,
      [`/api/organizations/${ORG}/chat_conversations/${CONV}`]: () => reply(200, body),
    });
    const result = await fetchClaudeConversationRaw(CONV);
    expect(result.ok && result.text).toBe(body);
  });

  it('erro de status vira mensagem com o codigo e o comeco do corpo', async () => {
    stubFetch({ '/api/organizations': () => reply(403, '<html>verifique que voce e humano') });
    const result = await fetchClaudeConversationRaw(CONV);
    expect(result).toEqual({
      ok: false,
      error: 'GET /api/organizations respondeu 403: <html>verifique que voce e humano',
    });
  });

  it('sem organizacao de chat, diz quantas achou e quais chaves elas tem', async () => {
    stubFetch({
      '/api/organizations': () =>
        reply(200, JSON.stringify([{ name: 'x', capabilities: ['api'] }])),
    });
    const result = await fetchClaudeConversationRaw(CONV);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain(
      '1 organizacoes; chaves da primeira: name, capabilities',
    );
  });

  it('conversa inexistente vira erro com o status', async () => {
    stubFetch({
      '/api/organizations': orgsOk,
      [`/api/organizations/${ORG}/chat_conversations/${CONV}`]: () => reply(404, 'not found'),
    });
    const result = await fetchClaudeConversationRaw(CONV);
    expect(result).toEqual({ ok: false, error: 'GET da conversa respondeu 404: not found' });
  });

  it('conta com duas organizacoes de chat: 404 na primeira tenta a segunda', async () => {
    const OTHER = '11111111-2222-4333-8444-555555555555';
    const twoOrgs = () =>
      reply(
        200,
        JSON.stringify([
          { uuid: OTHER, capabilities: ['chat'] },
          { uuid: ORG, capabilities: ['chat', 'claude_pro'] },
        ]),
      );
    stubFetch({
      '/api/organizations': twoOrgs,
      [`/api/organizations/${OTHER}/chat_conversations/${CONV}`]: () => reply(404, 'not found'),
      [`/api/organizations/${ORG}/chat_conversations/${CONV}`]: () => reply(200, '{}'),
    });
    expect(await fetchClaudeConversationRaw(CONV)).toMatchObject({ ok: true, orgId: ORG });

    stubFetch({ '/api/organizations': twoOrgs });
    expect(await fetchClaudeConversationRaw(CONV)).toEqual({
      ok: false,
      error: 'GET da conversa respondeu 404 nas 2 organizacoes de chat: nao mapeado no teste',
    });
  });

  it('erro que nao e 404 na conversa para ali, sem tentar outra organizacao', async () => {
    const spy = stubFetch({
      '/api/organizations': () =>
        reply(
          200,
          JSON.stringify([
            { uuid: ORG, capabilities: ['chat'] },
            { uuid: 'outra', capabilities: ['chat'] },
          ]),
        ),
      [`/api/organizations/${ORG}/chat_conversations/${CONV}`]: () => reply(429, 'devagar'),
    });
    expect(await fetchClaudeConversationRaw(CONV)).toEqual({
      ok: false,
      error: 'GET da conversa respondeu 429: devagar',
    });
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('404 em tudo e aba de sessao de agente: acha pelo titulo e junta os eventos (DEC-025)', async () => {
    vi.stubGlobal('document', { title: 'Sessao X - Claude' });
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string, init?: RequestInit) => {
        calls.push(input);
        expect(init?.credentials).toBe('include');
        if (input === '/api/organizations') return orgsOk();
        if (input.startsWith('/v1/')) {
          expect((init?.headers as Record<string, string>)['anthropic-version']).toBe('2023-06-01');
        }
        if (input.startsWith('/v1/code/sessions?')) {
          return reply(
            200,
            JSON.stringify({
              data: [
                { id: 'cse_outra', title: 'Outra' },
                { id: 'cse_1', title: 'Sessao X' },
              ],
            }),
          );
        }
        if (input.startsWith('/v1/code/sessions/cse_1?')) {
          return reply(200, JSON.stringify({ response_shape: { id: 'cse_1', title: 'Sessao X' } }));
        }
        if (input === '/v1/code/sessions/cse_1/events?limit=200') {
          return reply(
            200,
            JSON.stringify({
              data: [{ sequence_num: '3' }, { sequence_num: '2' }],
              next_cursor: 'c2',
            }),
          );
        }
        if (input === '/v1/code/sessions/cse_1/events?limit=200&cursor=c2') {
          return reply(200, JSON.stringify({ data: [{ sequence_num: '1' }], next_cursor: null }));
        }
        return reply(404, 'not found');
      }),
    );
    const result = await fetchClaudeConversationRaw(CONV);
    expect(result).toMatchObject({
      ok: true,
      orgId: ORG,
      endpoint: '/v1/code/sessions/cse_1/events',
    });
    const wrapped = JSON.parse(result.ok ? result.text : '{}');
    expect(wrapped).toEqual({
      format: 'claude-session-events',
      version: 1,
      uuid: CONV,
      name: 'Sessao X',
      session: { id: 'cse_1', title: 'Sessao X' },
      events: [{ sequence_num: '1' }, { sequence_num: '2' }, { sequence_num: '3' }],
    });
  });

  it('404 sem sessao de mesmo titulo continua erro de 404', async () => {
    vi.stubGlobal('document', { title: 'Nada - Claude' });
    stubFetch({
      '/api/organizations': orgsOk,
      '/v1/code/sessions': () =>
        reply(200, JSON.stringify({ data: [{ id: 'cse_1', title: 'Outra' }] })),
    });
    expect(await fetchClaudeConversationRaw(CONV)).toEqual({
      ok: false,
      error: 'GET da conversa respondeu 404: nao mapeado no teste',
    });
  });

  it('excecao de rede vira resultado, nunca excecao', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))),
    );
    const result = await fetchClaudeConversationRaw(CONV);
    expect(result).toEqual({
      ok: false,
      error: 'Falha de rede ou de script: TypeError: Failed to fetch',
    });
  });

  it('funciona reconstruida so a partir do proprio texto (como o executeScript a injeta)', async () => {
    // O Chrome serializa a funcao e a recria na pagina: qualquer referencia a algo de fora quebra la.
    const rebuilt = new Function(`return (${fetchClaudeConversationRaw.toString()});`)() as (
      id: string,
    ) => Promise<RawFetchResult>;
    stubFetch({
      '/api/organizations': orgsOk,
      [`/api/organizations/${ORG}/chat_conversations/${CONV}`]: () => reply(200, '{}'),
    });
    expect(await rebuilt(CONV)).toMatchObject({ ok: true, orgId: ORG, text: '{}' });
  });
});
