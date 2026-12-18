import { useMemo, useSyncExternalStore } from 'react';

import { iconNames, normalizeIconName, validateIconName } from '../../../../services/icons/names';
import { useIconContext } from '../../../../services/icons/IconProvider';
import { registeredIconNames, subscribeToIcons } from '../../../../services/icons/registry';

/**
 * Validation and suggestions for `IconPicker`, over every slug `<Icon>` can
 * draw here: the built-in set, the slugs added with `registerIcons` and the
 * ones the nearest `<IconProvider registry>` scopes. Re-computes when the
 * global registry changes.
 *
 * @param value The current (canonical) value.
 * @param limit How many suggestions to return.
 * @param invalidMessage Overrides the error message.
 * @returns The error text (or `undefined`) and the suggested slugs.
 */
export function useIconPickerState(
  value: string,
  limit: number,
  invalidMessage: string | undefined
): { error: string | undefined; suggestions: string[] } {
  const scoped = useIconContext()?.registry;
  const registered = useSyncExternalStore(
    subscribeToIcons,
    registeredIconNames,
    registeredIconNames
  );
  const query = normalizeIconName(value);

  const known = useMemo(
    () => [...new Set<string>([...iconNames, ...registered, ...Object.keys(scoped ?? {})])].sort(),
    [registered, scoped]
  );

  const suggestions = useMemo(() => {
    const matches = query === '' ? known : known.filter((name) => name.includes(query));
    return matches.slice(0, limit);
  }, [known, query, limit]);

  const error = scoped?.[query] ? undefined : validateIconName(value, invalidMessage);
  return { error, suggestions };
}
