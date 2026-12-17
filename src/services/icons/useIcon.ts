import { useSyncExternalStore } from 'react';

import { useIconContext } from './IconProvider';
import { peekIcon, iconRegistryVersion, subscribeToIcons } from './registry';
import type { IconComponent } from './types';

/**
 * Resolve a canonical slug to its component: the nearest `<IconProvider>`
 * registry first, then `registerIcons`, then the built-in set. Re-renders
 * when icons are registered later.
 *
 * @param slug Canonical slug, or `undefined`.
 * @returns The component, or `undefined` when the slug is unknown.
 */
export function useIcon(slug: string | undefined): IconComponent | undefined {
  const context = useIconContext();
  useSyncExternalStore(subscribeToIcons, iconRegistryVersion, iconRegistryVersion);
  if (slug === undefined) return undefined;
  return context?.registry[slug] ?? peekIcon(slug);
}
