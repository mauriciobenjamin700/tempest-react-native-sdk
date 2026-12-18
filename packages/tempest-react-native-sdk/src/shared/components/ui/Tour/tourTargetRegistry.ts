import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** Ref to the `View` a {@link TourTarget} wraps its children in. */
export type TourTargetRef = RefObject<ComponentRef<typeof View> | null>;

const registry = new Map<string, TourTargetRef>();
const listeners = new Set<() => void>();
let version = 0;

function notify(): void {
  version += 1;
  listeners.forEach((listener) => listener());
}

/**
 * Turns a web SDK `TourStep.target` selector into a {@link TourTarget} name:
 * `#novo-pedido` and `[data-tour='novo-pedido']` both read `novo-pedido`, and
 * a bare name is returned as is, so tours declared for the web keep working.
 *
 * @param target - Selector or name from the step.
 * @returns The registry key.
 */
export function tourTargetKey(target: string): string {
  const attribute = /^\[[\w-]+=['"]?([^'"\]]+)['"]?\]$/.exec(target.trim());
  if (attribute) return attribute[1];
  return target.trim().replace(/^#/, '');
}

/**
 * Looks up the mounted {@link TourTarget} for a step target.
 *
 * @param target - Selector or name from the step.
 * @returns The target's ref, or `undefined` when it is not mounted.
 */
export function findTourTarget(target: string): TourTargetRef | undefined {
  return registry.get(tourTargetKey(target));
}

/**
 * Registers a target under `name` and tells subscribers, so a {@link Tour}
 * that opened before the target mounted resolves it as soon as it does.
 *
 * @returns The function that unregisters it (and tells subscribers).
 */
export function registerTourTarget(name: string, ref: TourTargetRef): () => void {
  const key = tourTargetKey(name);
  registry.set(key, ref);
  notify();
  return () => {
    if (registry.get(key) !== ref) return;
    registry.delete(key);
    notify();
  };
}

/** Tells subscribers a target moved or resized, so the spotlight is measured again. */
export function notifyTourTargetLayout(): void {
  notify();
}

/** `useSyncExternalStore` subscribe function of the registry. */
export function subscribeTourTargets(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** `useSyncExternalStore` snapshot: bumps on every registration and target layout. */
export function getTourTargetsVersion(): number {
  return version;
}
