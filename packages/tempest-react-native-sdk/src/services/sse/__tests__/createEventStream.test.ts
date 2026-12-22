import { fetch } from 'expo/fetch';

import { createEventStream } from '../createEventStream';
import { createSseParser, type ParsedSseEvent } from '../parseSse';
import { createTicketEventStream, isRetriableTicketError } from '../ticketEventStream';

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));

const fetchMock = fetch as unknown as jest.Mock;
const encoder = new TextEncoder();

type Stream = {
  push: (text: string) => void;
  end: () => void;
  response: { ok: boolean; status: number; body: { getReader: () => unknown } };
};

function openStream(status = 200): Stream {
  const queue: ({ done: boolean; value?: Uint8Array })[] = [];
  const waiting: ((item: { done: boolean; value?: Uint8Array }) => void)[] = [];
  const deliver = (item: { done: boolean; value?: Uint8Array }): void => {
    const next = waiting.shift();
    if (next) next(item);
    else queue.push(item);
  };
  return {
    push: (text) => deliver({ done: false, value: encoder.encode(text) }),
    end: () => deliver({ done: true }),
    response: {
      ok: status >= 200 && status < 300,
      status,
      body: {
        getReader: () => ({
          read: () =>
            queue.length > 0
              ? Promise.resolve(queue.shift())
              : new Promise((resolve) => waiting.push(resolve)),
          cancel: () => Promise.resolve(),
        }),
      },
    },
  };
}

const flush = async (): Promise<void> => {
  for (let index = 0; index < 10; index += 1) await Promise.resolve();
};

beforeEach(() => {
  jest.useFakeTimers();
  fetchMock.mockReset();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('createSseParser', () => {
  it('handles split chunks, CRLF, comments, named events and ids', () => {
    const events: ParsedSseEvent[] = [];
    const parser = createSseParser((event) => events.push(event));
    parser.push('﻿: keep-alive\r\nevent: note\r');
    parser.push('\nid: 7\ndata: {"a"');
    parser.push(':1}\ndata: second\n\n');
    parser.push('data: plain\n\n');
    expect(events).toEqual([
      { event: 'note', data: '{"a":1}\nsecond', lastEventId: '7' },
      { event: 'message', data: 'plain', lastEventId: '7' },
    ]);
    expect(parser.lastEventId).toBe('7');
  });
});

describe('createEventStream', () => {
  it('streams JSON frames, skips heartbeats and unsubscribed events', async () => {
    const stream = openStream();
    fetchMock.mockResolvedValue(stream.response);
    const onMessage = jest.fn();
    const onOpen = jest.fn();
    const controller = createEventStream<{ n: number }>('https://x/stream', {
      onMessage,
      onOpen,
      namedEvents: ['update'],
      headers: { Authorization: 'Bearer t' },
    });
    await flush();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://x/stream',
      expect.objectContaining({
        headers: expect.objectContaining({
          Accept: 'text/event-stream',
          Authorization: 'Bearer t',
        }),
        credentials: 'same-origin',
      })
    );
    expect(controller.status).toBe('open');
    expect(onOpen).toHaveBeenCalled();
    stream.push('data: {"n":1}\n\nevent: ping\ndata: x\n\nevent: other\ndata: {}\n\n');
    stream.push('event: update\nid: 9\ndata: {"n":2}\n\n');
    await flush();
    expect(onMessage.mock.calls.map(([m]) => [m.event, m.data, m.id])).toEqual([
      ['message', { n: 1 }, undefined],
      ['update', { n: 2 }, '9'],
    ]);
    controller.close();
    expect(controller.status).toBe('closed');
  });

  it('reconnects with backoff after the body ends and sends Last-Event-ID', async () => {
    const first = openStream();
    const second = openStream();
    fetchMock.mockResolvedValueOnce(first.response).mockResolvedValueOnce(second.response);
    const onError = jest.fn();
    const controller = createEventStream('https://x/stream', { onError });
    await flush();
    first.push('id: 41\ndata: 1\n\n');
    first.end();
    await flush();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'event_stream_ended' }));
    expect(controller.status).toBe('closed');
    jest.advanceTimersByTime(1000);
    await flush();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][1].headers['Last-Event-ID']).toBe('41');
    controller.close();
  });

  it('sends the id of an id-only event as Last-Event-ID on reconnect', async () => {
    const first = openStream();
    const second = openStream();
    fetchMock.mockResolvedValueOnce(first.response).mockResolvedValueOnce(second.response);
    const onMessage = jest.fn();
    const controller = createEventStream('https://x/stream', { onMessage });
    await flush();
    first.push('id: 41\ndata: 1\n\nid: 42\n\n');
    first.end();
    await flush();
    expect(onMessage).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1000);
    await flush();
    expect(fetchMock.mock.calls[1][1].headers['Last-Event-ID']).toBe('42');
    controller.close();
  });

  it('keeps the previous id when the stream drops before the event is terminated', async () => {
    const first = openStream();
    const second = openStream();
    fetchMock.mockResolvedValueOnce(first.response).mockResolvedValueOnce(second.response);
    const onMessage = jest.fn();
    const controller = createEventStream('https://x/stream', { onMessage });
    await flush();
    first.push('id: 42\ndata: 1\n\nid: 43\ndata: x\n');
    first.end();
    await flush();
    expect(onMessage).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1000);
    await flush();
    expect(fetchMock.mock.calls[1][1].headers['Last-Event-ID']).toBe('42');
    controller.close();
  });

  it('gives up with status "error" once maxRetries is spent on HTTP errors', async () => {
    fetchMock.mockResolvedValue(openStream(500).response);
    const onError = jest.fn();
    const controller = createEventStream('https://x/stream', { maxRetries: 1, onError });
    await flush();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ status: 500 }));
    jest.advanceTimersByTime(1000);
    await flush();
    expect(controller.status).toBe('error');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('drops a frame from a previous session and reconnects', async () => {
    let key = 'ana';
    const first = openStream();
    fetchMock.mockResolvedValueOnce(first.response).mockResolvedValue(openStream().response);
    const onMessage = jest.fn();
    const controller = createEventStream('https://x/stream', {
      sessionKey: () => key,
      onMessage,
    });
    await flush();
    key = 'bia';
    first.push('data: {"secret":1}\n\n');
    await flush();
    expect(onMessage).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    controller.close();
  });

  it('stops on a URL failure that shouldRetryUrl refuses', async () => {
    const onUrlError = jest.fn();
    const controller = createEventStream(() => Promise.reject(new Error('401')), {
      onUrlError,
      shouldRetryUrl: () => false,
    });
    await flush();
    expect(onUrlError).toHaveBeenCalled();
    expect(controller.status).toBe('error');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('falls back to text() when the response has no readable body', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      body: null,
      text: () => Promise.resolve('data: {"n":5}\n\n'),
    });
    fetchMock.mockResolvedValue(openStream().response);
    const onMessage = jest.fn();
    const controller = createEventStream('https://x/stream', { onMessage });
    await flush();
    expect(onMessage.mock.calls[0][0].data).toEqual({ n: 5 });
    controller.close();
  });
});

