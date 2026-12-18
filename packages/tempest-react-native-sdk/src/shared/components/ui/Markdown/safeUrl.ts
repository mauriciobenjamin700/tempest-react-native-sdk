/**
 * URL vetting for every link and image the Markdown renderer fills from somebody
 * else's data. Ported from the web SDK's `safe-url` (link and image half).
 *
 * This is a security boundary. On the web the link becomes a real `href`, where
 * `javascript:alert(1)` is script execution on click; on Android and iOS the
 * URL goes to `Linking.openURL`, where an arbitrary scheme (`intent:`, another
 * app's deep link, `file:`) hands somebody else's text to the OS. So the scheme
 * is checked against an allowlist rather than a blocklist: a blocklist has to
 * enumerate `javascript:`, `JaVaScRiPt:`, `java\tscript:` and whatever comes
 * next, and misses the one nobody thought of.
 */

/** Schemes a link may use. Anything else is dropped. */
const LINK_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:', 'sms:']);

/**
 * Image `data:` types that are safe to inline.
 *
 * `svg+xml` is deliberately absent: an SVG is a document, it can carry `<script>`
 * and event handlers, and browsers execute them when it loads from a `data:` URL in
 * some contexts. The raster formats cannot carry code.
 */
const IMAGE_DATA_TYPES = /^data:image\/(png|jpe?g|gif|webp|avif|bmp);base64,[a-z0-9+/=\s]+$/i;

/**
 * Strip the characters a scheme can be smuggled through.
 *
 * `java\tscript:` and `java\nscript:` are both parsed as `javascript:` by browsers,
 * and a leading control character defeats a naive `startsWith` check.
 */
function normalize(raw: string): string {
  return raw.replace(/[\u0000-\u0020\u007F]/g, '').trim();
}

/**
 * The scheme of a normalized URL, lower-cased with its colon, or `null` for a
 * relative URL.
 */
function schemeOf(url: string): string | null {
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return null;
  return url.slice(0, url.indexOf(':') + 1).toLowerCase();
}

/**
 * The href to render, or `null` when the URL must not be linked.
 *
 * Relative URLs (`/docs`, `./x`, `#anchor`, `foo/bar`) are kept: they cannot carry
 * a scheme, so they cannot execute anything, and dropping them would break every
 * in-app link. Protocol-relative (`//host/path`) inherits the page scheme and is
 * kept for the same reason.
 *
 * @example
 * safeLinkUrl("https://x.dev"); // "https://x.dev"
 * safeLinkUrl("java\tscript:alert(1)"); // null
 *
 * @param raw - URL as written in the Markdown.
 * @returns A safe href, or `null`.
 */
export function safeLinkUrl(raw: string): string | null {
  const url = normalize(raw);
  if (!url) return null;
  const scheme = schemeOf(url);
  return scheme === null || LINK_SCHEMES.has(scheme) ? url : null;
}

/**
 * The `src` to render for an image, or `null`.
 *
 * Accepts what {@link safeLinkUrl} accepts, plus raster `data:image/...;base64`.
 *
 * @example
 * safeImageUrl("data:image/png;base64,iVBORw0KGgo="); // kept
 * safeImageUrl("data:image/svg+xml;base64,PHN2Zz4="); // null
 *
 * @param raw - URL as written in the Markdown.
 * @returns A safe src, or `null`.
 */
export function safeImageUrl(raw: string): string | null {
  const url = normalize(raw);
  if (!url) return null;
  if (IMAGE_DATA_TYPES.test(url)) return url;
  if (/^data:/i.test(url)) return null;
  return safeLinkUrl(url);
}
