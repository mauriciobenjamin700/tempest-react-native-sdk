import type { ReactNode } from 'react';

/** Locales the chat components ship labels for. */
export type ChatLocale = 'pt-BR' | 'en';

/** What a bubble can carry besides text. */
export type ChatAttachmentKind = 'image' | 'video' | 'audio' | 'voice' | 'file';

/** One attachment on a message. Same shape as the web SDK. */
export interface ChatAttachment {
  /** Decides how it renders: a picture or a file row. */
  kind: ChatAttachmentKind;
  /** Where the bytes are. A local `file://` URI works for a message still uploading. */
  url: string;
  /** File name, shown for non-image attachments. */
  name?: string;
  /** MIME type, when the app knows it. */
  mimeType?: string;
  /** Size in bytes, shown next to a file. */
  sizeBytes?: number;
  /** Duration in ms, for audio, voice and video. */
  durationMs?: number;
  /** Poster for a video, or a smaller copy of an image. */
  thumbnailUrl?: string;
  /** Normalised peaks, `0`–`1`, for a voice note. */
  waveform?: readonly number[];
  /** Alternative text for an image. */
  alt?: string;
}

/**
 * The stub of the message being replied to. `revoked` blanks the excerpt, so a
 * deleted message does not leak through the replies to it.
 */
export interface ChatQuote {
  /** Id of the quoted message, so the app can scroll to it. */
  messageId: string;
  /** Who wrote it. When absent the stub reads "Em resposta a uma mensagem" / "Replying to a message". */
  senderName?: string;
  /** A short piece of what it said. Never truncated for you. */
  excerpt?: string;
  /** What the quoted message was, when it was not text. */
  kind?: 'text' | ChatAttachmentKind;
  /** The quoted message was deleted — the excerpt is not shown. */
  revoked?: boolean;
}

/** One emoji on a message, with its tally. */
export interface ChatReaction {
  emoji: string;
  count: number;
  /** Whether the current user is one of them — the chip reads as selected. */
  reacted?: boolean;
  /** Who reacted; read as the chip's accessibility hint. */
  names?: readonly string[];
}

/** Per-recipient delivery, which is what a group needs. */
export interface ChatReceipt {
  deliveredTo: number;
  readBy: number;
  totalRecipients: number;
}

/** One entry in a thread. Same shape as the web SDK `ChatMessage`. */
export interface ChatMessage {
  /** Stable identity. Used as the React key and by `onRetry`. */
  id: string;
  /** What was said. Strings are wrapped in a themed `Text`; elements render as given. */
  body?: ReactNode;
  /** Who said it. Compared against `currentUserId` to decide sides. */
  authorId: string;
  /** Display name. Falls back to `authorId` in the header of a run. */
  authorName?: string;
  /** Epoch milliseconds. */
  sentAt: number;
  /** Delivery state of an outgoing message. */
  status?: 'sending' | 'sent' | 'read' | 'failed';
  /** Per-recipient delivery. Takes precedence over `status` for the ticks. */
  receipt?: ChatReceipt;
  attachments?: readonly ChatAttachment[];
  quote?: ChatQuote;
  reactions?: readonly ChatReaction[];
  /** The message was deleted — it renders as a tombstone. */
  deleted?: boolean;
  /** The message was edited after it was sent. */
  edited?: boolean;
  /** Anything the app wants to carry through to its own renderers. */
  data?: Record<string, unknown>;
}

/** A run of consecutive messages from one author, under one day. */
export interface ChatRun {
  kind: 'run';
  key: string;
  authorId: string;
  authorName?: string;
  own: boolean;
  messages: ChatMessage[];
}

/** A date heading between runs. */
export interface ChatDay {
  kind: 'day';
  key: string;
  /** Midnight of that local day, epoch ms. */
  date: number;
}

/** What a thread renders, in order. */
export type ChatSection = ChatDay | ChatRun;

/** Default window in which consecutive messages from one author stay in a run. */
export const DEFAULT_GROUP_WINDOW_MS = 5 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/**
 * Turns a flat message list (oldest first, never sorted here) into day
 * headings and runs. A run breaks on a different author, a different local
 * day, or a gap longer than `windowMs`.
 */
export function groupMessages({
  messages,
  currentUserId,
  windowMs = DEFAULT_GROUP_WINDOW_MS,
}: {
  messages: readonly ChatMessage[];
  currentUserId?: string;
  windowMs?: number;
}): ChatSection[] {
  const sections: ChatSection[] = [];
  let day: number | null = null;
  let run: ChatRun | null = null;
  for (const message of messages) {
    const messageDay = startOfDay(message.sentAt);
    if (messageDay !== day) {
      day = messageDay;
      run = null;
      sections.push({ kind: 'day', key: `day-${messageDay}`, date: messageDay });
    }
    const previous: ChatMessage | undefined = run?.messages[run.messages.length - 1];
    if (
      run &&
      previous &&
      run.authorId === message.authorId &&
      message.sentAt - previous.sentAt <= windowMs
    ) {
      run.messages.push(message);
      continue;
    }
    run = {
      kind: 'run',
      key: `${message.authorId}-${message.id}`,
      authorId: message.authorId,
      authorName: message.authorName,
      own: currentUserId !== undefined && message.authorId === currentUserId,
      messages: [message],
    };
    sections.push(run);
  }
  return sections;
}

