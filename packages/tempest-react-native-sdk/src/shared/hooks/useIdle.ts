import { useEffect, useState } from 'react';
import { AppState, Keyboard, Platform } from 'react-native';

const WEB_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel', 'scroll'];

const activityListeners = new Set<() => void>();

/**
 * Reports user activity to every mounted `useIdle`, resetting their timers.
 *
 * Android and iOS have no global input event a hook can listen to, so touches
 * are forwarded from a view: `TempestProvider`'s root view already does it,
 * and `IdleActivityBoundary` covers what lies outside it (a `Modal`'s own
 * window, an app without the provider). Call it yourself for activity that is
 * not a touch, such as a hardware key or a sensor. Not needed on the web,
 * where the hook listens to `window` like the web SDK.
 */
export function notifyUserActivity(): void {
  activityListeners.forEach((listener) => listener());
}

/**
 * Detects when the user has been idle for `timeout` ms.
 *
 * Returns `true` once the threshold elapses and `false` again on activity.
 * On the web, activity is the same set of `window` events as the web SDK. On
 * Android and iOS it is any touch inside `TempestProvider` (or an
 * `IdleActivityBoundary`), {@link notifyUserActivity}, the keyboard opening,
 * and the app returning to the foreground. Same API as the web SDK's `useIdle`.
 *
 * @param timeout Idle threshold in ms, `60000` by default.
 * @returns Whether the user is idle.
 */
export function useIdle(timeout = 60_000): boolean {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), timeout);
    const reset = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), timeout);
    };

    activityListeners.add(reset);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') reset();
    });
    const keyboard = Keyboard.addListener('keyboardDidShow', reset);
    const web = Platform.OS === 'web' && typeof window !== 'undefined' ? window : null;
    WEB_EVENTS.forEach((event) => web?.addEventListener(event, reset, { passive: true }));

    return () => {
      clearTimeout(timer);
      activityListeners.delete(reset);
      appState.remove();
      keyboard.remove();
      WEB_EVENTS.forEach((event) => web?.removeEventListener(event, reset));
    };
  }, [timeout]);

  return idle;
}
