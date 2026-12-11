/**
 * Lista do lote «Exportar todas» (DEC-026): as conversas nao arquivadas de todas as organizacoes com
 * chat e as sessoes de agente (`cowork-remote`) que nao aparecem nessa lista.
 *
 * ATENCAO: `listClaudeConversations` roda DENTRO da pagina do claude.ai, injetada por
 * `chrome.scripting.executeScript({ func })`: nada de fora do proprio corpo (armadilha 14).
 *
 * Medido em 2026-12-11: `chat_conversations_v2?limit=&offset=&archived=false` devolve a lista (lista
 * pura ou `{data, pagination}`); item com `uuid`, `name` e, as vezes, `workspace_session_id` — que e
 * conversa de chat comum (responde em `chat_conversations/{uuid}`). As sessoes `cowork-remote` fora
 * da lista (como o «mapsmith 13») so se acham por `/v1/code/sessions?tags=cowork-remote`.
 */

/** Uma conversa do lote: o id para buscar, o titulo e, se for sessao de agente fora da lista, o id dela. */
export interface BatchItem {
  id: string;
  title: string;
  sessionId?: string;
}

/** Resultado da lista: sempre objeto, nunca excecao. */
export type ConversationListResult =
  { ok: true; items: BatchItem[] } | { ok: false; error: string };

/** Lista as conversas da conta com a sessao do usuario (roda na pagina). */
export async function listClaudeConversations(): Promise<ConversationListResult> {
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
    if (orgIds.length === 0)
      return { ok: false, error: 'Nenhuma organizacao com capacidade "chat".' };

    const items: BatchItem[] = [];
    const seen = new Set<string>();
    const listedSessions = new Set<string>();
    for (const orgId of orgIds) {
      for (let offset = 0, page = 0; page < 100; page++, offset += 100) {
        const res = await fetch(
          `/api/organizations/${orgId}/chat_conversations_v2?limit=100&offset=${offset}&archived=false`,
          { credentials: 'include' },
        );
        if (!res.ok) {
          return {
            ok: false,
            error: `GET da lista de conversas respondeu ${res.status}: ${await head(res)}`,
          };
        }
        const body: unknown = await res.json();
        const data = (
          Array.isArray(body)
            ? body
            : typeof body === 'object' &&
                body !== null &&
                Array.isArray((body as { data?: unknown }).data)
              ? (body as { data: unknown[] }).data
              : []
        ) as { uuid?: unknown; name?: unknown; workspace_session_id?: unknown }[];
        for (const c of data) {
          if (!c || typeof c.uuid !== 'string' || seen.has(c.uuid)) continue;
          seen.add(c.uuid);
          items.push({ id: c.uuid, title: typeof c.name === 'string' ? c.name : '' });
          if (typeof c.workspace_session_id === 'string')
            listedSessions.add(c.workspace_session_id);
        }
        if (data.length < 100) break;
      }
      const sessionsRes = await fetch('/v1/code/sessions?tags=cowork-remote&limit=100', {
        credentials: 'include',
        headers: {
          'anthropic-version': '2023-06-01',
          'anthropic-beta': 'ccr-byoc-2025-07-29',
          'x-organization-uuid': orgId,
        },
      });
      if (!sessionsRes.ok) continue; // sem servico de sessoes nesta organizacao: so as conversas
      const sessions: unknown = await sessionsRes.json();
      const sdata = (
        typeof sessions === 'object' &&
        sessions !== null &&
        Array.isArray((sessions as { data?: unknown }).data)
          ? (sessions as { data: unknown[] }).data
          : []
      ) as { id?: unknown; title?: unknown }[];
      for (const s of sdata) {
        if (!s || typeof s.id !== 'string' || listedSessions.has(s.id) || seen.has(s.id)) continue;
        seen.add(s.id);
        items.push({
          id: s.id,
          title: typeof s.title === 'string' ? s.title : '',
          sessionId: s.id,
        });
      }
    }
    return { ok: true, items };
  } catch (err) {
    return { ok: false, error: `Falha de rede ou de script: ${String(err)}` };
  }
}
