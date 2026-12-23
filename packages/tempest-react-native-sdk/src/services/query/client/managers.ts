import { AppState } from 'react-native';

import { watchConnectivity } from '../../ws/connectivity';

/**
 * Wires a manager to its source of events: called with the setter when the
 * first listener subscribes, it returns the cleanup run when the last one
 * leaves or another setup replaces it. Same contract as TanStack Query's
 * `setEventListener`.
 */
export type ManagerEventSetup = (set: (value: boolean) => void) => (() => void) | void;

/**
 * A boolean the query client listens to, fed by a replaceable event source.
 * The source is attached only while someone listens, so a peer it needs is
 * never loaded by an app that does not use the feature.
 */
class SignalManager {
  private value: boolean;
  private readonly listeners = new Set<(value: boolean) => void>();
  private setup: ManagerEventSetup;
  private cleanup: (() => void) | undefined;

  /**
   * @param initial - Value before the source reports anything.
   * @param setup - Default event source.
   */
  constructor(initial: boolean, setup: ManagerEventSetup) {
    this.value = initial;
    this.setup = setup;
  }

  /**
   * Replaces the event source, detaching the previous one.
   *
   * @param setup - The new source.
   */
  setEventListener(setup: ManagerEventSetup): void {
    this.cleanup?.();
    this.cleanup = undefined;
    this.setup = setup;
    if (this.listeners.size > 0) this.attach();
  }

  /**
   * Listens for changes, attaching the event source on the first listener.
   *
   * @param listener - Called with the new value on every change.
   * @returns Unsubscribe.
   */
  subscribe(listener: (value: boolean) => void): () => void {
    this.listeners.add(listener);
    if (this.listeners.size === 1) this.attach();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.cleanup?.();
        this.cleanup = undefined;
      }
    };
  }

  /** @returns The current value. */
  get(): boolean {
    return this.value;
  }

  /**
   * Sets the value, notifying listeners when it changed.
   *
   * @param value - The new value.
   */
  set(value: boolean): void {
    if (value === this.value) return;
    this.value = value;
    this.listeners.forEach((listener) => listener(value));
  }

  private attach(): void {
    const cleanup = this.setup((value) => this.set(value));
    this.cleanup = typeof cleanup === 'function' ? cleanup : undefined;
  }
}

/**
 * Whether the app is in the foreground, for `refetchOnAppFocus`. Same role as
 * TanStack Query's `focusManager`.
 */
export interface FocusManager {
  /** @returns Whether the app is focused (in the foreground). */
  isFocused: () => boolean;
  /**
   * Reports focus by hand (tests, a custom lifecycle). Going from `false` to
   * `true` triggers `refetchOnAppFocus`.
   */
  setFocused: (focused: boolean) => void;
  /** Replaces the default `AppState` source. */
  setEventListener: (setup: ManagerEventSetup) => void;
  /** Listens for focus changes. Returns unsubscribe. */
  subscribe: (listener: (focused: boolean) => void) => () => void;
}

/**
 * Whether the device has a network, for `refetchOnReconnect`. Same role as
 * TanStack Query's `onlineManager`.
 */
export interface OnlineManager {
  /** @returns Whether the device is online; `true` until told otherwise. */
  isOnline: () => boolean;
  /**
   * Reports connectivity by hand (tests, a custom probe). Going from `false`
   * to `true` triggers `refetchOnReconnect`.
   */
  setOnline: (online: boolean) => void;
  /** Replaces the default `expo-network` source. */
  setEventListener: (setup: ManagerEventSetup) => void;
  /** Listens for connectivity changes. Returns unsubscribe. */
  subscribe: (listener: (online: boolean) => void) => () => void;
}

/**
 * Default focus source: `AppState`. `active` is focused; `background` and
 * `inactive` (iOS app switcher, Control Center) are not.
 *
 * @param set - The manager's setter.
 * @returns The cleanup.
 */
const appStateSource: ManagerEventSetup = (set) => {
  const subscription = AppState.addEventListener('change', (status) => set(status === 'active'));
  return () => subscription.remove();
};

const MISSING_NETWORK_WARNING =
  '[query] refetchOnReconnect needs the optional peer expo-network (`npx expo install ' +
  'expo-network`); without it queries are never refetched on reconnect. Install it, or feed ' +
  'onlineManager.setOnline() from your own source.';

/**
 * Default connectivity source: `expo-network` on Android/iOS and the
 * `online`/`offline` events on web, loaded lazily (see `watchConnectivity`).
 *
 * @param set - The manager's setter.
 * @returns The cleanup.
 */
const networkSource: ManagerEventSetup = (set) => {
  const watch = watchConnectivity(() => set(true), {
    onOffline: () => set(false),
    missingPeerWarning: MISSING_NETWORK_WARNING,
  });
  return watch.dispose;
};

const focus = new SignalManager(AppState.currentState !== 'background', appStateSource);
const online = new SignalManager(true, networkSource);

/** Foreground state the `QueryClient` reads for `refetchOnAppFocus`. */
export const focusManager: FocusManager = {
  isFocused: () => focus.get(),
  setFocused: (focused) => focus.set(focused),
  setEventListener: (setup) => focus.setEventListener(setup),
  subscribe: (listener) => focus.subscribe(listener),
};

/** Connectivity the `QueryClient` reads for `refetchOnReconnect`. */
export const onlineManager: OnlineManager = {
  isOnline: () => online.get(),
  setOnline: (value) => online.set(value),
  setEventListener: (setup) => online.setEventListener(setup),
  subscribe: (listener) => online.subscribe(listener),
};
