/**
 * Busca a resposta BRUTA de uma conversa do claude.ai (DEC-002, DEC-010).
 *
 * ATENCAO: `fetchClaudeConversationRaw` roda DENTRO da pagina do claude.ai, injetada por
 * `chrome.scripting.executeScript({ func })`. O navegador serializa a funcao como texto: ela NAO pode
 * usar nada de fora do proprio corpo (imports, constantes do modulo, outras funcoes). Tudo o que ela
 * precisa esta declarado dentro dela. Os tipos abaixo somem na compilacao e por isso podem ficar fora.
 *
 * Endpoints (nao oficiais; HISTORY §1): `GET /api/organizations` e
 * `GET /api/organizations/{org}/chat_conversations/{id}?tree=True&rendering_mode=messages&render_all_tools=true`.
 * O formato da resposta da conversa NAO e interpretado aqui: o texto volta como veio, para virar
 * captura e, depois, fixture.
 *
 * Sessao de agente (Cowork remoto, DEC-025): abre em `claude.ai/chat/<uuid>`, mas a conversa da 404
 * em todas as organizacoes. Entao a busca procura, entre as sessoes `cowork-remote`, a de titulo igual
 * ao da aba, e devolve um EMBRULHO — `{format: 'claude-session-events', version: 1, uuid, name,
 * session, events}` — com o objeto da sessao e os eventos como vieram (`/v1/code/sessions/…/events`,
 * todas as paginas, em ordem de `sequence_num`). Nao e o texto byte a byte de uma resposta: sao
 * varias, juntadas.
 */

/** Resultado da busca: sempre um objeto, nunca excecao (excecao na pagina chega mal ao popup). */
export type RawFetchResult =
  { ok: true; orgId: string; endpoint: string; text: string } | { ok: false; error: string };

/** O que o lote ja sabe da conversa (DEC-026); o popup nao passa nada. */
export interface RawFetchOptions {
  /** Id `cse_…` de uma sessao de agente: le a sessao direto, sem tentar a conversa. */
  sessionId?: string;
  /** Titulo a procurar entre as sessoes de agente no 404 (padrao: o titulo da aba). */
  title?: string;
}

/**
 * Busca a conversa com a sessao do usuario e devolve o corpo como texto, sem interpretar.
 * @param conversationId uuid da conversa (de `parseClaudeConversationUrl`), ou o id da sessao.
 * @param options o que o lote ja sabe (DEC-026).
 */
