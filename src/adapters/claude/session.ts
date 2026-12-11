/**
 * Sessao de agente do claude.ai (Cowork remoto) -> Conversation (DEC-025).
 *
 * A sessao abre em `claude.ai/chat/<uuid>`, mas nao mora em `chat_conversations`: os eventos dela
 * vem de `/v1/code/sessions/cse_…/events` (armadilha 20 do CONTEXT). O CDC grava a bruta dela como um
 * embrulho — `{format: 'claude-session-events', version: 1, uuid, name, url?, session, events}`, com o
 * objeto da sessao e os eventos como vieram, em ordem de `sequence_num` — e aqui o converte para o
 * formato de `chat_messages`, para reaproveitar o normalizador do chat inteiro (ramo, juncao de
 * respostas seguidas, escritas de arquivo da DEC-019).
 *
 * Formato MEDIDO numa sessao real (mapsmith 13, 705 eventos, 2026-12-03):
 * - evento: `event_type`, `sequence_num` (texto), `created_at`, `payload`;
 * - `payload` de `user`/`assistant`: `message.content` (texto, ou lista de `text`, `thinking`,
 *   `tool_use`, `tool_result`, `image`), `uuid`, `parent_tool_use_id` (nao nulo = subagente);
 * - pedido do sistema, nao do dono: `shouldQuery: false` (lembrete) ou `isReplay: true` (comando local);
 * - anexos do dono em `payload.file_attachments[]` (`file_name`, `is_image`); arquivos entregues pela
 *   IA na ferramenta `SendUserFile` (`input.files[]`, caminhos);
 * - perguntas ao dono na ferramenta `AskUserQuestion` (`input.questions[]`: `question`, `options[].label`);
 *   as respostas voltam num evento `user` so com `tool_result`, e o texto delas em
 *   `payload.toolUseResult.answers` (ou `tool_use_result`), objeto pergunta -> resposta. Na tela do
 *   claude.ai a pergunta aparece na resposta da IA e a resposta como do dono: aqui tambem.
 */

import type { Conversation } from '../../core/model';
import { ClaudeFormatError, normalizeClaudeConversation } from './normalize';

/** Marca do embrulho que o CDC grava como resposta bruta de uma sessao de agente. */
export const SESSION_RAW_FORMAT = 'claude-session-events';

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Raiz do ramo no formato do chat (a mesma que o claude.ai usa). */
const ROOT = '00000000-0000-4000-8000-000000000000';

/** E a bruta de uma sessao de agente? */
export function isSessionRaw(raw: unknown): boolean {
  return isObj(raw) && raw.format === SESSION_RAW_FORMAT;
}

const baseName = (path: string): string => path.split(/[/\\]/).pop() || path;

/** Texto das perguntas de um `AskUserQuestion`, para entrar na resposta da IA. */
function questionsText(input: unknown): string {
  const qs = isObj(input) && Array.isArray(input.questions) ? input.questions.filter(isObj) : [];
  const lines = qs
    .filter((q) => typeof q.question === 'string')
    .map((q) => {
      const labels = Array.isArray(q.options)
        ? q.options
            .map((o) => (isObj(o) && typeof o.label === 'string' ? o.label : ''))
            .filter((l) => l !== '')
        : [];
      return `- ${String(q.question)}${labels.length ? ` — opções: ${labels.join(' · ')}` : ''}`;
    });
  return lines.length ? `**Perguntas ao dono:**\n${lines.join('\n')}` : '';
}

/** Texto das respostas de um `AskUserQuestion` (o objeto pergunta -> resposta), ou '' se nao houver. */
function answersText(payload: Obj): string {
  const result = isObj(payload.toolUseResult)
    ? payload.toolUseResult
    : isObj(payload.tool_use_result)
      ? payload.tool_use_result
      : null;
  const answers = result && isObj(result.answers) ? result.answers : null;
  if (!answers) return '';
  const lines = Object.entries(answers)
    .filter(([, a]) => typeof a === 'string')
    .map(([q, a]) => `- ${q} → ${String(a)}`);
  return lines.length ? `**Respostas:**\n${lines.join('\n')}` : '';
}

/**
 * Converte o embrulho da sessao no formato de `chat_conversations` (um ramo so, em ordem).
 * Fora ficam: eventos que nao sao mensagem, mensagens de subagente, pedidos do sistema e as
 * imagens em base64 (o anexo vira referencia pelo nome, como no chat — DEC-005).
 * @throws ClaudeFormatError quando o embrulho nao tem o minimo.
 */
