import { setDevBuild } from '../../utils/devMode';

import { csrfHeaders, DEFAULT_CSRF_HEADER_NAME } from '../csrf';
import { isTrustedCredentialTarget } from '../credentialScope';

describe('isTrustedCredentialTarget', () => {
  test('allows the reference origin and trusted origins only', () => {
    expect(isTrustedCredentialTarget('https://api.acme.com/me', 'https://api.acme.com/v1')).toBe(true);
    expect(isTrustedCredentialTarget('https://cdn.other/u/1', 'https://api.acme.com')).toBe(false);
    expect(isTrustedCredentialTarget('https://cdn.other/u/1', 'https://api.acme.com', ['https://cdn.other'])).toBe(true);
    expect(isTrustedCredentialTarget('http://api.acme.com/me', 'https://api.acme.com')).toBe(false);
  });

  test('allows a relative target without a page and refuses opaque or broken ones', () => {
    expect(isTrustedCredentialTarget('/files', 'https://api.acme.com')).toBe(true);
    expect(isTrustedCredentialTarget('data:text/plain,x', 'https://api.acme.com')).toBe(false);
    expect(isTrustedCredentialTarget('http://[broken', 'https://api.acme.com')).toBe(false);
  });
});

describe('csrfHeaders', () => {
  const base = { url: 'https://api.acme.com/x', reference: 'https://api.acme.com' };
  beforeEach(() => setDevBuild(false));
  afterAll(() => setDevBuild(undefined));

  test('sends the getToken value on unsafe methods to the scoped origin', () => {
    const csrf = { getToken: () => 'tok' };
    expect(csrfHeaders({ ...base, method: 'post', csrf })).toEqual({ [DEFAULT_CSRF_HEADER_NAME]: 'tok' });
    expect(csrfHeaders({ ...base, method: 'GET', csrf })).toEqual({});
    expect(csrfHeaders({ ...base, method: 'POST', csrf: false })).toEqual({});
    expect(csrfHeaders({ ...base, url: 'https://evil.com/x', method: 'POST', csrf })).toEqual({});
    expect(csrfHeaders({ ...base, method: 'POST', csrf, headers: { 'x-csrf-token': 'mine' } })).toEqual({});
    expect(csrfHeaders({ ...base, method: 'POST', csrf: { getToken: () => 't', headerName: 'X-XSRF' } })).toEqual({ 'X-XSRF': 't' });
  });

  test('reads the cookie when there is a document, and warns once when it is missing', () => {
    const doc = { cookie: 'a=1; csrf_token=abc%20d' };
    (globalThis as { document?: unknown }).document = doc;
    try {
      expect(csrfHeaders({ ...base, method: 'PUT', csrf: true })).toEqual({ 'X-CSRF-Token': 'abc d' });
      doc.cookie = '';
      setDevBuild(true);
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      expect(csrfHeaders({ ...base, method: 'PUT', csrf: true })).toEqual({});
      csrfHeaders({ ...base, method: 'PUT', csrf: true });
      expect(warn).toHaveBeenCalledTimes(1);
      warn.mockRestore();
    } finally {
      delete (globalThis as { document?: unknown }).document;
    }
  });
});
