/** One request the fake tus server received. */
export interface TusCall {
  method: string;
  url: string;
  headers: Record<string, string>;
  bodySize: number;
}

/** What a handler answers. */
export interface TusReply {
  status: number;
  headers?: Record<string, string>;
  text?: string;
}

/**
 * Installs an `XMLHttpRequest` that answers through `handler` on the next
 * tick, recording every call. Used by the resumable upload tests.
 *
 * @param handler - Answers each call.
 * @returns The calls and a restore function.
 */
export function installFakeTusServer(handler: (call: TusCall) => TusReply | Promise<TusReply>): {
  calls: TusCall[];
  restore: () => void;
} {
  const calls: TusCall[] = [];
  const original = globalThis.XMLHttpRequest;
  class Xhr {
    method = '';
    url = '';
    withCredentials = false;
    status = 0;
    responseText = '';
    headers: Record<string, string> = {};
    replyHeaders: Record<string, string> = {};
    upload: { onprogress?: (event: { loaded: number }) => void } = {};
    aborted = false;
    onload?: () => void;
    onerror?: () => void;
    onabort?: () => void;
    open(method: string, url: string): void {
      this.method = method;
      this.url = url;
    }
    setRequestHeader(name: string, value: string): void {
      this.headers[name] = value;
    }
    getResponseHeader(name: string): string | null {
      const found = Object.entries(this.replyHeaders).find(([key]) => key.toLowerCase() === name.toLowerCase());
      return found ? found[1] : null;
    }
    abort(): void {
      this.aborted = true;
      this.onabort?.();
    }
    send(body: Blob | null): void {
      const call = { method: this.method, url: this.url, headers: this.headers, bodySize: body?.size ?? 0 };
      calls.push(call);
      setTimeout(async () => {
        if (this.aborted) return;
        if (body) this.upload.onprogress?.({ loaded: body.size });
        const reply = await handler(call);
        if (this.aborted) return;
        this.status = reply.status;
        this.replyHeaders = reply.headers ?? {};
        this.responseText = reply.text ?? '';
        this.onload?.();
      }, 0);
    }
  }
  (globalThis as { XMLHttpRequest: unknown }).XMLHttpRequest = Xhr;
  return {
    calls,
    restore: () => {
      (globalThis as { XMLHttpRequest: unknown }).XMLHttpRequest = original;
    },
  };
}
