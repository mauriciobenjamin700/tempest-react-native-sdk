import { iconAliases } from './aliases';

/**
 * Resolve a deprecated lucide slug to its canonical one.
 *
 * @param slug A slug, possibly deprecated (`alert-circle`).
 * @returns The canonical slug (`circle-exclamation-point`), or `slug` unchanged.
 */
export function resolveIconAlias(slug: string): string {
  return iconAliases[slug] ?? slug;
}

/**
 * Clean a stored icon code into a canonical slug: trims, lowercases, turns
 * `_` into `-` and resolves deprecated aliases.
 *
 * @param code The raw code (`" Shopping_Cart"`).
 * @returns The canonical slug (`shopping-cart`).
 */
export function normalizeIconName(code: string): string {
  return resolveIconAlias(code.trim().toLowerCase().replace(/_/g, '-'));
}

/**
 * Copy of a slug → value map with every key passed through
 * {@link normalizeIconName}, so a key registered as `alert-circle` or
 * `Shopping_Cart` is found by the normalized name `<Icon>` looks up. Later
 * keys win when two normalize to the same slug.
 *
 * @param map Slug → value.
 * @returns The map keyed by canonical slugs.
 */
export function normalizeIconKeys<T>(map: Readonly<Record<string, T>>): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [slug, value] of Object.entries(map)) out[normalizeIconName(slug)] = value;
  return out;
}
