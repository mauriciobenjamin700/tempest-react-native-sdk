import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

/** Visibility of the app, named after the web `document.visibilityState`. */
export type DocumentVisibility = 'visible' | 'hidden';

function toVisibility(state: AppStateStatus | string | null | undefined): DocumentVisibility {
  return state === 'background' ? 'hidden' : 'visible';
}

/**
 * Tracks whether the app is visible, the native counterpart of
 * `document.visibilityState`.
 *
 * Built on `AppState`: `background` maps to `"hidden"`; `active` and iOS's
 * transient `inactive` (app switcher, Control Center, an incoming call
 * banner) map to `"visible"`, since the UI is still on screen. On the web
 * react-native-web derives `AppState` from `document.visibilityState`.
 * Same API as the web SDK's `useDocumentVisibility`.
 *
 * @returns `"visible"` or `"hidden"`.
 */
export function useDocumentVisibility(): DocumentVisibility {
  const [state, setState] = useState<DocumentVisibility>(() =>
    toVisibility(AppState.currentState)
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) =>
      setState(toVisibility(next))
    );
    return () => subscription.remove();
  }, []);

  return state;
}
