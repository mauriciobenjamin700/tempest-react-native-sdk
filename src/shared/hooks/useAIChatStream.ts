import { useEffect, useRef, useState } from 'react';

import type { AIChatMessage } from '@/shared/components/ui/AIChat/aiChatTurns';

/**
 * One piece of a streamed answer: a text delta, or deltas for the answer and
 * the reasoning. Deltas are appended, never replaced.
 */
export type AIChatStreamChunk = string | { content?: string; reasoning?: string };

/** What the app's stream source receives for each generation. */
export interface AIChatStreamRequest {
  /** The prompt being answered. */
  prompt: string;
  /** The transcript up to and including the user turn being answered. */
  messages: readonly AIChatMessage[];
  /** Aborted by `stop()`; forward it to `fetch`/your SDK to cancel the request. */
  signal: AbortSignal;
  /** Callback alternative to returning an iterator: push chunks as they arrive. */
  emit: (chunk: AIChatStreamChunk) => void;
}

/**
 * Produces an answer: return an `AsyncIterable` of chunks (an async
 * generator, an SSE reader), or push chunks through `request.emit` and resolve
 * when done. No network library is assumed.
 */
export type AIChatStreamSource = (
  request: AIChatStreamRequest
) => AsyncIterable<AIChatStreamChunk> | Promise<AsyncIterable<AIChatStreamChunk> | void> | void;

/** Options of {@link useAIChatStream}. */
export interface UseAIChatStreamOptions {
  /** Where answers come from. */
  stream: AIChatStreamSource;
  /** Transcript to start from. */
  initialMessages?: readonly AIChatMessage[];
  /** Model name stamped on assistant turns. */
  model?: string;
  /** Called with every error a stream throws (aborts excluded). */
  onError?: (error: unknown) => void;
}

/** What {@link useAIChatStream} returns; every callback matches an `AIChat` prop. */
export interface UseAIChatStreamResult {
  messages: readonly AIChatMessage[];
  /**
   * Ask a new question. Resolves as soon as the user turn and the empty
   * assistant turn are committed, not when the answer ends, so a composer that
   * awaits it clears right away; the stream outcome lands in `messages` and
   * `onError`.
   */
  onSend: (text: string) => Promise<void>;
  /** Abort the turn in flight; what streamed so far is kept. */
  onStop: () => void;
  /** Re-ask the question behind an assistant turn, dropping it and what followed. */
  onRegenerate: (message: AIChatMessage) => void;
  /** Same as `onRegenerate`, for a turn that carries an `error`. */
  onRetry: (message: AIChatMessage) => void;
  /**
   * Replace a user turn's text, drop what followed and ask again. Resolves on
   * commit, like `onSend`, so the inline editor closes right away.
   */
  onEditSubmit: (message: AIChatMessage, text: string) => Promise<void>;
  /** Whether a turn is streaming. */
  generating: boolean;
  /** Replace the transcript (load a saved conversation, clear it). */
  setMessages: (messages: readonly AIChatMessage[]) => void;
}

let sequence = 0;

function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

function isAbort(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError';
}

/**
 * Drives `AIChat` from any streaming source — an async iterator or a chunk
 * callback — with no network SDK dependency. Not in the web SDK (where the app
 * owns the transport); added here because React Native has no `EventSource`
 * and every app ended up writing this state machine.
 *
 * The turn in flight is aborted when the component unmounts, and chunks a
 * callback source emits after it resolved (or after `stop()`) are ignored.
 *
 * @example
 * const chat = useAIChatStream({
 *   stream: async function* ({ prompt, signal }) {
 *     for await (const delta of myModel.stream(prompt, { signal })) yield delta;
 *   },
 * });
 * <AIChat
 *   messages={chat.messages}
 *   onSend={chat.onSend}
 *   onStop={chat.onStop}
 *   onRegenerate={chat.onRegenerate}
 *   onRetry={chat.onRetry}
 *   onEditSubmit={chat.onEditSubmit}
 * />
 */
export function useAIChatStream({
  stream,
  initialMessages = [],
  model,
  onError,
}: UseAIChatStreamOptions): UseAIChatStreamResult {
  const [messages, setMessagesState] = useState<readonly AIChatMessage[]>(initialMessages);
  const latest = useRef<readonly AIChatMessage[]>(initialMessages);
  const controller = useRef<AbortController | null>(null);

  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  const commit = (next: readonly AIChatMessage[]): void => {
    latest.current = next;
    if (mounted.current) setMessagesState(next);
  };

  const patch = (id: string, update: (message: AIChatMessage) => AIChatMessage): void => {
    commit(latest.current.map((message) => (message.id === id ? update(message) : message)));
  };

  const run = async (
    abort: AbortController,
    id: string,
    history: readonly AIChatMessage[],
    prompt: string
  ): Promise<void> => {
    let done = false;
    const apply = (chunk: AIChatStreamChunk): void => {
      if (done || abort.signal.aborted) return;
      const delta = typeof chunk === 'string' ? { content: chunk } : chunk;
      patch(id, (message) => ({
        ...message,
        content: message.content + (delta.content ?? ''),
        reasoning: delta.reasoning ? (message.reasoning ?? '') + delta.reasoning : message.reasoning,
      }));
    };
    try {
      const source = await stream({ prompt, messages: history, signal: abort.signal, emit: apply });
      if (source) {
        for await (const chunk of source) {
          if (abort.signal.aborted) break;
          apply(chunk);
        }
      }
      done = true;
      patch(id, (message) => ({ ...message, streaming: false }));
    } catch (error) {
      done = true;
      if (abort.signal.aborted || isAbort(error)) {
        patch(id, (message) => ({ ...message, streaming: false }));
        return;
      }
      patch(id, (message) => ({
        ...message,
        streaming: false,
        error: error instanceof Error ? error.message : String(error),
      }));
      onError?.(error);
    } finally {
      done = true;
      if (controller.current === abort) controller.current = null;
    }
  };

  const generate = (history: readonly AIChatMessage[], prompt: string): Promise<void> => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    const id = nextId('assistant');
    commit([...history, { id, role: 'assistant', content: '', streaming: true, createdAt: Date.now(), model }]);
    void run(abort, id, history, prompt);
    return Promise.resolve();
  };

  const askAgain = (message: AIChatMessage): void => {
    const index = latest.current.findIndex((item) => item.id === message.id);
    const history = latest.current.slice(0, index);
    const question = [...history].reverse().find((item) => item.role === 'user');
    if (index < 0 || !question) return;
    void generate(history, question.content);
  };

  const onStop = (): void => {
    const abort = controller.current;
    if (!abort) return;
    abort.abort();
    commit(latest.current.map((message) => (message.streaming ? { ...message, streaming: false } : message)));
  };

  return {
    messages,
    generating: messages.some((message) => message.streaming === true),
    onSend: (text) => {
      const user: AIChatMessage = { id: nextId('user'), role: 'user', content: text, createdAt: Date.now() };
      return generate([...latest.current, user], text);
    },
    onStop,
    onRegenerate: askAgain,
    onRetry: askAgain,
    onEditSubmit: (message, text) => {
      const index = latest.current.findIndex((item) => item.id === message.id);
      if (index < 0) return Promise.resolve();
      return generate([...latest.current.slice(0, index), { ...message, content: text }], text);
    },
    setMessages: (next) => {
      controller.current?.abort();
      commit(next);
    },
  };
}
