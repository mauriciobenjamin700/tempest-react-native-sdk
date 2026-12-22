import { BUILT_IN_ICONS } from './builtInIcons';
import { normalizeIconName } from './normalize';
import type { IconComponent } from './types';

const registered = new Map<string, IconComponent>();
const loaded = new Map<string, IconComponent | null>();

/**
 * Evaluate a built-in loader once; a loader that throws (a host without the
 * Solar module) reads as a missing icon instead of crashing the tree.
 */
function builtIn(slug: string): IconComponent | undefined {
  const loader = (BUILT_IN_ICONS as Record<string, (() => IconComponent) | undefined>)[slug];
  if (!loader) return undefined;
  if (!loaded.has(slug)) {
    try {
      loaded.set(slug, loader() ?? null);
    } catch {
      loaded.set(slug, null);
    }
  }
  return loaded.get(slug) ?? undefined;
}
const listeners = new Set<() => void>();
let version = 0;
let names: readonly string[] = [];

function notifyIconListeners(): void {
  version += 1;
  names = [...registered.keys()].sort();
  for (const listener of listeners) listener();
}

/**
 * What a slug lookup failed on. Kept for API parity with `tempest-react-sdk`,
 * whose shards are fetched over the network; native icons are bundled, so
 * nothing ever fails to load and {@link subscribeToIconErrors} never fires.
 */
export interface IconLoadError {
  slug: string;
  error: unknown;
}

/**
 * Add icons to the process-wide registry, by canonical lucide slug (or any
 * slug the app chooses). Use it to render slugs outside the built-in set,
 * e.g. `registerIcons({ 'rocket': RocketIcon })` with a Solar or
 * `lucide-react-native` component. Later registrations win.
 *
 * Keys are stored in canonical form (`normalizeIconName`: trimmed,
 * lowercased, `_` → `-`, deprecated aliases resolved), the same form `<Icon>`
 * looks up, so `registerIcons({ 'alert-circle': X })` renders for
 * `<Icon name="alert-circle" />` and `<Icon name="circle-exclamation-point" />`.
 * The web SDK resolves aliases the same way.
 *
 * @param icons Slug → component.
 */
export function registerIcons(icons: Readonly<Record<string, IconComponent>>): void {
  for (const [slug, component] of Object.entries(icons)) {
    registered.set(normalizeIconName(slug), component);
  }
  notifyIconListeners();
}

/**
 * The component for a slug, registered or built in, without normalizing it.
 *
 * @param slug Canonical slug.
 * @returns The component, or `undefined`.
 */
export function peekIcon(slug: string): IconComponent | undefined {
  return registered.get(slug) ?? builtIn(slug);
}

/**
 * Whether a slug can render now. Native icons are bundled, so the answer is
 * only ever `"ready"` or `"missing"` (never `"loading"` / `"error"` as on web).
 *
 * @param slug Canonical slug.
 * @returns The status.
 */
export function iconStatus(slug: string): 'ready' | 'loading' | 'missing' | 'error' {
  return peekIcon(slug) ? 'ready' : 'missing';
}

/**
 * Parity no-op: on web this fetches the shard holding `slug`; on native every
 * icon is already in the bundle, so it resolves immediately.
 *
 * @param _slug Canonical slug.
 * @returns A resolved promise.
 */
export function loadIcon(_slug: string): Promise<void> {
  return Promise.resolve();
}

/**
 * Parity no-op, resolved immediately (see {@link loadIcon}).
 *
 * @param _slugs Canonical slugs.
 * @returns A resolved promise.
 */
export async function preloadIcons(_slugs: readonly string[]): Promise<void> {
  return undefined;
}

/**
 * Parity no-op: bundled icons never fail to load.
 *
 * @param _listener Would receive load failures.
 * @returns A function that removes the listener.
 */
export function subscribeToIconErrors(_listener: (detail: IconLoadError) => void): () => void {
  return () => undefined;
}

/**
 * Listen for registry changes (used by `useIcon` to re-render after
 * `registerIcons`).
 *
 * @param listener Called after every registration.
 * @returns A function that removes the listener.
 */
export function subscribeToIcons(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Snapshot for `useSyncExternalStore`: a counter bumped on every
 * `registerIcons` and `resetRegisteredIcons`. Not the registry size, because
 * replacing a slug's component (or a reset followed by an equal-sized
 * registration) leaves the size unchanged and mounted icons would keep the
 * old component.
 *
 * @returns The current registry version.
 */
export function iconRegistryVersion(): number {
  return version;
}

/**
 * The slugs added with `registerIcons`, sorted, for suggestion lists. The
 * array is replaced only when the registry changes, so it is a stable
 * `useSyncExternalStore` snapshot.
 *
 * @returns The registered slugs.
 */
export function registeredIconNames(): readonly string[] {
  return names;
}

/** Test-only: forget every registered icon. */
export function resetRegisteredIcons(): void {
  registered.clear();
  notifyIconListeners();
}
