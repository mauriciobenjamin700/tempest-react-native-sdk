/** Scriptable `XMLHttpRequest` stand-in for the upload tests. */
export class FakeXhr {
  static last: FakeXhr | undefined;
  method = '';
  url = '';
  withCredentials = false;
  headers: Record<string, string> = {};
  body: unknown;
  status = 0;
  responseText = '';
  responseURL = '';
  responseHeaders: Record<string, string> = {};
  upload: { onprogress?: (event: { loaded: number; total: number; lengthComputable: boolean }) => void } = {};
  onload?: () => void;
  onerror?: () => void;
  onabort?: () => void;

  constructor() {
    FakeXhr.last = this;
  }

  open(method: string, url: string): void {
    this.method = method;
    this.url = url;
  }

  setRequestHeader(name: string, value: string): void {
    this.headers[name] = value;
  }

  getResponseHeader(name: string): string | null {
    return this.responseHeaders[name.toLowerCase()] ?? null;
  }

  send(body: unknown): void {
    this.body = body;
  }

  abort(): void {
    this.onabort?.();
  }

  respond(status: number, text: string, headers: Record<string, string> = {}, responseURL = this.url): void {
    this.status = status;
    this.responseText = text;
    this.responseHeaders = headers;
    this.responseURL = responseURL;
    this.onload?.();
  }
}

/**
 * Swaps the global `XMLHttpRequest` for {@link FakeXhr}.
 *
 * @returns Restores the original.
 */
export function installFakeXhr(): () => void {
  const original = globalThis.XMLHttpRequest;
  (globalThis as { XMLHttpRequest: unknown }).XMLHttpRequest = FakeXhr;
  return () => {
    (globalThis as { XMLHttpRequest: unknown }).XMLHttpRequest = original;
    FakeXhr.last = undefined;
  };
}
