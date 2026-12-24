import { useEffect, useLayoutEffect, useRef } from 'react';
import { BackHandler, ToastAndroid } from 'react-native';

import { ANDROID_BACK_MESSAGES } from '../../services/i18n/messages/androidBack';
import { type TempestLocale, useTempestText } from '../../services/i18n/useTempestText';

import { assertAndroidPlatform } from '../platform';

/** Options of {@link useAndroidBackHandler}. */
export type UseAndroidBackHandlerOptions = {
  /** Whether the handler is registered. Default `true`. */
  enabled?: boolean;
};

/**
 * Subscribes to the Android hardware/gesture back press while the component is
 * mounted (and `enabled`).
 *
 * Return `true` from `handler` to consume the press (e.g. close a sheet);
 * return `false`/nothing to let the next handler or the navigator handle it.
 * The latest `handler` is always used without re-subscribing, so an inline
 * arrow function is fine; the ref is swapped in a layout effect, so a press
 * that lands between a commit and the paint already runs the new handler.
 * Handlers registered later run first, as in `BackHandler`.
 *
 * Android-only: throws in development on other platforms and does nothing in
 * production.
 *
 * @param handler - Called on each back press.
 * @param options - {@link UseAndroidBackHandlerOptions}.
 */
export function useAndroidBackHandler(
  handler: () => boolean | void,
  options: UseAndroidBackHandlerOptions = {}
): void {
  const supported = assertAndroidPlatform('useAndroidBackHandler');
  const enabled = options.enabled ?? true;
  const handlerRef = useRef(handler);

  useLayoutEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!supported || !enabled) {
      return undefined;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () =>
      handlerRef.current() === true
    );
    return () => subscription.remove();
  }, [supported, enabled]);
}

/** Options of {@link useAndroidDoubleBackToExit}. */
export type UseAndroidDoubleBackToExitOptions = {
  /** Toast shown on the first press; wins over the catalog. Default: `tempest.androidBack.exitHint` ("Toque em voltar de novo para sair"). */
  message?: string;
  /** Language of the default toast. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Window, in ms, for the second press to exit. Default `2000`. */
  timeoutMs?: number;
  /** Whether the preset is active (e.g. only on the root screen). Default `true`. */
  enabled?: boolean;
};

/**
 * Preset on top of {@link useAndroidBackHandler}: the first back press shows a
 * `ToastAndroid` hint and is consumed; a second press within `timeoutMs` calls
 * `BackHandler.exitApp()`. Enable it only on root screens, otherwise it
 * swallows normal back navigation.
 *
 * Android-only: throws in development on other platforms and does nothing in
 * production.
 *
 * @param options - {@link UseAndroidDoubleBackToExitOptions}.
 */
export function useAndroidDoubleBackToExit(options: UseAndroidDoubleBackToExitOptions = {}): void {
  assertAndroidPlatform('useAndroidDoubleBackToExit');
  const { message, locale, timeoutMs = 2000, enabled = true } = options;
  const text = useTempestText(ANDROID_BACK_MESSAGES, locale);
  const lastPressRef = useRef(0);

  useAndroidBackHandler(
    () => {
      const now = Date.now();
      if (now - lastPressRef.current <= timeoutMs) {
        BackHandler.exitApp();
        return true;
      }
      lastPressRef.current = now;
      ToastAndroid.show(message ?? text.t('tempest.androidBack.exitHint'), ToastAndroid.SHORT);
      return true;
    },
    { enabled }
  );
}