export function sessionToChatShape(raw: unknown): Obj {
  if (!isObj(raw) || raw.format !== SESSION_RAW_FORMAT) {
    throw new ClaudeFormatError('nao e a bruta de uma sessao de agente');
  }
  if (raw.version !== 1) {
    throw new ClaudeFormatError(`bruta de sessao na versao ${String(raw.version)}`);
  }
  const session = isObj(raw.session) ? raw.session : {};
  if (typeof raw.uuid !== 'string' || !Array.isArray(raw.events)) {
    throw new ClaudeFormatError('bruta de sessao sem uuid ou sem eventos');
  }
  const events = raw.events
    .filter(isObj)
    .slice()
    .sort((a, b) => Number(a.sequence_num) - Number(b.sequence_num));

  const createdAt =
    typeof session.created_at === 'string'
      ? session.created_at
      : typeof events[0]?.created_at === 'string'
        ? events[0].created_at
        : '';
  let updatedAt = createdAt;
  let parent = ROOT;
  const messages: Obj[] = [];
  for (const e of events) {
    const p = e.payload;
    if ((e.event_type !== 'user' && e.event_type !== 'assistant') || !isObj(p)) continue;
    if (p.parent_tool_use_id) continue; // conversa de subagente, fora do ramo da tela
    const m = isObj(p.message) ? p.message : null;
    if (!m) continue;
    const human = e.event_type === 'user';
    // Lembrete do sistema e eco de comando local nao sao pedidos do dono.
    if (human && (p.shouldQuery === false || p.isReplay === true || p.isMeta === true)) continue;
    let content: Obj[] =
      typeof m.content === 'string'
        ? [{ type: 'text', text: m.content }]
        : Array.isArray(m.content)
          ? m.content.filter(isObj)
          : [];
    // Resposta do dono a um AskUserQuestion: vira texto do dono (como na tela).
    const answers = human ? answersText(p) : '';
    if (answers) content = [{ type: 'text', text: answers }];
    const files: Obj[] = [];
    if (human && Array.isArray(p.file_attachments)) {
      for (const f of p.file_attachments) {
        if (isObj(f) && typeof f.file_name === 'string') {
          files.push({
            file_name: f.file_name,
            file_kind: f.is_image === true ? 'image' : 'arquivo',
          });
        }
      }
    }
    const blocks = content
      .filter((b) => b.type !== 'image')
      .map((b) => {
        if (b.type === 'tool_use' && b.name === 'AskUserQuestion') {
          const text = questionsText(b.input);
          return text ? { type: 'text', text } : b;
        }
        if (b.type !== 'tool_use' || b.name !== 'SendUserFile') return b;
        // `SendUserFile` e a entrega na tela: vira `present_files` e arquivo gerado (DEC-019).
        const input = isObj(b.input) ? b.input : {};
        const paths = Array.isArray(input.files)
          ? input.files.filter((f): f is string => typeof f === 'string')
          : [];
        for (const path of paths) files.push({ file_name: baseName(path), file_kind: 'blob' });
        return { ...b, name: 'present_files', input: { filepaths: paths } };
      });
    const id = typeof p.uuid === 'string' ? p.uuid : `seq-${String(e.sequence_num)}`;
    const at = typeof e.created_at === 'string' ? e.created_at : undefined;
    messages.push({
      uuid: id,
      sender: human ? 'human' : 'assistant',
      parent_message_uuid: parent,
      content: blocks,
      files,
      attachments: [],
      ...(at ? { created_at: at } : {}),
    });
    parent = id;
    if (at && at > updatedAt) updatedAt = at;
  }
  const config = isObj(session.config) ? session.config : {};
  return {
    uuid: raw.uuid,
    name: typeof raw.name === 'string' ? raw.name : '',
    created_at: createdAt,
    updated_at: updatedAt,
    ...(typeof config.model === 'string' ? { model: config.model } : {}),
    current_leaf_message_uuid: parent,
    chat_messages: messages,
  };
}

/**
 * Normaliza a bruta de uma sessao de agente.
 * @throws ClaudeFormatError quando o embrulho ou os eventos nao fecham.
 */
export function normalizeClaudeSession(raw: unknown): Conversation {
  const shape = sessionToChatShape(raw);
  if ((shape.chat_messages as unknown[]).length === 0) {
    throw new ClaudeFormatError('a sessao nao tem nenhuma mensagem');
  }
  const conversation = normalizeClaudeConversation(shape);
  // Sessao achada pela lista de sessoes (DEC-026): sem uuid de chat, o link e o `session_url`.
  const url = isObj(raw) && typeof raw.url === 'string' ? raw.url : null;
  return url ? { ...conversation, url } : conversation;
}

/**
 * Qualquer bruta do Claude que o CDC grava: a da conversa de chat ou a da sessao de agente.
 * @throws ClaudeFormatError quando o formato nao fecha.
 */
export function normalizeClaudeRaw(raw: unknown): Conversation {
  return isSessionRaw(raw) ? normalizeClaudeSession(raw) : normalizeClaudeConversation(raw);
}