/** Labels a thread needs. `{placeholders}` are filled by {@link fillChatText}. */
export interface ChatStrings {
  thread: string;
  today: string;
  yesterday: string;
  you: string;
  typingOne: string;
  typingTwo: string;
  typingMany: string;
  sending: string;
  sent: string;
  read: string;
  failed: string;
  retry: string;
  empty: string;
  placeholder: string;
  send: string;
  deleted: string;
  edited: string;
  replyingTo: string;
  /** Author line of a quote whose `senderName` is unknown; never shows the internal message id. */
  replyingToMessage: string;
  quoteRevoked: string;
  quoteKind: Record<ChatAttachmentKind, string>;
  reactions: string;
  react_one: string;
  react_other: string;
  deliveredAll: string;
  deliveredSome: string;
  readAll: string;
  readSome: string;
  messageActions: string;
  voiceNote: string;
  download: string;
}

/** Label tables per locale, PT-BR and EN (copied from the web SDK). */
export const CHAT_STRINGS: Readonly<Record<ChatLocale, ChatStrings>> = {
  'pt-BR': {
    thread: 'Conversa',
    today: 'Hoje',
    yesterday: 'Ontem',
    you: 'Você',
    typingOne: '{name} está digitando…',
    typingTwo: '{first} e {second} estão digitando…',
    typingMany: '{count} pessoas estão digitando…',
    sending: 'Enviando',
    sent: 'Enviada',
    read: 'Lida',
    failed: 'Falhou ao enviar',
    retry: 'Tentar de novo',
    empty: 'Nenhuma mensagem ainda',
    placeholder: 'Escreva uma mensagem',
    send: 'Enviar',
    deleted: 'Esta mensagem foi apagada',
    edited: 'editada',
    replyingTo: 'Em resposta a {name}',
    replyingToMessage: 'Em resposta a uma mensagem',
    quoteRevoked: 'Mensagem apagada',
    quoteKind: {
      image: 'Foto',
      video: 'Vídeo',
      audio: 'Áudio',
      voice: 'Mensagem de voz',
      file: 'Documento',
    },
    reactions: 'Reações',
    react_one: '{emoji}, {count} pessoa',
    react_other: '{emoji}, {count} pessoas',
    deliveredAll: 'Entregue a todos',
    deliveredSome: 'Entregue a {delivered} de {total}',
    readAll: 'Lida por todos',
    readSome: 'Lida por {read} de {total}',
    messageActions: 'Ações da mensagem',
    voiceNote: 'Mensagem de voz',
    download: 'Baixar',
  },
  en: {
    thread: 'Conversation',
    today: 'Today',
    yesterday: 'Yesterday',
    you: 'You',
    typingOne: '{name} is typing…',
    typingTwo: '{first} and {second} are typing…',
    typingMany: '{count} people are typing…',
    sending: 'Sending',
    sent: 'Sent',
    read: 'Read',
    failed: 'Failed to send',
    retry: 'Try again',
    empty: 'No messages yet',
    placeholder: 'Write a message',
    send: 'Send',
    deleted: 'This message was deleted',
    edited: 'edited',
    replyingTo: 'Replying to {name}',
    replyingToMessage: 'Replying to a message',
    quoteRevoked: 'Message deleted',
    quoteKind: {
      image: 'Photo',
      video: 'Video',
      audio: 'Audio',
      voice: 'Voice message',
      file: 'Document',
    },
    reactions: 'Reactions',
    react_one: '{emoji}, {count} person',
    react_other: '{emoji}, {count} people',
    deliveredAll: 'Delivered to everyone',
    deliveredSome: 'Delivered to {delivered} of {total}',
    readAll: 'Read by everyone',
    readSome: 'Read by {read} of {total}',
    messageActions: 'Message actions',
    voiceNote: 'Voice message',
    download: 'Download',
  },
};

/** Replaces each `{name}` in `template` with `values[name]`. */
export function fillChatText(
  template: string,
  values: Record<string, string | number> = {}
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

/** `"Hoje"`, `"Ontem"`, or the formatted date of a local midnight. */
export function dayLabel(
  date: number,
  { locale = 'pt-BR', now }: { locale?: ChatLocale; now?: number } = {}
): string {
  const strings = CHAT_STRINGS[locale];
  const today = startOfDay(now ?? Date.now());
  if (date === today) return strings.today;
  if (date === today - DAY_MS) return strings.yesterday;
  return new Date(date).toLocaleDateString(locale === 'en' ? 'en-US' : 'pt-BR', {
    day: '2-digit',
    month: 'short',
    year: date < today - 300 * DAY_MS ? 'numeric' : undefined,
  });
}

/** Clock label for a single message. */
export function timeLabel(timestamp: number, locale: ChatLocale = 'pt-BR'): string {
  return new Date(timestamp).toLocaleTimeString(locale === 'en' ? 'en-US' : 'pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Sentence for the typing indicator, or `null` when nobody is typing. */
export function typingLabel(names: readonly string[], strings: ChatStrings): string | null {
  if (names.length === 0) return null;
  if (names.length === 1) return fillChatText(strings.typingOne, { name: names[0] });
  if (names.length === 2) {
    return fillChatText(strings.typingTwo, { first: names[0], second: names[1] });
  }
  return fillChatText(strings.typingMany, { count: names.length });
}
