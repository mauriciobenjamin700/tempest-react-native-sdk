import { resolveUploadPart } from '../uploadPart';

describe('resolveUploadPart', () => {
  it('keeps the name and type a picked file already has', () => {
    expect(
      resolveUploadPart({ uri: 'file:///a.pdf', name: 'a.pdf', mimeType: 'application/pdf' }, 0)
    ).toEqual({ name: 'a.pdf', type: 'application/pdf' });
  });

  it('names a recording from its uri and keeps its type', () => {
    expect(
      resolveUploadPart({ uri: 'file:///cache/Audio/rec-123.m4a', mimeType: 'audio/mp4' }, 0)
    ).toEqual({ name: 'rec-123.m4a', type: 'audio/mp4' });
  });

  it('names a photo and infers its type from the extension', () => {
    expect(resolveUploadPart({ uri: 'file:///cache/Camera/ABC.jpg?x=1' }, 0)).toEqual({
      name: 'ABC.jpg',
      type: 'image/jpeg',
    });
  });

  it('adds the extension of the type when the uri has none', () => {
    expect(resolveUploadPart({ uri: 'content://media/external/images/42', mimeType: 'image/png' }, 0)).toEqual({
      name: '42.png',
      type: 'image/png',
    });
  });

  it('falls back to a numbered name for blob and data uris', () => {
    expect(resolveUploadPart({ uri: 'blob:http://localhost/1f2e', mimeType: 'audio/webm' }, 2)).toEqual({
      name: 'upload-3.webm',
      type: 'audio/webm',
    });
    expect(resolveUploadPart({ uri: 'data:image/jpeg;base64,AAAA' }, 0)).toEqual({
      name: 'upload-1.jpg',
      type: 'image/jpeg',
    });
    expect(resolveUploadPart({ uri: 'file:///tmp/blob' }, 0)).toEqual({
      name: 'blob',
      type: 'application/octet-stream',
    });
  });
});
