import { AUTH_MESSAGES } from '../../../../services/i18n/messages/auth';
import {
  DEFAULT_TEMPEST_LOCALE,
  type TempestLocale,
  tableLocaleOf,
} from '../../../../services/i18n/tempestLocale';

/**
 * Locales the auth components ship sentences for.
 *
 * @deprecated The `locale` props of the auth components take any
 * `TempestLocale` now; this alias stays for code that named the type.
 */
export type AuthLocale = 'pt-BR' | 'en';

/** Full catalog key of one auth sentence. */
export type AuthCatalogKey = keyof (typeof AUTH_MESSAGES)['en'];

/** One auth sentence key, without the `tempest.auth.` prefix. */
export type AuthMessageKey = AuthCatalogKey extends `tempest.auth.${infer K}` ? K : never;

/** Every auth sentence by short key, in one language. */
export type AuthText = Readonly<Record<AuthMessageKey, string>>;

const SHORT_KEYS = Object.keys(AUTH_MESSAGES.en).map((key) =>
  key.slice('tempest.auth.'.length)
) as AuthMessageKey[];

/**
 * Builds the short-key sentence record from a key resolver.
 *
 * @param resolve - Returns the sentence of a full `tempest.auth.*` key.
 * @returns Every auth sentence by short key.
 */
export function authTextFrom(resolve: (key: AuthCatalogKey) => string): AuthText {
  const text = {} as Record<AuthMessageKey, string>;
  for (const key of SHORT_KEYS) text[key] = resolve(`tempest.auth.${key}` as AuthCatalogKey);
  return text;
}

const BUILT_IN: Readonly<Record<'pt-BR' | 'en', AuthText>> = {
  'pt-BR': authTextFrom((key) => AUTH_MESSAGES['pt-BR'][key]),
  en: authTextFrom((key) => AUTH_MESSAGES.en[key]),
};

/**
 * The SDK's own auth sentences in one language, without the app catalog:
 * English for `en`/`en-*`, pt-BR for any other tag.
 *
 * @param locale - Any BCP 47 tag. Default `'pt-BR'`.
 * @returns Every auth sentence by short key.
 */
export function builtInAuthText(locale: TempestLocale = DEFAULT_TEMPEST_LOCALE): AuthText {
  return BUILT_IN[tableLocaleOf(locale)];
}
