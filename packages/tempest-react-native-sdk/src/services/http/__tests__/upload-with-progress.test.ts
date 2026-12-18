import { SessionSupersededError, TempestApiError } from '../errors';
import { uploadWithProgress } from '../uploadWithProgress';
import { FakeXhr, installFakeXhr } from '../testing/fakeXhr';

const API = 'https://api.acme.com';
let restore: () => void;

beforeEach(() => {
  restore = installFakeXhr();
});
afterEach(() => restore());

const xhr = (): FakeXhr => FakeXhr.last as FakeXhr;

describe('uploadWithProgress', () => {
  test('sends auth, request id and body, reports progress and parses JSON', async () => {
    const onProgress = jest.fn();
    const body = new FormData();
    const result = uploadWithProgress<{ id: number }>({
      url: `${API}/files`,
      body,
      getToken: () => 'tok',
      credentialOrigin: API,
      requestId: () => 'req-1',
      onProgress,
    });
    expect(xhr().method).toBe('POST');
    expect(xhr().headers).toEqual({ Authorization: 'Bearer tok', 'X-Request-ID': 'req-1' });
    expect(xhr().body).toBe(body);
    xhr().upload.onprogress?.({ loaded: 5, total: 10, lengthComputable: true });
    expect(onProgress).toHaveBeenCalledWith({ loaded: 5, total: 10, fraction: 0.5, lengthComputable: true });
    xhr().respond(201, '{"id":7}', { 'content-type': 'application/json' });
    await expect(result).resolves.toEqual({ id: 7 });
  });

  test('withholds the token from another origin and rejects non-2xx with TempestApiError', async () => {
    const result = uploadWithProgress({ url: 'https://cdn.other/u', body: new FormData(), getToken: () => 'tok', credentialOrigin: API, onProgress: jest.fn() });
    expect(xhr().headers.Authorization).toBeUndefined();
    xhr().respond(422, '{"detail":"Arquivo inválido","code":"BAD_FILE"}');
    await expect(result).rejects.toMatchObject({ status: 422, code: 'BAD_FILE', detail: 'Arquivo inválido' });
  });

  test('refuses an answer that landed on another origin', async () => {
    const result = uploadWithProgress({ url: `${API}/files`, body: new FormData(), onProgress: jest.fn() });
    xhr().respond(200, 'ok', {}, 'https://evil.com/x');
    await expect(result).rejects.toMatchObject({ code: 'REDIRECT_REFUSED' });
  });

  test('rejects with AbortError and with a status 0 network error', async () => {
    const controller = new AbortController();
    const aborted = uploadWithProgress({ url: `${API}/a`, body: new FormData(), signal: controller.signal });
    controller.abort();
    await expect(aborted).rejects.toMatchObject({ name: 'AbortError' });
    const failed = uploadWithProgress({ url: `${API}/a`, body: new FormData() });
    xhr().onerror?.();
    await expect(failed).rejects.toBeInstanceOf(TempestApiError);
  });

  test('rejects with SessionSupersededError when the session changed', async () => {
    let session = 'a';
    const result = uploadWithProgress({ url: `${API}/a`, body: new FormData(), getToken: () => 't', sessionKey: () => session, credentialOrigin: API });
    session = 'b';
    xhr().respond(200, '');
    await expect(result).rejects.toBeInstanceOf(SessionSupersededError);
  });

  test('a fixed header without onProgress goes over fetch and refuses redirects', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ type: 'basic', redirected: true, status: 200, text: async () => '', headers: new Headers() });
    const original = globalThis.fetch;
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    try {
      const result = uploadWithProgress({ url: `${API}/a`, body: new FormData(), headers: { 'X-Api-Key': 'k' } });
      await expect(result).rejects.toMatchObject({ code: 'REDIRECT_REFUSED' });
      expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: 'manual', headers: { 'X-Api-Key': 'k' } });
      expect(FakeXhr.last).toBeUndefined();
    } finally {
      globalThis.fetch = original;
    }
  });
});
