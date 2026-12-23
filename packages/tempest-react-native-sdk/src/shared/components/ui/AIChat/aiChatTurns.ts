import { useMemo } from 'react';

import { AI_CHAT_MESSAGES } from '../../../../services/i18n/messages/aiChat';
import { DEFAULT_TEMPEST_LOCALE, type TempestLocale, tableLocaleOf } from '../../../../services/i18n/tempestLocale';
import { useTempestText } from '../../../../services/i18n/useTempestText';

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
   * Markdown). To render Markdown, pass
   * `renderContent={(m) => <Markdown source={m.content} />}` with the
   * `Markdown` of `/ui`.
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

type AIChatMessageKey = keyof (typeof AI_CHAT_MESSAGES)['en'];

const AI_CHAT_PREFIX = 'tempest.aiChat.';

function aiChatStringsFrom(resolve: (key: AIChatMessageKey) => string): AIChatStrings {
  const strings: Record<string, string> = {};
  for (const key of Object.keys(AI_CHAT_MESSAGES.en) as AIChatMessageKey[]) {
    strings[key.slice(AI_CHAT_PREFIX.length)] = resolve(key);
  }
  return strings as unknown as AIChatStrings;
}

const BUILT_IN: Readonly<Record<'pt-BR' | 'en', AIChatStrings>> = {
  'pt-BR': aiChatStringsFrom((key) => AI_CHAT_MESSAGES['pt-BR'][key]),
  en: aiChatStringsFrom((key) => AI_CHAT_MESSAGES.en[key]),
};

/**
 * The SDK's built-in strings for the conversation, without the app catalog:
 * English for `en`/`en-*`, pt-BR for any other tag. The components read the
 * `tempest.aiChat.*` catalog keys instead (see {@link useAIChatStrings}).
 *
 * @param locale - Any BCP 47 tag.
 * @returns Every label of the conversation.
 */
export function aiChatStrings(locale: TempestLocale): AIChatStrings {
  return BUILT_IN[tableLocaleOf(locale)];
}

/**
 * The conversation labels of one component: the `tempest.aiChat.*` keys of
 * the `I18nProvider` catalog, else the built-in table.
 *
 * @param locale - The component's raw `locale` prop.
 * @returns Every label of the conversation.
 */
export function useAIChatStrings(locale: TempestLocale | undefined): AIChatStrings {
  const text = useTempestText(AI_CHAT_MESSAGES, locale);
  return useMemo(() => aiChatStringsFrom(text.t), [text]);
}

/** Role label used in the turn header and by screen readers. */
export function roleLabel(role: AIChatRole, strings: AIChatStrings): string {
  if (role === 'user') return strings.you;
  if (role === 'assistant') return strings.assistant;
  return strings.system;
}

/**
 * Clock label for a turn.
 *
 * @param timestamp - When the turn was created, in ms.
 * @param locale - Any BCP 47 tag (`'en'` reads as `en-US`). Default `'pt-BR'`.
 * @returns `HH:MM` in that locale.
 */
export function turnTime(timestamp: number, locale: TempestLocale = DEFAULT_TEMPEST_LOCALE): string {
  return new Date(timestamp).toLocaleTimeString(locale === 'en' ? 'en-US' : locale, {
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
