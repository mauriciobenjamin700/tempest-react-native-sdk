import { uploadPresignedPost } from '../presignedPost';
import { FakeXhr, installFakeXhr } from '../testing/fakeXhr';

let restore: () => void;
beforeEach(() => {
  restore = installFakeXhr();
});
afterEach(() => restore());

const post = { url: 'https://bucket.s3/x', fields: { key: 'a/b.jpg', policy: 'p' }, max_bytes: 100 };

describe('uploadPresignedPost', () => {
  test('refuses a file over max_bytes before sending', async () => {
    await expect(uploadPresignedPost(post, { uri: 'file:///a.jpg', size: 101 })).rejects.toMatchObject({
      status: 413,
      code: 'FILE_TOO_LARGE',
      detail: 'Arquivo de 101 bytes excede o limite de 100 bytes.',
    });
    expect(FakeXhr.last).toBeUndefined();
  });

  test('posts the fields then a native file part, with no credential headers', async () => {
    const append = jest.spyOn(FormData.prototype, 'append');
    const done = uploadPresignedPost(post, { uri: 'file:///tmp/foto.jpg', type: 'image/jpeg', size: 10 });
    const xhr = FakeXhr.last as FakeXhr;
    expect(xhr.headers).toEqual({});
    expect(append.mock.calls.map((call) => call[0])).toEqual(['key', 'policy', 'file']);
    expect(append.mock.calls[2][1]).toEqual({ uri: 'file:///tmp/foto.jpg', name: 'foto.jpg', type: 'image/jpeg' });
    append.mockRestore();
    xhr.respond(204, '');
    await expect(done).resolves.toBeUndefined();
  });

  test('normalizes S3 XML errors', async () => {
    const done = uploadPresignedPost(post, { uri: 'file:///a' });
    (FakeXhr.last as FakeXhr).respond(403, '<Error><Code>AccessDenied</Code><Message>Policy expired</Message><RequestId>r1</RequestId></Error>');
    await expect(done).rejects.toMatchObject({ status: 403, code: 'SIGNED_URL_EXPIRED', requestId: 'r1' });
    const big = uploadPresignedPost(post, { uri: 'file:///a' });
    (FakeXhr.last as FakeXhr).respond(400, '<Error><Code>EntityTooLarge</Code></Error>');
    await expect(big).rejects.toMatchObject({ status: 413, code: 'FILE_TOO_LARGE' });
  });
});
