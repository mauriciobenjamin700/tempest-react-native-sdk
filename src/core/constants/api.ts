export interface HttpClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

export const DEFAULT_HTTP_TIMEOUT_MS = 15_000;
