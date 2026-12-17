type ExpoAudio = typeof import('expo-audio');
type ExpoVideo = typeof import('expo-video');
type ExpoClipboard = typeof import('expo-clipboard');
type ExpoDocumentPicker = typeof import('expo-document-picker');
type ExpoImageManipulator = typeof import('expo-image-manipulator');

const cache = new Map<string, unknown>();

/**
 * Loads an Expo native module on first use instead of at import time.
 *
 * Importing `tempest-native-sdk` must not evaluate every native module it
 * wraps: a screen that never plays audio should not pay for (or crash on a
 * runtime without) `expo-audio`, and a Jest suite that imports the barrel
 * would otherwise fail on modules it never mocked. The result is cached, so
 * a component that calls hooks from it gets the same functions every render.
 */
function load<T>(name: string, factory: () => T): T {
  if (!cache.has(name)) {
    cache.set(name, factory());
  }
  return cache.get(name) as T;
}

/** Lazily loaded `expo-audio`. */
export function requireExpoAudio(): ExpoAudio {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return load('expo-audio', () => require('expo-audio') as ExpoAudio);
}

/** Lazily loaded `expo-video`. */
export function requireExpoVideo(): ExpoVideo {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return load('expo-video', () => require('expo-video') as ExpoVideo);
}

/** Lazily loaded `expo-clipboard`. */
export function requireExpoClipboard(): ExpoClipboard {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return load('expo-clipboard', () => require('expo-clipboard') as ExpoClipboard);
}

/** Lazily loaded `expo-document-picker`. */
export function requireExpoDocumentPicker(): ExpoDocumentPicker {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return load('expo-document-picker', () => require('expo-document-picker') as ExpoDocumentPicker);
}

/** Lazily loaded `expo-image-manipulator`. */
export function requireExpoImageManipulator(): ExpoImageManipulator {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return load('expo-image-manipulator', () => require('expo-image-manipulator') as ExpoImageManipulator);
}
