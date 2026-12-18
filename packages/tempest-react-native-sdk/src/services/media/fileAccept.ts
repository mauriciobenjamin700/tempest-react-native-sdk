/** The fields of a picked file that an `accept` list is checked against. */
export type AcceptCandidate = {
  name: string;
  mimeType?: string;
};

/**
 * Splits an HTML-style `accept` list (`".pdf,image/*"`) into lowercase tokens,
 * dropping empty ones so a trailing comma does not accept everything.
 *
 * @param accept - The `accept` list, or `undefined`.
 * @returns The non-empty tokens.
 */
export function parseAcceptTokens(accept: string | undefined): string[] {
  return (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length > 0);
}

/**
 * Whether a picked file satisfies an `accept` list. Ported from the web SDK
 * `matchesAccept`: `.ext` matches the end of the name, `type/*` the MIME
 * prefix, anything else an exact MIME type, all case-insensitive. The native
 * picker only receives MIME types, and the "browse" option of Android and iOS
 * pickers lets other files through, so every file is checked again here.
 *
 * @param file - The candidate file.
 * @param accept - The `accept` list, or `undefined` for no restriction.
 * @returns Whether the file matches at least one token.
 */
export function matchesAccept(file: AcceptCandidate, accept: string | undefined): boolean {
  const tokens = parseAcceptTokens(accept);
  if (tokens.length === 0) {
    return true;
  }
  const name = file.name.toLowerCase();
  const type = (file.mimeType ?? '').toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith('.')) {
      return name.endsWith(token);
    }
    if (token.endsWith('/*')) {
      return type.startsWith(token.slice(0, -1));
    }
    return type === token;
  });
}

/**
 * Translates an `accept` list into the MIME filter of `expo-document-picker`.
 * Extension tokens have no MIME equivalent the picker understands, so any of
 * them widens the filter to every type and leaves the check to
 * {@link matchesAccept}.
 *
 * @param accept - The `accept` list, or `undefined`.
 * @returns MIME types for `getDocumentAsync({ type })`.
 */
export function acceptToMimeTypes(accept: string | undefined): string[] {
  const tokens = parseAcceptTokens(accept);
  if (tokens.length === 0 || tokens.some((token) => token.startsWith('.'))) {
    return ['*/*'];
  }
  return tokens;
}