export async function fetchClaudeConversationRaw(
  conversationId: string,
  options: RawFetchOptions = {},
): Promise<RawFetchResult> {
  // Le o comeco de uma resposta de erro para o diagnostico (pagina de login, desafio, etc.).
  const head = async (res: Response): Promise<string> => (await res.text()).slice(0, 200);
  try {
    const orgsRes = await fetch('/api/organizations', { credentials: 'include' });
    if (!orgsRes.ok) {
      return {
        ok: false,
        error: `GET /api/organizations respondeu ${orgsRes.status}: ${await head(orgsRes)}`,
      };
    }
    const orgs: unknown = await orgsRes.json();
    if (!Array.isArray(orgs)) {
      return { ok: false, error: 'Formato de /api/organizations mudou: esperava uma lista.' };
    }
    // As organizacoes de chat sao as que tem a capacidade "chat"; o id vem em `uuid` (ou `id`, por
    // garantia). Conta com mais de uma (pessoal + Team, por exemplo) e real: a conversa so existe numa.
    const orgIds = orgs
      .filter(
        (o: unknown) =>
          typeof o === 'object' &&
          o !== null &&
          Array.isArray((o as { capabilities?: unknown }).capabilities) &&
          (o as { capabilities: unknown[] }).capabilities.includes('chat'),
      )
      .map((o) => {
        const { uuid, id } = o as { uuid?: unknown; id?: unknown };
        return typeof uuid === 'string' ? uuid : typeof id === 'string' ? id : null;
      })
      .filter((id): id is string => id !== null);
    if (orgIds.length === 0) {
      const keys = orgs[0] && typeof orgs[0] === 'object' ? Object.keys(orgs[0]).join(', ') : '-';
      return {
        ok: false,
        error: `Nenhuma organizacao com capacidade "chat" e id legivel (${orgs.length} organizacoes; chaves da primeira: ${keys}).`,
      };
    }
    const sessionHeaders = (orgId: string) => ({
      'anthropic-version': '2023-06-01',
      'anthropic-beta': 'ccr-byoc-2025-07-29',
      'x-organization-uuid': orgId,
    });
    /**
     * Le uma sessao de agente pelo id e devolve o embrulho (DEC-025): o objeto da sessao e os
     * eventos de todas as paginas, em ordem. Sessao sem uuid de chat conhecido (o lote acha pela
     * lista de sessoes, DEC-026) leva o `session_url` como `url`.
     */
    const readSession = async (
      orgId: string,
      sessionId: string,
      uuid: string,
      name: string,
    ): Promise<RawFetchResult> => {
      const get = (url: string) =>
        fetch(url, { credentials: 'include', headers: sessionHeaders(orgId) });
      const sessionRes = await get(`/v1/code/sessions/${sessionId}?omit_bound_device=true`);
      if (!sessionRes.ok) {
        return {
          ok: false,
          error: `GET da sessao respondeu ${sessionRes.status}: ${await head(sessionRes)}`,
        };
      }
      const sessionJson = (await sessionRes.json()) as { response_shape?: unknown };
      const session = (sessionJson.response_shape ?? sessionJson) as {
        title?: unknown;
        session_url?: unknown;
      };
      const endpoint = `/v1/code/sessions/${sessionId}/events`;
      const events: { sequence_num?: unknown }[] = [];
      let cursor = '';
      for (let page = 0; page < 1000; page++) {
        const res = await get(
          `${endpoint}?limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
        );
        if (!res.ok) {
          return {
            ok: false,
            error: `GET dos eventos da sessao respondeu ${res.status}: ${await head(res)}`,
          };
        }
        const body = (await res.json()) as { data?: unknown; next_cursor?: unknown };
        const batch = Array.isArray(body.data) ? (body.data as { sequence_num?: unknown }[]) : [];
        events.push(...batch);
        if (!batch.length || typeof body.next_cursor !== 'string' || !body.next_cursor) break;
        cursor = body.next_cursor;
      }
      events.sort((x, y) => Number(x.sequence_num) - Number(y.sequence_num));
      const text = JSON.stringify({
        format: 'claude-session-events',
        version: 1,
        uuid,
        name: name || (typeof session.title === 'string' ? session.title : ''),
        ...(uuid === sessionId && typeof session.session_url === 'string'
          ? { url: session.session_url }
          : {}),
        session,
        events,
      });
      return { ok: true, orgId, endpoint, text };
    };

    // Sessao ja conhecida pelo id (o lote, DEC-026): vai direto, sem passar pela conversa.
    if (options.sessionId) {
      for (const orgId of orgIds) {
        const r = await readSession(orgId, options.sessionId, conversationId, options.title ?? '');
        if (r.ok || !/sessao respondeu 404/.test(r.error)) return r;
      }
      return {
        ok: false,
        error: `Sessao ${options.sessionId} nao encontrada em nenhuma organizacao de chat.`,
      };
    }

    // Tenta cada organizacao de chat, na ordem da lista; so 404 passa para a seguinte (a conversa e
    // de outra organizacao). Qualquer outro erro para ali: repetir nao o resolveria.
    let lastNotFound = '';
    for (const orgId of orgIds) {
      const endpoint =
        `/api/organizations/${orgId}/chat_conversations/${conversationId}` +
        '?tree=True&rendering_mode=messages&render_all_tools=true';
      const convRes = await fetch(endpoint, { credentials: 'include' });
      if (convRes.ok) return { ok: true, orgId, endpoint, text: await convRes.text() };
      if (convRes.status !== 404) {
        return {
          ok: false,
          error: `GET da conversa respondeu ${convRes.status}: ${await head(convRes)}`,
        };
      }
      lastNotFound = await head(convRes);
    }
    // 404 em todas: pode ser sessao de agente (DEC-025). Procura pelo titulo da aba (ou o recebido).
    const title =
      options.title ??
      (typeof document === 'object' && typeof document.title === 'string'
        ? document.title.replace(/\s+-\s+Claude$/, '').trim()
        : '');
    for (const orgId of title ? orgIds : []) {
      const listRes = await fetch('/v1/code/sessions?tags=cowork-remote&limit=100', {
        credentials: 'include',
        headers: sessionHeaders(orgId),
      });
      if (!listRes.ok) continue;
      const listed: unknown = await listRes.json();
      const data =
        typeof listed === 'object' &&
        listed !== null &&
        Array.isArray((listed as { data?: unknown }).data)
          ? ((listed as { data: unknown[] }).data as { id?: unknown; title?: unknown }[])
          : [];
      const matches = data.filter((s) => s && s.title === title && typeof s.id === 'string');
      if (matches.length > 1) {
        return {
          ok: false,
          error: `${matches.length} sessoes de agente com o titulo «${title}»: renomeie uma e tente de novo.`,
        };
      }
      if (matches.length === 0) continue;
      return readSession(orgId, matches[0]!.id as string, conversationId, title);
    }
    const where = orgIds.length > 1 ? ` nas ${orgIds.length} organizacoes de chat` : '';
    return { ok: false, error: `GET da conversa respondeu 404${where}: ${lastNotFound}` };
  } catch (err) {
    return { ok: false, error: `Falha de rede ou de script: ${String(err)}` };
  }
}
