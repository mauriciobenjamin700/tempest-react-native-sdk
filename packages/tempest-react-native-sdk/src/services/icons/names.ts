import { BUILT_IN_ICONS, type BuiltInIconName } from './builtInIcons';
import type { IconRegistry } from './IconProvider';
import { normalizeIconName, resolveIconAlias } from './normalize';
import { peekIcon } from './registry';

export { normalizeIconName, resolveIconAlias } from './normalize';

/**
 * A built-in icon slug: a closed union, so a plain `string` is not an
 * `IconName`. `<Icon name>` is wider and also takes any string
 * (`IconName | (string & {})`, names coming from an API or a CMS), so the
 * built-in slugs still autocomplete there. Narrower than the web `IconName`
 * (every lucide slug), because only the built-in set is bundled.
 */
export type IconName = BuiltInIconName;

/** Every slug that renders without registration, sorted. */
export const iconNames: readonly IconName[] = (Object.keys(BUILT_IN_ICONS) as IconName[]).sort();

/**
 * Whether `value` renders right now: a built-in slug, a registered one, or a
 * deprecated alias of either (the web check also accepts aliases). On web the
 * check is against every lucide slug.
 *
 * A plain function cannot read the `<IconProvider>` context: pass its
 * `registry` (from `useIconContext()?.registry`) to count the scoped slugs
 * too.
 *
 * @param value A canonical slug or a deprecated alias.
 * @param registry Scoped registry of an `<IconProvider>`, keys in any spelling.
 * @returns `true` when `<Icon name={value}>` draws something.
 */
export function isIconName(value: string, registry?: IconRegistry): value is IconName {
  const canonical = resolveIconAlias(value);
  if (peekIcon(value) !== undefined || peekIcon(canonical) !== undefined) return true;
  if (!registry) return false;
  return Object.keys(registry).some((key) => normalizeIconName(key) === canonical);
}

/** Message {@link validateIconName} returns by default. */
export const DEFAULT_ICON_PICKER_MESSAGE =
  'Ícone inexistente. Use um slug do lucide, em kebab-case.';

/**
 * Validate a slug typed in a form. Empty is valid (let `required` handle it).
 *
 * @param value The typed value.
 * @param message Overrides the error message.
 * @param registry Scoped registry of an `<IconProvider>` whose slugs also count.
 * @returns `undefined` when valid, otherwise the message.
 */
export function validateIconName(
  value: string,
  message?: string,
  registry?: IconRegistry
): string | undefined {
  if (value.trim() === '') return undefined;
  return isIconName(normalizeIconName(value), registry)
    ? undefined
    : (message ?? DEFAULT_ICON_PICKER_MESSAGE);
}
