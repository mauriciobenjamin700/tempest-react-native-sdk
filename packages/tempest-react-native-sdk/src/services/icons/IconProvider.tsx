import { createContext, type ReactNode, useContext, useMemo } from 'react';

import { normalizeIconKeys } from './normalize';
import type { IconComponent } from './types';

/** Slug → component map scoped to a subtree. */
export type IconRegistry = Readonly<Record<string, IconComponent>>;

/** What `<IconProvider>` shares with every `<Icon>` below it. */
export interface IconContextValue {
  registry: IconRegistry;
  size: number | undefined;
  strokeWidth: number | undefined;
}

const IconContext = createContext<IconContextValue | null>(null);

/** Props of {@link IconProvider}. */
export interface IconProviderProps {
  /**
   * Extra slugs for this subtree; looked up before the global registry. Keys
   * are normalized like `registerIcons` (aliases and `Snake_Case` resolve).
   */
  registry?: IconRegistry;
  /**
   * Default size in px. Numeric only on native (the web SDK also accepts CSS
   * strings such as `"1em"`).
   */
  size?: number;
  /** Default stroke width. */
  strokeWidth?: number;
  children: ReactNode;
}

const EMPTY_REGISTRY: IconRegistry = {};

/**
 * Typed identity helper that builds an {@link IconRegistry}, for a stable
 * module-level constant passed to `<IconProvider registry>`.
 *
 * @param icons Slug → component.
 * @returns The same object, typed as a registry.
 */
export function createIconRegistry(icons: Record<string, IconComponent>): IconRegistry {
  return icons;
}

/**
 * Share a scoped icon registry and default `size` / `strokeWidth` with every
 * `<Icon>` in the subtree.
 */
export function IconProvider({
  registry = EMPTY_REGISTRY,
  size,
  strokeWidth,
  children,
}: IconProviderProps) {
  const value = useMemo<IconContextValue>(
    () => ({ registry: normalizeIconKeys(registry), size, strokeWidth }),
    [registry, size, strokeWidth]
  );
  return <IconContext.Provider value={value}>{children}</IconContext.Provider>;
}

/**
 * The nearest `<IconProvider>` value.
 *
 * @returns The context, or `null` outside a provider.
 */
export function useIconContext(): IconContextValue | null {
  return useContext(IconContext);
}
