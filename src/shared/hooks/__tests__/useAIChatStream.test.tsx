import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useAIChatStream, type AIChatStreamRequest } from '../useAIChatStream';

async function* words(...parts: string[]) {
  for (const part of parts) {
    await Promise.resolve();
    yield part;
  }
}

describe('useAIChatStream', () => {
  test('streams an async iterator into an assistant turn', async () => {
    const stream = jest.fn((_request: AIChatStreamRequest) => words('Olá', ', ', 'mundo'));
    const { result } = await renderHook(() => useAIChatStream({ stream, model: 'tiny' }));
    await act(async () => {
      await result.current.onSend('oi');
    });
    const [user, assistant] = result.current.messages;
    expect(user).toMatchObject({ role: 'user', content: 'oi' });
    expect(assistant).toMatchObject({ role: 'assistant', content: 'Olá, mundo', streaming: false, model: 'tiny' });
    expect(stream.mock.calls[0][0]).toMatchObject({ prompt: 'oi' });
  });

  test('accepts the callback form with reasoning deltas', async () => {
    const stream = async ({ emit }: AIChatStreamRequest) => {
      emit({ reasoning: 'pensando' });
      emit('4');
    };
    const { result } = await renderHook(() => useAIChatStream({ stream }));
    await act(async () => {
      await result.current.onSend('2+2');
    });
    expect(result.current.messages[1]).toMatchObject({ content: '4', reasoning: 'pensando' });
  });

  test('stop aborts the signal and keeps what streamed', async () => {
    let signal: AbortSignal | undefined;
    let release: () => void = () => undefined;
    const stream = async function* (request: AIChatStreamRequest) {
      signal = request.signal;
      yield 'parcial';
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      yield ' nunca';
    };
    const { result } = await renderHook(() => useAIChatStream({ stream }));
    let sending: Promise<void> = Promise.resolve();
    await act(async () => {
      sending = result.current.onSend('oi');
    });
    await waitFor(() => expect(result.current.messages[1].content).toBe('parcial'));
    expect(result.current.generating).toBe(true);
    await act(async () => {
      result.current.onStop();
      release();
      await sending;
    });
    expect(signal?.aborted).toBe(true);
    expect(result.current.messages[1]).toMatchObject({ content: 'parcial', streaming: false });
    expect(result.current.generating).toBe(false);
  });

  test('records errors and regenerates from the same question', async () => {
    const onError = jest.fn();
    const stream = jest
      .fn()
      .mockImplementationOnce(() => Promise.reject(new Error('rate limit')))
      .mockImplementationOnce(() => words('ok'));
    const { result } = await renderHook(() => useAIChatStream({ stream, onError }));
    await act(async () => {
      await result.current.onSend('oi');
    });
    expect(result.current.messages[1]).toMatchObject({ error: 'rate limit', streaming: false });
    expect(onError).toHaveBeenCalledTimes(1);
    await act(async () => {
      result.current.onRetry(result.current.messages[1]);
    });
    await waitFor(() => expect(result.current.messages[1]).toMatchObject({ content: 'ok', streaming: false }));
    expect(result.current.messages).toHaveLength(2);
    expect(stream.mock.calls[1][0].prompt).toBe('oi');
  });

  test('editing a user turn drops what followed and asks again', async () => {
    const stream = jest.fn(({ prompt }: AIChatStreamRequest) => words(`re: ${prompt}`));
    const { result } = await renderHook(() => useAIChatStream({ stream }));
    await act(async () => {
      await result.current.onSend('um');
    });
    await act(async () => {
      await result.current.onEditSubmit(result.current.messages[0], 'dois');
    });
    expect(result.current.messages.map((m) => m.content)).toEqual(['dois', 're: dois']);
  });
});
