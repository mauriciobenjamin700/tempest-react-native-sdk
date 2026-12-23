import { type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { MissingProviderError } from '../../shared/utils/missingProviderError';
import { createExpoStorage } from '../../storage/expoStorage';
import { type StorageAdapter } from '../../storage/types';

import { type Catalog, createI18n } from './createI18n';
import { resolveDeviceLocale } from './deviceLocale';
import { I18nContext, type I18nContextValue } from './i18nContext';

/**
 * Props of {@link I18nProvider}. Same as the web SDK, with two native
 * divergences:
 *
 * - `locale` is optional: when omitted, the device locale from
 *   `expo-localization` that matches the catalog is used, then
 *   `fallbackLocale`, then the first catalog locale.
 * - `storageKey` persists the choice in AsyncStorage (default
 *   `"tempest-locale"`, `null` disables). Native storage is asynchronous, so a
 *   stored choice replaces the initial locale right after mount instead of on
 *   the first render; a `setLocale` call made before the read resolves wins
 *   over the stored value. Storage is read once per `storageKey`/`storage`,
 *   not on every new `messages` object. `storage` swaps the adapter (tests,
 *   secure store).
 */
export interface I18nProviderProps {
  children: ReactNode;
  locale?: string;
  fallbackLocale?: string;
  messages: Catalog;
  storageKey?: string | null;
  storage?: StorageAdapter;
}

/**
 * Provides the lightweight i18n helpers and `setLocale` to children. Storage
 * failures are logged and ignored: the locale switch already happened in state.
 * A `setLocale` only outranks the stored value of the key it was made under:
 * switching `storageKey` (e.g. a per-user `locale:<userId>`) or `storage`
 * forgets it, so the new key's stored locale applies.
 */
export function I18nProvider({
  children,
  locale: initialLocale,
  fallbackLocale,
  messages,
  storageKey = 'tempest-locale',
  storage,
}: I18nProviderProps) {
  const localesKey = Object.keys(messages).join('\n');
  const availableLocales = useMemo(() => (localesKey ? localesKey.split('\n') : []), [localesKey]);
  const chosenByUser = useRef(false);
  const [locale, setLocaleState] = useState<string>(
    () =>
      initialLocale ??
      resolveDeviceLocale(availableLocales) ??
      fallbackLocale ??
      availableLocales[0] ??
      'en'
  );
  const adapter = useMemo(
    () => (storageKey ? (storage ?? createExpoStorage()) : null),
    [storage, storageKey]
  );

  useEffect(() => {
    chosenByUser.current = false;
  }, [adapter, storageKey]);

  useEffect(() => {
    if (!adapter || !storageKey) return;
    let active = true;
    adapter
      .getItem(storageKey)
      .then((stored) => {
        if (active && !chosenByUser.current && stored && availableLocales.includes(stored)) setLocaleState(stored);
      })
      .catch((error: unknown) => console.warn('[tempest/i18n] could not read the locale', error));
    return () => {
      active = false;
    };
  }, [adapter, storageKey, availableLocales]);

  const setLocale = useCallback(
    (next: string) => {
      chosenByUser.current = true;
      setLocaleState(next);
      if (adapter && storageKey) {
        adapter
          .setItem(storageKey, next)
          .catch((error: unknown) => console.warn('[tempest/i18n] could not save the locale', error));
      }
    },
    [adapter, storageKey]
  );

  const value = useMemo<I18nContextValue>(
    () => ({ ...createI18n({ locale, fallbackLocale, messages }), setLocale, availableLocales }),
    [locale, fallbackLocale, messages, setLocale, availableLocales]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/**
 * Reads the i18n helpers.
 *
 * @returns The context value.
 * @throws {MissingProviderError} Outside an {@link I18nProvider}.
 */
export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new MissingProviderError('useI18n', 'I18nProvider', 'useI18n must be used inside an <I18nProvider>');
  }
  return context;
}

/**
 * Shortcut for components that only need `t`.
 *
 * @returns The `t` function of the nearest provider.
 */
export function useTranslate(): I18nContextValue['t'] {
  return useI18n().t;
}
