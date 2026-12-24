import { createApiClient } from '../apiClient';
import { buildApiError, TempestApiError } from '../errors';

describe('TempestApiError — retryAfter (#93)', () => {
  it('keeps the retryAfter parsed by buildApiError', () => {
    const error = new TempestApiError(
      buildApiError(429, { detail: 'slow down' }, new Headers({ 'Retry-After': '7' })),
    );

    expect(error.retryAfter).toBe(7);
  });

  it('lets the client retry wait for the server Retry-After hint', async () => {
    const delays: number[] = [];
    let calls = 0;
    const fetcher = jest.fn(async () => {
      calls += 1;
      if (calls === 1) {
        return new Response(JSON.stringify({ detail: 'slow down' }), {
          status: 429,
          headers: { 'content-type': 'application/json', 'Retry-After': '0' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const api = createApiClient({
      baseURL: 'https://api.example.com',
      fetcher,
      retry: { retries: 2, initialDelay: 5000, onRetry: ({ delay }) => delays.push(delay) },
    });

    await expect(api.get('/items')).resolves.toEqual({ ok: true });
    expect(delays).toEqual([0]);
  });
});
