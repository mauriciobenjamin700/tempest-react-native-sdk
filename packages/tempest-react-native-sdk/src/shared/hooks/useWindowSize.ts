import { useWindowDimensions } from 'react-native';

/** Window dimensions returned by {@link useWindowSize}. */
export interface WindowSize {
  width: number;
  height: number;
}

/**
 * Reactive window dimensions, in density-independent pixels.
 *
 * Built on React Native's `useWindowDimensions`, so it follows rotation,
 * split-screen, foldables and browser resizes (react-native-web). Unlike the
 * web SDK there is no SSR `{ 0, 0 }` phase: the first render already has the
 * real size. Same API as the web SDK's `useWindowSize`.
 *
 * @returns `{ width, height }` of the window.
 */
export function useWindowSize(): WindowSize {
  const { width, height } = useWindowDimensions();
  return { width, height };
}
