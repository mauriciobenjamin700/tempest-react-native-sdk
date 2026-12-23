# Conversation: `Chat` and `AIChat`

Two conversation components, for different jobs:

- **`Chat`** — a thread between people: support, internal chat, comments on an order.
  It groups by author and by day, and shows delivery ticks, reactions, quotes and who is
  typing.
- **`AIChat`** — a conversation with a model: role-based turns (`user`, `assistant`,
  `system`), a reasoning block, streaming dots, per-turn actions and a composer that
  turns into "Stop" while the answer arrives.

They are not variants of each other — which is why each has its own message type
(`ChatMessage` vs `AIChatMessage`). Both are **presentational and controlled**: they take
the message list and emit intent (`onSend`, `onRetry`, `onReact`…). The transport (HTTP,
WebSocket, SSE) stays with the app.

```tsx
import { AIChat, Chat } from 'tempest-react-native-sdk/ui';
```

The `/ui` subpath needs no optional peer: what the conversation uses (`expo-image` for
pictures and `expo-clipboard` for the `AIChat` "Copy" action) is already a required peer
of the package root. The `useAIChatStream` hook, which feeds `AIChat`, comes from
`tempest-react-native-sdk/hooks`.

!!! info "Difference from web"
    The API is the same as `tempest-react-sdk` (same prop names and message types), with
    four platform differences:

    - The thread is a `ScrollView` (not virtualized). For thousands of messages, paginate
      in the app and pass only the visible window.
    - The context menu (right-click on web) becomes a **long press** on the bubble or the
      `⋮` button, which open an action list in a transparent `Modal`.
    - `Enter` sends and `Shift+Enter` breaks the line **only on web**. On Android and iOS
      the return key inserts a newline and the button sends.
    - Assistant turns render as **plain text**; for Markdown, use `renderContent` (see
      [Markdown in answers](#markdown-in-answers)).

## `Chat`

> **When to use**: a message thread between people — support, internal chat, document
> comments, a service history.

The example below does an *optimistic insert*: the message shows as `"sending"` before the
server confirms and becomes `"sent"` or `"failed"` afterwards.

```tsx
import { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';
import {
  Avatar,
  Chat,
  DEFAULT_GROUP_WINDOW_MS,
  type ChatMessage,
} from 'tempest-react-native-sdk/ui';

async function postMessage(id: string, text: string): Promise<void> {
  await fetch('https://api.example.com/messages', {
    method: 'POST',
    body: JSON.stringify({ id, text }),
  });
}

export function SupportScreen({ me }: { me: { id: string } }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const send = async (text: string): Promise<void> => {
    const id = `${Date.now()}`;
    setMessages((current) => [
      ...current,
      { id, body: text, authorId: me.id, sentAt: Date.now(), status: 'sending' },
    ]);
    try {
      await postMessage(id, text);
      setMessages((current) => current.map((m) => (m.id === id ? { ...m, status: 'sent' } : m)));
    } catch {
      setMessages((current) => current.map((m) => (m.id === id ? { ...m, status: 'failed' } : m)));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Chat
        style={{ flex: 1 }}
        messages={messages}
        currentUserId={me.id}
        onSend={send}
        onRetry={(message) => {
          setMessages((current) => current.filter((m) => m.id !== message.id));
          if (typeof message.body === 'string') void send(message.body);
        }}
        renderAvatar={(message) => <Avatar name={message.authorName ?? message.authorId} size="sm" />}
        groupWindowMs={DEFAULT_GROUP_WINDOW_MS}
      />
    </KeyboardAvoidingView>
  );
}
```

!!! warning "Wrap the screen in `KeyboardAvoidingView`"
    `Chat` does not move up on its own when the keyboard opens. Without
    `KeyboardAvoidingView` (with `behavior="padding"` on iOS), the composer ends up hidden
    behind the keyboard.

!!! tip "The field clears only when `onSend` resolves"
    If `onSend` rejects, the draft stays in the field and the error goes to `onSendError` —
    the component never re-throws. In the example, `send` catches the error and marks the
    message `"failed"`, which turns on the "Try again" button (`onRetry`).

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `messages` | `readonly ChatMessage[]` | — | The thread, **oldest first**. Never reordered. |
| `currentUserId` | `string` | — | Author treated as "you": side, colour and delivery ticks. |
| `onSend` | `(text: string) => void \| Promise<void>` | — | Renders the composer when given. Receives the trimmed text. |
| `onSendError` | `(error: unknown) => void` | — | Called when `onSend` rejects. The draft stays in the field. |
| `onRetry` | `(message: ChatMessage) => void` | — | Turns on "Try again" for messages with `status: 'failed'`. |
| `typing` | `readonly string[]` | `[]` | Names of who is typing. One, two or the count become a ready sentence. |
| `renderAvatar` | `(message: ChatMessage) => ReactNode` | — | Avatar of the **first** message of each run from one author. |
| `header` | `ReactNode` | — | Bar above the thread. A string becomes `Text`. |
| `emptyState` | `ReactNode` | `EmptyState` with "No messages yet" | Content of an empty thread. A string becomes `Text`. |
| `groupWindowMs` | `number` | `300000` (`DEFAULT_GROUP_WINDOW_MS`) | Largest gap between two messages from one author that keeps them in one run. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Labels ("Today", "You", "Sending"…). English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `now` | `number` | `Date.now()` | Reference instant for "Today"/"Yesterday". Handy in tests. |
| `placeholder` | `string` | from the locale | Composer placeholder. |
| `composerActions` | `ReactNode` | — | Content before the send button (attach, emoji). |
| `composerDisabled` | `boolean` | `false` | Disables field and button: no permission, archived thread, offline. |
| `onReact` | `(message: ChatMessage, emoji: string) => void` | — | Makes reaction chips pressable. Without it, chips are read-only. |
| `messageActions` | `(message: ChatMessage) => ChatMessageAction[]` | — | Per-message actions, opened by a long press or the `⋮` button. |
| `onQuoteClick` | `(message: ChatMessage) => void` | — | Press on the quoted excerpt — scroll to the original message. |

`Chat` also takes `View` props (`style`, `testID`…), except `children`.

### How runs are formed

Consecutive messages from one author become one run with a single name and a single
avatar. A run breaks when the author changes, the local day changes, or more than
`groupWindowMs` passes between one message and the next. A heading ("Today", "Yesterday"
or the date) sits between days.

The thread follows new messages **only while the reader is at the bottom** (48 px slack):
someone who scrolled up to read history is not pulled back down.

### Messenger: what a bubble carries besides text

A `ChatMessage` can have attachments, a quote, reactions, a per-recipient receipt, an
edit flag and a deletion flag. All of it is data — the component only draws it.

```tsx
import { useState } from 'react';
import { Chat, type ChatMessage, type ChatMessageAction } from 'tempest-react-native-sdk/ui';

const now = Date.now();

const THREAD: ChatMessage[] = [
  {
    id: 'm1',
    authorId: 'ana',
    authorName: 'Ana',
    sentAt: now - 60_000,
    body: 'Here are the contract and a photo of the site.',
    attachments: [
      { kind: 'file', url: 'https://example.com/contract.pdf', name: 'contract.pdf', sizeBytes: 240_000 },
      { kind: 'image', url: 'https://example.com/site.jpg', alt: 'Front of the site' },
    ],
    reactions: [{ emoji: '👍', count: 2, reacted: true, names: ['You', 'Bruno'] }],
  },
  {
    id: 'm2',
    authorId: 'me',
    sentAt: now - 30_000,
    body: 'Got it, I will review it today.',
    quote: { messageId: 'm1', senderName: 'Ana', excerpt: 'Here are the contract…' },
    receipt: { deliveredTo: 3, readBy: 1, totalRecipients: 3 },
    edited: true,
  },
  { id: 'm3', authorId: 'bruno', authorName: 'Bruno', sentAt: now, deleted: true },
];

export function GroupThread() {
  const [messages, setMessages] = useState<ChatMessage[]>(THREAD);

  const toggleReaction = (message: ChatMessage, emoji: string): void => {
    setMessages((current) =>
      current.map((m) => {
        if (m.id !== message.id) return m;
        const reactions = (m.reactions ?? []).map((r) =>
          r.emoji === emoji
            ? { ...r, reacted: !r.reacted, count: r.count + (r.reacted ? -1 : 1) }
            : r
        );
        return { ...m, reactions: reactions.filter((r) => r.count > 0) };
      })
    );
  };

  const actions = (message: ChatMessage): ChatMessageAction[] => [
    { label: 'Reply', onSelect: () => console.log('reply', message.id) },
    { label: 'Copy', onSelect: () => console.log('copy', message.id) },
    { separator: true },
    {
      label: 'Delete',
      danger: true,
      disabled: message.authorId !== 'me',
      onSelect: () =>
        setMessages((current) =>
          current.map((m) => (m.id === message.id ? { ...m, deleted: true } : m))
        ),
    },
  ];

  return (
    <Chat
      style={{ flex: 1 }}
      messages={messages}
      currentUserId="me"
      locale="en"
      typing={['Ana']}
      header="Site team"
      onReact={toggleReaction}
      messageActions={actions}
      onQuoteClick={(message) => console.log('scroll to', message.quote?.messageId)}
    />
  );
}
```

What each field does in the bubble:

- **`attachments`** — `kind: 'image'` shows inline with `Image` (expo-image), using
  `thumbnailUrl` when present. The other kinds (`video`, `audio`, `voice`, `file`) become a
  row with name, duration and size that opens the URL with `Linking`.
- **`quote`** — an excerpt of the replied-to message above the body. With
  `revoked: true`, the excerpt is blanked and "Message deleted" shows instead: a deleted
  message does not leak through the replies to it.
- **`reactions`** — `👍 2` chips. `reacted: true` marks the chip selected; `names` becomes
  the accessibility hint.
- **`receipt`** — per-recipient counts, for groups. Takes precedence over `status` for the
  ticks (see [Delivery receipts](#delivery-receipts)).
- **`deleted`** — the bubble becomes a tombstone ("This message was deleted"), with no
  attachments, quote or actions.
- **`edited`** — shows "edited" next to the time.

!!! warning "Only safe URLs open"
    A file row only opens `http(s):`, `file:`, `content:`, `blob:` or relative paths. Any
    other scheme (for example `javascript:`) renders without an action.

!!! info "Difference from web"
    On web, audio and video play inside the bubble (`AudioPlayer`, `VideoPlayer`) and a
    picture opens in a `Lightbox`. On native, only images are inline; other attachments
    open the URL in the system app. `ChatMessageAction` is an alias of the `/ui`
    `ContextMenuItem`, the web shape.

!!! tip "Accessibility"
    The thread has `role="log"` and politely announces new messages. Ticks carry the full
    sentence as their label ("Read by 1 of 3"), reaction chips read "👍, 2 people", and a
    bubble with actions hints at the long press.

### Message types

`ChatMessage`:

| Field | Type | What it is |
| --- | --- | --- |
| `id` | `string` | Stable identity. The React `key` and what `onRetry` receives. |
| `authorId` | `string` | Who wrote it. Compared with `currentUserId` to pick the side. |
| `authorName` | `string` | Name shown on the run. Falls back to `authorId`. |
| `sentAt` | `number` | Epoch milliseconds. |
| `body` | `ReactNode` | Content. A string becomes a themed `Text`; an element renders as given. |
| `status` | `'sending' \| 'sent' \| 'read' \| 'failed'` | Delivery state of one of your messages. |
| `receipt` | `ChatReceipt` | `{ deliveredTo, readBy, totalRecipients }` — per-recipient delivery. |
| `attachments` | `readonly ChatAttachment[]` | Pictures, videos, audio, voice notes and files. |
| `quote` | `ChatQuote` | The message this one replies to. |
| `reactions` | `readonly ChatReaction[]` | `{ emoji, count, reacted?, names? }`. |
| `deleted` | `boolean` | Renders as a deleted message. |
| `edited` | `boolean` | Shows "edited". |
| `data` | `Record<string, unknown>` | Anything the app wants to carry through to its renderers. |

`ChatAttachment`:

| Field | Type | What it is |
| --- | --- | --- |
| `kind` | `'image' \| 'video' \| 'audio' \| 'voice' \| 'file'` (`ChatAttachmentKind`) | Decides how it renders. |
| `url` | `string` | Where the bytes are. A local `file://` works for a message still uploading. |
| `name` | `string` | File name (for non-image attachments). |
| `mimeType` | `string` | MIME type, when the app knows it. |
| `sizeBytes` | `number` | Size, shown as `B`, `KB` or `MB`. |
| `durationMs` | `number` | Duration of audio, voice and video, shown as `m:ss`. |
| `thumbnailUrl` | `string` | Video poster or a smaller copy of an image. |
| `waveform` | `readonly number[]` | Normalised peaks (`0`–`1`) of a voice note. Accepted for parity; native does not draw the wave yet. |
| `alt` | `string` | Alternative text for an image. |

`ChatQuote`: `{ messageId, senderName?, excerpt?, kind?, revoked? }`. `excerpt` is never
truncated for you — send a short piece. `kind` (`'text'` or a `ChatAttachmentKind`) gives
the label when there is no `excerpt` ("Photo", "Voice message"…). Without `senderName`,
the quote shows (and announces to screen readers) the neutral "Replying to a message" /
"Em resposta a uma mensagem" in place of the author — `messageId` only lets
`onQuoteClick` find the original and never appears on screen.

`ChatMessageAction` (alias of `ContextMenuItem`): `{ label, onSelect?, disabled?, danger? }` or `{ separator: true }`.

`ChatLocale`: `'pt-BR' | 'en'` (deprecated: the `locale` props take any `TempestLocale`).

The `ChatSection`, `ChatDay` and `ChatRun` types describe what the thread draws after
grouping (day heading and per-author run). You only need them to build your own thread
out of `ChatBubble`.

## `ChatBubble`

One bubble, with everything `Chat` draws in it: quote, body or tombstone, attachments,
"edited", time and ticks, reactions, "Try again" and the actions menu. Useful to show a
message outside the thread — a pinned message, a notification preview.

```tsx
import { ChatBubble, type ChatMessage } from 'tempest-react-native-sdk/ui';

export function PinnedMessage({ message }: { message: ChatMessage }) {
  return <ChatBubble message={message} own={false} locale="en" />;
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `message` | `ChatMessage` | — | The message. |
| `own` | `boolean` | — | Whether it is the current user's: side, colour and ticks. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Labels. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `onRetry` | `(message: ChatMessage) => void` | — | "Try again" on a `'failed'` message. |
| `onReact` | `(message: ChatMessage, emoji: string) => void` | — | Makes reactions pressable. |
| `messageActions` | `(message: ChatMessage) => ChatMessageAction[]` | — | Actions on long press or `⋮`. Ignored on a deleted message. |
| `onQuoteClick` | `(message: ChatMessage) => void` | — | Press on the quoted excerpt. |

!!! info "Language"
    `Chat`, `ChatBubble`, `ChatComposer` and the `AIChat` components follow the
    `I18nProvider` (`tempest.chat.*` and `tempest.aiChat.*` keys, see
    [i18n](../modules/i18n.md)); `locale` pins the language and skips the catalog. Dates
    and times come out in the resolved language.

## `ChatComposer`

The message field on its own: a multiline input that grows up to `maxRows` lines, and a
send button. It is **uncontrolled** on purpose (a draft changes on every keystroke); read
it through `onChangeText` or drive it through `ref`.

```tsx
import { useRef } from 'react';
import { View } from 'react-native';
import { Button, ChatComposer, type ChatComposerHandle } from 'tempest-react-native-sdk/ui';

export function CommentBox({ onSubmit }: { onSubmit: (text: string) => Promise<void> }) {
  const composer = useRef<ChatComposerHandle>(null);

  return (
    <View>
      <Button
        label="Use template"
        variant="secondary"
        onPress={() => composer.current?.setValue('Thanks for reaching out! ')}
      />
      <ChatComposer
        ref={composer}
        onSend={onSubmit}
        locale="en"
        maxRows={4}
        sendLabel="Comment"
        placeholder="Write a comment"
        onError={() => console.warn('failed; the draft stays in the field')}
      />
    </View>
  );
}
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `onSend` | `(text: string) => void \| Promise<void>` | — | Receives the trimmed text. The field clears only if it does not reject. |
| `onError` | `(error: unknown) => void` | — | Called when `onSend` rejects. The draft stays. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Placeholder and button label. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `actions` | `ReactNode` | — | Before the send button: attach, emoji. |
| `maxRows` | `number` | `6` | Largest height of the field, in lines. |
| `sendLabel` | `string` | from the locale ("Send") | Button label. |
| `disabled` | `boolean` | `false` | Disables field and button. |
| `ref` | `Ref<ChatComposerHandle>` | — | Imperative handle. |

It also takes `TextInput` props, except `value`, `defaultValue` and `multiline`.

`ChatComposerHandle`:

| Method | What it does |
| --- | --- |
| `focus()` | Focuses the field. |
| `setValue(text)` | Replaces the draft and focuses (e.g. after a retry, or to insert a template). |
| `getValue()` | Reads the current draft. Not on the web `ChatComposerHandle`. |

!!! tip "The button is disabled while sending"
    During `await onSend(...)` the button is disabled, so a double tap does not send the
    message twice. An empty field (only spaces) does not send either.

## Delivery receipts

The ticks of your messages come from `resolveReceiptState`, which is also exported so you
can use it outside `Chat` (in a conversation list, for example):

```tsx
import {
  receiptLabel,
  resolveReceiptState,
  ThemedText,
  type ChatMessage,
} from 'tempest-react-native-sdk/ui';

export function DeliveryLine({ message }: { message: ChatMessage }) {
  const state = resolveReceiptState(message);
  const sentence = message.receipt
    ? receiptLabel(message.receipt, {
        deliveredAll: 'Delivered to everyone',
        deliveredSome: (delivered, total) => `Delivered to ${delivered} of ${total}`,
        readAll: 'Read by everyone',
        readSome: (read, total) => `Read by ${read} of ${total}`,
      })
    : null;
  return <ThemedText type="small">{sentence ?? state ?? ''}</ThemedText>;
}
```

- **`resolveReceiptState(message)`** returns `'sending' | 'sent' | 'delivered' | 'read' |
  'failed'` (`ChatReceiptState`) or `null` when there is nothing to show. `failed` and
  `sending` always come from `status`. With a `receipt`, the counts win: `read` only when
  **everyone** read it, `delivered` only when everyone received it; otherwise `status`
  applies (or `'sent'`).
- **`receiptLabel(receipt, strings)`** returns the receipt sentence. Partial sentences are
  functions of the counts, so you control language and plurals.

| `ChatReceiptState` | Glyph on the bubble |
| --- | --- |
| `sending` | `◌` |
| `sent` | `✓` |
| `delivered` | `✓✓` |
| `read` | `✓✓` (in the "read" colour) |
| `failed` | `!` |

## `AIChat`

> **When to use**: a conversation with a language model — assistant, copilot,
> conversational search.

### With `useAIChatStream`

The shortest path: the `useAIChatStream` hook (from `/hooks`) keeps the transcript, creates
the user turn and the empty assistant turn, appends stream chunks, and handles stop,
regenerate, retry and edit. Every callback it returns matches an `AIChat` prop.

```tsx
import { useState } from 'react';
import { useAIChatStream, type AIChatStreamRequest } from 'tempest-react-native-sdk/hooks';
import { AIChat, type AIChatVote } from 'tempest-react-native-sdk/ui';

async function* askModel({ prompt, messages, signal }: AIChatStreamRequest) {
  const response = await fetch('https://api.example.com/chat', {
    method: 'POST',
    body: JSON.stringify({ prompt, history: messages.length }),
    signal,
  });
  const text = await response.text();
  for (const word of text.split(' ')) {
    if (signal.aborted) return;
    yield `${word} `;
  }
}

export function AssistantScreen() {
  const chat = useAIChatStream({ stream: askModel, model: 'demo-model' });
  const [votes, setVotes] = useState<Record<string, AIChatVote>>({});

  return (
    <AIChat
      style={{ flex: 1 }}
      locale="en"
      messages={chat.messages}
      onSend={chat.onSend}
      onStop={chat.onStop}
      onRegenerate={chat.onRegenerate}
      onRetry={chat.onRetry}
      onEditSubmit={chat.onEditSubmit}
      votes={votes}
      onFeedback={(message, vote) => setVotes((v) => ({ ...v, [message.id]: vote }))}
      suggestions={['Summarise the last report', 'Which orders are late?']}
      composerFooter="Answers may contain mistakes."
    />
  );
}
```

The source (`stream`) can **return an `AsyncIterable`** (an `async function*` generator,
an SSE reader) or **push chunks** through `request.emit` and resolve at the end. Each
chunk is a string (answer text) or `{ content?, reasoning? }`. Forward `request.signal` to
`fetch`/your model SDK: `onStop` aborts the request and keeps what already arrived.

| Option | Type | Description |
| --- | --- | --- |
| `stream` | `AIChatStreamSource` | Receives `{ prompt, messages, signal, emit }`; returns an `AsyncIterable` of chunks or pushes through `emit`. |
| `initialMessages` | `readonly AIChatMessage[]` | Initial transcript. |
| `model` | `string` | Name recorded on assistant turns. |
| `onError` | `(error: unknown) => void` | Every stream error (abort does not count). |

Returns `messages`, `generating`, `setMessages` and the callbacks that match the `AIChat`
props (`onSend`, `onStop`, `onRegenerate`, `onRetry`, `onEditSubmit`). The in-flight turn
is aborted on unmount.

!!! info "Difference from web"
    `useAIChatStream` does not exist in `tempest-react-sdk`, where the app owns the
    transport. It exists on native because React Native has no `EventSource` and every app
    ended up rewriting this state machine.

### Streaming, from scratch

Without the hook, you own the transcript. The contract is simple: append the user turn,
turn `pending` on while nothing has arrived, create the assistant turn with
`streaming: true`, keep updating `content`, and turn `streaming` off at the end.

```tsx
import { useState } from 'react';
import { AIChat, type AIChatMessage } from 'tempest-react-native-sdk/ui';

export function ManualStream() {
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [pending, setPending] = useState(false);

  const send = async (text: string): Promise<void> => {
    const answerId = `a-${Date.now()}`;
    setMessages((m) => [
      ...m,
      { id: `u-${Date.now()}`, role: 'user', content: text, createdAt: Date.now() },
    ]);
    setPending(true);
    const reply = await fetch('https://api.example.com/answer').then((r) => r.text());
    setPending(false);
    setMessages((m) => [...m, { id: answerId, role: 'assistant', content: '', streaming: true }]);
    for (const word of reply.split(' ')) {
      setMessages((m) =>
        m.map((t) => (t.id === answerId ? { ...t, content: `${t.content}${word} ` } : t))
      );
    }
    setMessages((m) => m.map((t) => (t.id === answerId ? { ...t, streaming: false } : t)));
  };

  return <AIChat style={{ flex: 1 }} messages={messages} pending={pending} onSend={send} />;
}
```

What `AIChat` does with these states:

- `pending` with no turn streaming → a "Thinking…" row with the dots.
- A turn with `streaming: true` and empty `content` → dots inside the turn; actions stay
  hidden until it finishes.
- Any turn streaming (or `pending`) → "Send" becomes "Stop" (if you passed `onStop`) and
  the composer refuses new sends.
- A turn with `error` → the error shows under whatever arrived, with "Try again" when
  `onRetry` is given.

!!! tip "Follow the stream without getting in the way"
    The conversation follows the answer **only while the reader is at the bottom**. If
    they scroll up, a `↓` button ("Jump to the latest message") appears. The start and end
    of each generation are announced to screen readers with
    `AccessibilityInfo.announceForAccessibility` ("Generating a response" / "Response
    complete").

### Reasoning

Models that expose their reasoning (extended thinking, R1) can send it in `reasoning`. It
shows in a collapsible block ("Reasoning") above the answer. The block opens by itself
while only reasoning has arrived (`streaming` with empty `content`); to always start open,
use `defaultReasoningOpen`.

### Per-turn actions

When a turn finishes, an action row appears:

| Action | Where | Shows when |
| --- | --- | --- |
| Copy | any turn | always (uses `expo-clipboard`; shows "Copied" for 2 s) |
| Edit | user turn | `onEditSubmit` is given |
| Regenerate | assistant turn | it is the **newest** assistant turn and `onRegenerate` is given |
| 👍 / 👎 | assistant turn | `onFeedback` is given |

The vote is kept locally in the turn; to control it (persist it on the server), pass
`votes`, a map `id → 'up' | 'down'`. Edit opens an inline editor in the turn; on save,
`onEditSubmit(message, text)` is called and, if it rejects, the error goes to
`onSendError`.

### Suggested prompts and empty state

With an empty transcript, `suggestions` shows buttons with ready prompts — pressing one
calls `onSend` with that text through the same path as the composer, so an `onSend` that
rejects lands in `onSendError` (no unhandled rejection). Without suggestions, the default `EmptyState` ("Start the
conversation") or your `emptyState` shows.

### Markdown in answers

`AIChat` draws the assistant text as plain text (keeping line breaks). For Markdown, plug
the `/ui` `Markdown` component into `renderContent`:

```tsx
import { AIChat, Markdown, type AIChatMessage } from 'tempest-react-native-sdk/ui';

export function MarkdownAnswers({ messages }: { messages: AIChatMessage[] }) {
  return (
    <AIChat
      style={{ flex: 1 }}
      messages={messages}
      renderContent={(message) =>
        message.role === 'assistant' ? <Markdown source={message.content} /> : message.content
      }
    />
  );
}
```

`renderContent` works for any special body: a tool-call card, a chart, a table. Returning
a string becomes `Text`.

!!! info "Difference from web"
    On web the assistant already renders Markdown and `showLineNumbers` numbers code
    blocks. On native, `showLineNumbers` is accepted for parity and **ignored**; turn on
    numbering in your own `Markdown` inside `renderContent`.

### Props

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `messages` | `readonly AIChatMessage[]` | — | The transcript, oldest first. Never reordered. |
| `onSend` | `(text: string) => void \| Promise<void>` | — | Renders the composer and enables suggestions. |
| `onSendError` | `(error: unknown) => void` | — | Rejection of `onSend` (from the composer or a suggestion) or of `onEditSubmit`. The draft stays. |
| `onStop` | `() => void` | — | While generating, swaps "Send" for "Stop". |
| `onRegenerate` | `(message: AIChatMessage) => void` | — | "Regenerate" on the newest assistant turn. |
| `onEditSubmit` | `(message: AIChatMessage, text: string) => void \| Promise<void>` | — | Enables "Edit" on user turns. |
| `onFeedback` | `(message: AIChatMessage, vote: AIChatVote) => void` | — | Enables 👍/👎 on assistant turns. |
| `onRetry` | `(message: AIChatMessage) => void` | — | "Try again" on a turn with `error`. |
| `pending` | `boolean` | `false` | The request is out and nothing arrived yet ("Thinking…"). |
| `suggestions` | `readonly string[]` | `[]` | Ready prompts on an empty transcript. |
| `votes` | `Readonly<Record<string, AIChatVote>>` | — | Controlled votes by turn id. |
| `renderAvatar` | `(message: AIChatMessage) => ReactNode` | — | Avatar in each turn header. |
| `renderContent` | `(message: AIChatMessage) => ReactNode` | — | Replaces the turn body. A string becomes `Text`. |
| `header` | `ReactNode` | — | Bar above the conversation. |
| `emptyState` | `ReactNode` | default `EmptyState` | Empty transcript with no suggestions. |
| `showSystem` | `boolean` | `false` | Shows `system` turns. |
| `defaultReasoningOpen` | `boolean` | `false` | Reasoning blocks start expanded. |
| `showLineNumbers` | `boolean` | — | Accepted for parity; ignored on native. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Labels. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `placeholder` | `string` | from the locale | Composer placeholder. |
| `composerActions` | `ReactNode` | — | Before the send button: attach, model picker. |
| `composerFooter` | `ReactNode` | — | Under the field: token count, disclaimer. |
| `composerRef` | `Ref<AIChatComposerHandle>` | — | Imperative handle of the inner composer. |
| `composerDisabled` | `boolean` | `false` | Disables the composer. |
| `maxRows` | `number` | `8` | Largest height of the field, in lines. |

It also takes `View` props, except `children`.

### `AIChatMessage`

| Field | Type | What it is |
| --- | --- | --- |
| `id` | `string` | Stable turn identity. |
| `role` | `'user' \| 'assistant' \| 'system'` (`AIChatRole`) | Who produced the turn. |
| `content` | `string` | The text. Rendered as plain text, with line breaks. |
| `reasoning` | `string` | Reasoning the model exposed. |
| `streaming` | `boolean` | Still arriving: dots, actions hidden. |
| `error` | `string` | Generation failed. |
| `createdAt` | `number` | Epoch ms; shown as a time in the header. |
| `model` | `string` | Model name, in the header of assistant turns. |
| `attachments` | `readonly AIChatAttachment[]` | `{ id, name, size?, url?, mimeType? }`. With `url`, a thumbnail; without, a row with name and size. |
| `data` | `Record<string, unknown>` | App data. |

`AIChatVote` is `'up' | 'down'`.

## `AIChatComposer` and `AIChatTurn`

The building blocks of `AIChat`, for when you lay out the conversation yourself (a compact
panel, an assistant inside a bottom sheet).

```tsx
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import {
  AIChatComposer,
  AIChatTurn,
  lastAssistantId,
  visibleTurns,
  type AIChatComposerHandle,
  type AIChatMessage,
} from 'tempest-react-native-sdk/ui';

export function CompactAssistant({ messages, generating, onSend, onStop }: {
  messages: AIChatMessage[];
  generating: boolean;
  onSend: (text: string) => Promise<void>;
  onStop: () => void;
}) {
  const composer = useRef<AIChatComposerHandle>(null);
  const newest = lastAssistantId(messages);

  useEffect(() => {
    composer.current?.focus();
  }, []);

  return (
    <View style={{ flex: 1 }}>
      {visibleTurns({ messages }).map((message) => (
        <AIChatTurn
          key={message.id}
          message={message}
          canRegenerate={message.id === newest && !message.streaming}
          defaultReasoningOpen
        />
      ))}
      <AIChatComposer
        ref={composer}
        onSend={onSend}
        onStop={onStop}
        generating={generating}
        maxRows={4}
        footer="model: demo-model"
      />
    </View>
  );
}
```

`AIChatComposer` — same rules as `ChatComposer` (uncontrolled, clears only when `onSend`
resolves, `ref` with `focus`/`setValue`/`getValue`), plus:

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `onSend` | `(text: string) => void \| Promise<void>` | — | Receives the trimmed prompt. |
| `onStop` | `() => void` | — | Aborts generation; with `generating`, the button becomes "Stop". |
| `generating` | `boolean` | `false` | A turn is being generated: swaps send for stop and refuses to send. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Labels. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `actions` | `ReactNode` | — | Before the button. |
| `footer` | `ReactNode` | — | Under the field. |
| `maxRows` | `number` | `8` | Largest height in lines. |
| `onError` | `(error: unknown) => void` | — | Rejection of `onSend`. |
| `disabled` | `boolean` | `false` | Disables field and button. |
| `ref` | `Ref<AIChatComposerHandle>` | — | `focus()`, `setValue()`, `getValue()`. |

On web, `Escape` also stops generation; on native that only applies when running on web.

`AIChatTurn` — one turn: header (avatar, role, model, time), attachments, reasoning, body,
dots, error and actions.

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `message` | `AIChatMessage` | — | The turn. |
| `locale` | `TempestLocale` | the `I18nProvider` language, else `'pt-BR'` | Labels. English for `en`/`en-*`, pt-BR otherwise; skips the catalog keys. |
| `canRegenerate` | `boolean` | `false` | Shows "Regenerate" (use only on the newest assistant turn). |
| `onRegenerate` | `(message: AIChatMessage) => void` | — | Regenerate action. |
| `onFeedback` | `(message: AIChatMessage, vote: AIChatVote) => void` | — | Enables 👍/👎. |
| `onEditSubmit` | `(message: AIChatMessage, text: string) => void \| Promise<void>` | — | Enables "Edit" on a user turn. |
| `onEditError` | `(error: unknown) => void` | — | Rejection of `onEditSubmit`. |
| `onRetry` | `(message: AIChatMessage) => void` | — | "Try again" when there is an `error`. |
| `renderAvatar` | `(message: AIChatMessage) => ReactNode` | — | Avatar in the header. |
| `renderContent` | `(message: AIChatMessage) => ReactNode` | — | Replaces the body. |
| `vote` | `AIChatVote` | — | Vote shown as selected; omit to keep it local. |
| `defaultReasoningOpen` | `boolean` | `false` | Reasoning starts expanded. |
| `showLineNumbers` | `boolean` | — | Accepted for parity; ignored. |

## `AIChat` helper functions

The rules `AIChat` uses internally are exported, so you can build a conversation list, an
indicator or your own layout with the same behaviour:

```tsx
import { View } from 'react-native';
import {
  aiChatStrings,
  isGenerating,
  roleLabel,
  tailSignature,
  ThemedText,
  turnTime,
  visibleTurns,
  type AIChatMessage,
} from 'tempest-react-native-sdk/ui';

export function TranscriptSummary({ messages }: { messages: AIChatMessage[] }) {
  const strings = aiChatStrings('en');
  const turns = visibleTurns({ messages, showSystem: false });
  const last = turns[turns.length - 1];
  const followKey = tailSignature(messages);

  return (
    <View key={followKey}>
      <ThemedText type="small">
        {isGenerating(messages) ? strings.generating : `${turns.length} turns`}
      </ThemedText>
      {last ? (
        <ThemedText type="small">
          {`${roleLabel(last.role, strings)} · ${last.createdAt ? turnTime(last.createdAt, 'en') : ''}`}
        </ThemedText>
      ) : null}
    </View>
  );
}
```

| Function | Returns | What it does |
| --- | --- | --- |
| `visibleTurns({ messages, showSystem? })` | `AIChatMessage[]` | Drops `system` turns unless `showSystem` is `true`. |
| `isGenerating(messages)` | `boolean` | Whether any turn is still `streaming`. |
| `lastAssistantId(messages)` | `string \| null` | Id of the newest assistant turn — the only one that gets "Regenerate". |
| `tailSignature(messages)` | `string` | Changes whenever the tail of the conversation grows, even when the app mutates the last turn in place. Good as an effect dependency to "follow the stream". |
| `aiChatStrings(locale)` | `AIChatStrings` | Label table (`send`, `stop`, `thinking`, `generating`…) for the locale. |
| `roleLabel(role, strings)` | `string` | "You", "Assistant" or "System". |
| `turnTime(timestamp, locale?)` | `string` | `HH:MM` time in the locale (`'pt-BR'` by default). |

`DEFAULT_GROUP_WINDOW_MS` (`300000`, 5 minutes) is the default of `Chat`'s `groupWindowMs`.

## Recap

- `Chat` is for people; `AIChat` is for a model. Different message types, both
  controlled: you keep the list and react to intent.
- Wrap the screen in `KeyboardAvoidingView`. The composer clears only when `onSend`
  resolves; errors go to `onSendError`/`onError`.
- On native, message actions open on long press or `⋮`, and `Enter` sends only on web.
- `ChatMessage` carries attachments, a quote, reactions, a receipt, edit and delete
  flags; `resolveReceiptState` and `receiptLabel` give the ticks and the sentence.
- `useAIChatStream` (from `/hooks`) wires `AIChat` to any stream; without it, use
  `pending`, `streaming` and `error`.
- Markdown in answers goes through `renderContent` with the `/ui` `Markdown`.

To fetch messages from the server and keep the cache, see
[Data with /http and /query](../tutorial/data.md).
