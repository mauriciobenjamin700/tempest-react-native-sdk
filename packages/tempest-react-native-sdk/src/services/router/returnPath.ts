const SMUGGLING_CHARACTERS = /[\u0000-\u001F\u007F\\]/;

/**
 * The value as an in-app path, or `null` when it is anything else.
 *
 * Accepts only a string that starts with a single `/` and carries no control
 * character or backslash, so `https://evil.example`, `//evil.example`,
 * `/\\evil.example` and `javascript:alert(1)` are all refused. Same contract as
 * the web SDK's check, written without `new URL()` because React Native's URL
 * implementation does not compute `origin`; a path that starts with one `/` and
 * holds none of those characters is exactly one that stays on the same origin.
 *
 * @param value Whatever was found in the `from` search parameter.
 * @returns The path as given, or `null`.
 */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/')) return null;
  if (value.startsWith('//') || SMUGGLING_CHARACTERS.test(value)) return null;
  return value;
}

/**
 * Rebuild the current location as `pathname?query`, keeping only the search
 * parameters that are not dynamic route segments (those are already in the
 * pathname).
 *
 * @param pathname From `usePathname()`.
 * @param segments From `useSegments()`, e.g. `['user', '[id]']`.
 * @param params From `useGlobalSearchParams()`.
 * @returns The location to send back to after signing in.
 */
export function currentLocation(
  pathname: string,
  segments: readonly string[],
  params: Readonly<Record<string, string | string[] | undefined>>
): string {
  const dynamic = new Set(
    segments
      .map((segment) => /^\[(?:\.\.\.)?([^\]]+)\]$/.exec(segment)?.[1])
      .filter((name): name is string => name !== undefined)
  );
  const query = Object.entries(params)
    .filter(([name, value]) => !dynamic.has(name) && value !== undefined)
    .flatMap(([name, value]) => (Array.isArray(value) ? value : [value as string]).map((v) => [name, v]))
    .map(([name, v]) => `${encodeURIComponent(name)}=${encodeURIComponent(v)}`)
    .join('&');
  return query ? `${pathname}?${query}` : pathname;
}
