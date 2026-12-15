import { decodeJWT, isJWTExpired } from '../jwt';

function encode(payload: object): string {
  const base = (str: string): string =>
    btoa(str).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  const header = base(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base(JSON.stringify(payload));
  return `${header}.${body}.signature`;
}

describe('decodeJWT', () => {
  it('decodes header + payload', () => {
    const token = encode({ sub: 'u1', exp: 9999999999 });
    const decoded = decodeJWT(token);
    expect(decoded.payload.sub).toBe('u1');
    expect(decoded.signature).toBe('signature');
  });

  it('throws on bad shape', () => {
    expect(() => decodeJWT('nope')).toThrow();
  });
});

describe('isJWTExpired', () => {
  it('returns true when exp is in the past', () => {
    const token = encode({ exp: 1 });
    expect(isJWTExpired(token)).toBe(true);
  });

  it('returns false when exp is far in the future', () => {
    const token = encode({ exp: 9999999999 });
    expect(isJWTExpired(token)).toBe(false);
  });

  it('respects leeway', () => {
    const exp = Math.floor(Date.now() / 1000) + 10;
    const token = encode({ exp });
    expect(isJWTExpired(token, 0)).toBe(false);
    expect(isJWTExpired(token, 30)).toBe(true);
  });
});

describe('isJWTExpired — payload without exp', () => {
  it('treats a token with no exp as expired', () => {
    const payload = btoa(JSON.stringify({ sub: 'u1' }));
    expect(isJWTExpired(`header.${payload}.sig`)).toBe(true);
  });
});

describe('jwt — decoding where the browser helpers are missing', () => {
  it('treats a non-numeric exp as expired', () => {
    const payload = btoa(JSON.stringify({ sub: 'u1', exp: '2026-01-01' }));
    expect(isJWTExpired(`header.${payload}.sig`)).toBe(true);
  });

  it('decodes base64url without atob, keeping UTF-8 claims intact', () => {
    const base = (value: object): string =>
      btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    const token = `${base({ alg: 'HS256', typ: 'JWT' })}.${base({ sub: 'u1', role: 'admin' })}.sig`;
    const original = globalThis.atob;
    Object.assign(globalThis, { atob: undefined });
    try {
      const { payload: decoded } = decodeJWT(token);
      expect(decoded).toMatchObject({ sub: 'u1', role: 'admin' });
    } finally {
      Object.assign(globalThis, { atob: original });
    }
  });

  it('decodes non-ASCII claims as UTF-8', () => {
    const encode = (value: object): string =>
      btoa(
        encodeURIComponent(JSON.stringify(value)).replace(/%([0-9A-F]{2})/g, (_match, hex: string) =>
          String.fromCharCode(parseInt(hex, 16))
        )
      ).replace(/=+$/, '');
    const utf8 = encode({ name: 'João' });
    const header = encode({ alg: 'none' });
    expect(decodeJWT(`${header}.${utf8}.sig`).payload).toMatchObject({ name: 'João' });
  });
});
