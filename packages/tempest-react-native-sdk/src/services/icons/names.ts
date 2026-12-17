import { iconAliases } from './aliases';
import { BUILT_IN_ICONS, type BuiltInIconName } from './builtInIcons';
import { peekIcon } from './registry';

/**
 * A slug `<Icon>` accepts: the built-in slugs autocomplete, any string is
 * still allowed (names coming from an API or a CMS). Narrower than the web
 * `IconName` (every lucide slug), because only the built-in set is bundled.
 */
export type IconName = BuiltInIconName;

/** Every slug that renders without registration, sorted. */
export const iconNames: readonly IconName[] = (Object.keys(BUILT_IN_ICONS) as IconName[]).sort();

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
 * Whether `value` renders right now: a built-in slug or a registered one.
 * On web the check is against every lucide slug.
 *
 * @param value A canonical slug.
 * @returns `true` when `<Icon name={value}>` draws something.
 */
export function isIconName(value: string): value is IconName {
  return peekIcon(value) !== undefined;
}

/** Message {@link validateIconName} returns by default. */
export const DEFAULT_ICON_PICKER_MESSAGE =
  'Ícone inexistente. Use um slug do lucide, em kebab-case.';

/**
 * Validate a slug typed in a form. Empty is valid (let `required` handle it).
 *
 * @param value The typed value.
 * @param message Overrides the error message.
 * @returns `undefined` when valid, otherwise the message.
 */
export function validateIconName(value: string, message?: string): string | undefined {
  if (value.trim() === '') return undefined;
  return isIconName(normalizeIconName(value))
    ? undefined
    : (message ?? DEFAULT_ICON_PICKER_MESSAGE);
}
