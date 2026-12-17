import {
  createLocalUploadStorage,
  uploadFingerprint,
  type UploadKeyValueStore,
} from '../resumable/storage';
import { createResumableUpload } from '../resumable/createResumableUpload';
import { ResumableUploadSupersededError } from '../resumable/types';
import { ownerFingerprint } from '../resumable/transport';
import { installFakeTusServer, type TusCall, type TusReply } from '../testing/fakeTusServer';

const API = 'https://api.acme.com';
const ENDPOINT = `${API}/uploads`;

function memoryStore(initial: Record<string, string> = {}): UploadKeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => void data.set(key, value),
    removeItem: async (key) => void data.delete(key),
    getAllKeys: async () => [...data.keys()],
  };
}

function tusServer(uploadUrl = `${API}/uploads/u1`, onPatch?: (call: TusCall, offset: number) => TusReply | undefined) {
  let offset = 0;
  return installFakeTusServer((call) => {
    if (call.method === 'POST') return { status: 201, headers: { Location: uploadUrl.replace(API, '') } };
    if (call.method === 'HEAD') return { status: 200, headers: { 'Upload-Offset': String(offset) } };
    if (call.method === 'DELETE') return { status: 204 };
    const custom = onPatch?.(call, offset);
    if (custom) return custom;
    offset = Number(call.headers['Upload-Offset']) + call.bodySize;
    return { status: 204, headers: { 'Upload-Offset': String(offset) } };
  });
}

const file = new Blob(['0123456789']);
let server: ReturnType<typeof installFakeTusServer> | undefined;
afterEach(() => server?.restore());

