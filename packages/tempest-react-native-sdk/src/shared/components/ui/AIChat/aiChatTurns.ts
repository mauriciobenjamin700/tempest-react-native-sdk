import type { ChatLocale } from '../Chat/chatGroups';

/** Who produced a turn. */
export type AIChatRole = 'user' | 'assistant' | 'system';

/** Rating an app can collect on an assistant turn. */
export type AIChatVote = 'up' | 'down';

/** A file carried by a turn. Same shape as the web SDK. */
export interface AIChatAttachment {
  id: string;
  name: string;
  /** Size in bytes. */
  size?: number;
  /** Image URL. When set the attachment renders as a thumbnail. */
  url?: string;
  mimeType?: string;
}

/** One turn of a conversation with a model. Same shape as the web SDK. */
export interface AIChatMessage {
  id: string;
  role: AIChatRole;
  /**
   * The text of the turn. Divergence: rendered as plain text with newlines
   * preserved on every platform (the web SDK renders assistant turns as
   * Markdown; there is no native `Markdown` component yet — use
   * `renderContent` to plug one in).
   */
  content: string;
  /** Reasoning the model exposed, in a collapsible block above the answer. */
  reasoning?: string;
  /** The turn is still arriving: shows the typing dots and hides the actions. */
  streaming?: boolean;
  /** Generation failed. Shown under whatever streamed, with the retry control. */
  error?: string;
  /** Epoch milliseconds. */
  createdAt?: number;
  /** Model that produced the turn. */
  model?: string;
  attachments?: readonly AIChatAttachment[];
  data?: Record<string, unknown>;
}

/** Turns to render; system turns are dropped unless `showSystem`. */
export function visibleTurns({
  messages,
  showSystem = false,
}: {
  messages: readonly AIChatMessage[];
  showSystem?: boolean;
}): AIChatMessage[] {
  return messages.filter((message) => showSystem || message.role !== 'system');
}

/** Whether any turn in the thread is still streaming. */
export function isGenerating(messages: readonly AIChatMessage[]): boolean {
  return messages.some((message) => message.streaming === true);
}

/** Id of the newest assistant turn, or `null`. Only it gets "regenerate". */
export function lastAssistantId(messages: readonly AIChatMessage[]): string | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === 'assistant') return messages[index].id;
  }
  return null;
}

/**
 * A value that changes whenever the tail of the thread grows, even when the
 * app mutates the last turn in place. Used to keep following a stream.
 */
export function tailSignature(messages: readonly AIChatMessage[]): string {
  const tail = messages[messages.length - 1];
  if (!tail) return '0';
  const reasoning = tail.reasoning?.length ?? 0;
  return `${messages.length}:${tail.id}:${tail.content.length}:${reasoning}:${tail.streaming ? 1 : 0}`;
}

/** Labels the conversation needs, per locale. */
export interface AIChatStrings {
  thread: string;
  empty: string;
  emptyHint: string;
  placeholder: string;
  send: string;
  stop: string;
  regenerate: string;
  copy: string;
  copied: string;
  edit: string;
  save: string;
  cancel: string;
  editing: string;
  good: string;
  bad: string;
  reasoning: string;
  thinking: string;
  generating: string;
  done: string;
  stopped: string;
  you: string;
  assistant: string;
  system: string;
  retry: string;
  jumpToLatest: string;
  attachment: string;
  turnActions: string;
}

const PT_BR: AIChatStrings = {
  thread: 'Conversa',
  empty: 'Comece a conversa',
  emptyHint: 'Pergunte qualquer coisa.',
  placeholder: 'Pergunte alguma coisa…',
  send: 'Enviar',
  stop: 'Parar',
  regenerate: 'Gerar de novo',
  copy: 'Copiar',
  copied: 'Copiado',
  edit: 'Editar',
  save: 'Enviar edição',
  cancel: 'Cancelar',
  editing: 'Editando a mensagem',
  good: 'Boa resposta',
  bad: 'Resposta ruim',
  reasoning: 'Raciocínio',
  thinking: 'Pensando…',
  generating: 'Gerando resposta',
  done: 'Resposta concluída',
  stopped: 'Geração interrompida',
  you: 'Você',
  assistant: 'Assistente',
  system: 'Sistema',
  retry: 'Tentar de novo',
  jumpToLatest: 'Ir para a última mensagem',
  attachment: 'Anexo',
  turnActions: 'Ações da mensagem',
};

const EN: AIChatStrings = {
  thread: 'Conversation',
  empty: 'Start the conversation',
  emptyHint: 'Ask anything.',
  placeholder: 'Ask anything…',
  send: 'Send',
  stop: 'Stop',
  regenerate: 'Regenerate',
  copy: 'Copy',
  copied: 'Copied',
  edit: 'Edit',
  save: 'Send edit',
  cancel: 'Cancel',
  editing: 'Editing the message',
  good: 'Good response',
  bad: 'Bad response',
  reasoning: 'Reasoning',
  thinking: 'Thinking…',
  generating: 'Generating a response',
  done: 'Response complete',
  stopped: 'Generation stopped',
  you: 'You',
  assistant: 'Assistant',
  system: 'System',
  retry: 'Try again',
  jumpToLatest: 'Jump to the latest message',
  attachment: 'Attachment',
  turnActions: 'Message actions',
};

/** Locale strings for the conversation. */
export function aiChatStrings(locale: ChatLocale): AIChatStrings {
  return locale === 'en' ? EN : PT_BR;
}

/** Role label used in the turn header and by screen readers. */
export function roleLabel(role: AIChatRole, strings: AIChatStrings): string {
  if (role === 'user') return strings.you;
  if (role === 'assistant') return strings.assistant;
  return strings.system;
}

/** Clock label for a turn. */
export function turnTime(timestamp: number, locale: ChatLocale = 'pt-BR'): string {
  return new Date(timestamp).toLocaleTimeString(locale === 'en' ? 'en-US' : 'pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Human size of an attachment. */
export function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