describe('createTicketEventStream', () => {
  it('asks a fresh ticket and opens the stream with it', async () => {
    fetchMock.mockResolvedValue(openStream().response);
    const post = jest.fn().mockResolvedValue({ ticket: 'abc', expires_in: 30 });
    const controller = createTicketEventStream({
      client: { post },
      baseURL: 'https://api.test',
    });
    await flush();
    expect(post).toHaveBeenCalledWith('/sse/ticket');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/sse/stream?ticket=abc');
    controller.close();
  });

  it('classifies ticket failures', () => {
    expect(isRetriableTicketError({ status: 503 })).toBe(true);
    expect(isRetriableTicketError({ status: 429 })).toBe(true);
    expect(isRetriableTicketError({ isNetworkError: true })).toBe(true);
    expect(isRetriableTicketError({ status: 401 })).toBe(false);
    expect(isRetriableTicketError(new Error('x'))).toBe(false);
  });

  it('treats a raw fetch TypeError (network failure) as retriable', () => {
    expect(isRetriableTicketError(new TypeError('Network request failed'))).toBe(true);
  });

  it('reconnects after the ticket request fails on the network', async () => {
    fetchMock.mockResolvedValue(openStream().response);
    const post = jest
      .fn()
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValue({ ticket: 'abc', expires_in: 30 });
    const controller = createTicketEventStream({
      client: { post },
      baseURL: 'https://api.test',
      initialBackoff: 10,
    });
    await flush();
    expect(controller.status).toBe('closed');
    jest.advanceTimersByTime(10);
    await flush();
    expect(post).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    controller.close();
  });

  it('stops at error when the ticket response has no ticket', async () => {
    const post = jest.fn().mockResolvedValue({ expires_in: 30 });
    const controller = createTicketEventStream({
      client: { post },
      baseURL: 'https://api.test',
    });
    await flush();
    expect(controller.status).toBe('error');
    expect(post).toHaveBeenCalledTimes(1);
  });
});