describe('createResumableUpload', () => {
  test('creates the upload and sends every chunk with the tus headers', async () => {
    server = tusServer();
    const store = memoryStore();
    const states: string[] = [];
    const progress = jest.fn();
    const upload = createResumableUpload({
      endpoint: ENDPOINT,
      file,
      chunkSize: 4,
      metadata: { filename: 'ação.txt' },
      getToken: () => 'tok',
      getPrincipal: () => 'user-1',
      storage: createLocalUploadStorage('up:', store),
      onProgress: progress,
      onStateChange: (state) => states.push(state),
    });
    await expect(upload.start()).resolves.toEqual({ url: `${API}/uploads/u1`, size: 10 });
    const [post, ...patches] = server.calls;
    expect(post.headers).toMatchObject({ 'Tus-Resumable': '1.0.0', 'Upload-Length': '10', Authorization: 'Bearer tok' });
    expect(post.headers['Idempotency-Key']).toEqual(expect.any(String));
    expect(post.headers['Upload-Metadata']).toBe('filename YcOnw6NvLnR4dA==');
    expect(patches.map((call) => [call.method, call.headers['Upload-Offset'], call.bodySize])).toEqual([
      ['PATCH', '0', 4],
      ['PATCH', '4', 4],
      ['PATCH', '8', 2],
    ]);
    expect(states).toEqual(['creating', 'uploading', 'done']);
    expect(progress).toHaveBeenLastCalledWith({ loaded: 10, total: 10, fraction: 1, resumedFrom: 0 });
    expect(store.data.size).toBe(0);
  });

  test('resumes a record of the same principal from the server offset', async () => {
    server = installFakeTusServer((call): TusReply =>
      call.method === 'HEAD'
        ? { status: 200, headers: { 'Upload-Offset': '6' } }
        : { status: 204, headers: { 'Upload-Offset': '10' } }
    );
    const storage = createLocalUploadStorage('up:', memoryStore());
    const key = uploadFingerprint(ENDPOINT, file);
    await storage.set(key, { url: `${API}/uploads/old`, offset: 6, size: 10, idempotencyKey: 'k', updatedAt: 0, owner: ownerFingerprint('p', 7) });
    const progress = jest.fn();
    const upload = createResumableUpload({ endpoint: ENDPOINT, file, getPrincipal: () => 7, storage, onProgress: progress });
    await expect(upload.start()).resolves.toEqual({ url: `${API}/uploads/old`, size: 10 });
    expect(server.calls.map((call) => `${call.method} ${call.headers['Upload-Offset'] ?? ''}`)).toEqual(['HEAD ', 'PATCH 6']);
    expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({ resumedFrom: 6 }));
  });

  test('discards a record stamped by another principal and starts over', async () => {
    server = tusServer();
    const storage = createLocalUploadStorage('up:', memoryStore());
    await storage.set(uploadFingerprint(ENDPOINT, file), { url: `${API}/uploads/theirs`, offset: 4, size: 10, idempotencyKey: 'theirs', updatedAt: 0, owner: 'p:other' });
    const upload = createResumableUpload({ endpoint: ENDPOINT, file, getPrincipal: () => 'me', storage });
    await upload.start();
    expect(server.calls[0].method).toBe('POST');
    expect(server.calls[0].headers['Idempotency-Key']).not.toBe('theirs');
  });

  test('resyncs the offset with HEAD after a 409', async () => {
    let conflicted = false;
    server = tusServer(undefined, (call) => {
      if (!conflicted && call.headers['Upload-Offset'] === '4') {
        conflicted = true;
        return { status: 409 };
      }
      return undefined;
    });
    const upload = createResumableUpload({ endpoint: ENDPOINT, file, chunkSize: 4, storage: null, retry: { initialDelay: 0 } });
    await expect(upload.start()).resolves.toEqual(expect.objectContaining({ size: 10 }));
    expect(server.calls.map((call) => call.method)).toEqual(['POST', 'PATCH', 'PATCH', 'HEAD', 'PATCH', 'PATCH']);
  });

  test('withholds the token from a Location on another origin', async () => {
    server = installFakeTusServer((call): TusReply =>
      call.method === 'POST'
        ? { status: 201, headers: { Location: 'https://storage.other/u9' } }
        : { status: 204, headers: { 'Upload-Offset': '10' } }
    );
    const upload = createResumableUpload({ endpoint: ENDPOINT, file, getToken: () => 'tok', getPrincipal: () => 'u', storage: null });
    await upload.start();
    expect(server.calls[1].url).toBe('https://storage.other/u9');
    expect(server.calls[1].headers.Authorization).toBeUndefined();
  });

  test('pause resolves null and resume continues from the server offset', async () => {
    let upload: ReturnType<typeof createResumableUpload> | undefined;
    let paused = false;
    server = tusServer(undefined, (call) => {
      if (!paused && call.headers['Upload-Offset'] === '4') {
        paused = true;
        upload?.pause();
      }
      return undefined;
    });
    upload = createResumableUpload({ endpoint: ENDPOINT, file, chunkSize: 4, storage: createLocalUploadStorage('pz:', memoryStore()) });
    await expect(upload.start()).resolves.toBeNull();
    expect(upload.state).toBe('paused');
    await expect(upload.resume()).resolves.toEqual(expect.objectContaining({ size: 10 }));
    expect(upload.state).toBe('done');
    expect(server.calls.map((call) => `${call.method}${call.headers['Upload-Offset'] ?? ''}`)).toEqual([
      'POST',
      'PATCH0',
      'PATCH4',
      'HEAD',
      'PATCH8',
    ]);
  });

  test('clear() stops a run in flight with ResumableUploadSupersededError', async () => {
    const storage = createLocalUploadStorage('clr:', memoryStore());
    server = tusServer(undefined, (call) => {
      if (call.headers['Upload-Offset'] === '0') void storage.clear();
      return undefined;
    });
    const upload = createResumableUpload({ endpoint: ENDPOINT, file, chunkSize: 4, storage });
    await expect(upload.start()).rejects.toMatchObject({ name: 'ResumableUploadSupersededError', reason: 'cleared' });
    expect(upload.state).toBe('error');
  });

  test('a principal change mid-run rejects and forgets the record', async () => {
    let user = 'a';
    const store = memoryStore();
    server = tusServer(undefined, () => {
      user = 'b';
      return undefined;
    });
    const upload = createResumableUpload({ endpoint: ENDPOINT, file, chunkSize: 4, getPrincipal: () => user, storage: createLocalUploadStorage('p:', store) });
    await expect(upload.start()).rejects.toBeInstanceOf(ResumableUploadSupersededError);
    expect(store.data.size).toBe(0);
  });

  test('abort({ discard }) sends DELETE and forgets the record', async () => {
    let upload: ReturnType<typeof createResumableUpload> | undefined;
    const store = memoryStore();
    server = tusServer(undefined, (call) => {
      if (call.headers['Upload-Offset'] === '4') upload?.pause();
      return undefined;
    });
    upload = createResumableUpload({ endpoint: ENDPOINT, file, chunkSize: 4, storage: createLocalUploadStorage('d:', store) });
    await upload.start();
    expect(store.data.size).toBe(1);
    await upload.abort({ discard: true });
    expect(server.calls.at(-1)?.method).toBe('DELETE');
    expect(upload.state).toBe('aborted');
    expect(store.data.size).toBe(0);
  });
});

describe('createLocalUploadStorage', () => {
  test('clear() removes only upload records under the prefix', async () => {
    const store = memoryStore({ appSettings: '{"a":1}', 'tempest-upload:x': 'not json' });
    const storage = createLocalUploadStorage('tempest-upload:', store);
    await storage.set('k', { url: 'u', offset: 1, size: 2, idempotencyKey: 'i', updatedAt: 0 });
    await storage.clear();
    expect([...store.data.keys()].sort()).toEqual(['appSettings', 'tempest-upload:x']);
  });
});
