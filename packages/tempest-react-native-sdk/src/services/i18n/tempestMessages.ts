import { TEMPEST_MESSAGES_EN } from './messages/en';
import { TEMPEST_MESSAGES_PT_BR } from './messages/ptBR';

/** Keys of the SDK's own sentences, the defaults its components show. */
export type TempestMessageKey = keyof typeof TEMPEST_MESSAGES_PT_BR;

/**
 * The SDK's default texts in the two languages it ships, `pt-BR` and `en`,
 * with the same keys as the web SDK. An app in another language copies these
 * keys into its own catalog; spreading `TEMPEST_MESSAGES.en` is a fine start.
 * Placeholders in braces (`{count}`) are filled by the component.
 *
 * Divergence: the table carries every web key, including the ones of web-only
 * components (install prompt, perf HUD), so a catalog shared with a web app
 * type-checks in both SDKs.
 *
 * @example
 * <I18nProvider locale="es" messages={{ es: { ...TEMPEST_MESSAGES.en, 'tempest.errorState.retry': 'Reintentar' } }}>
 *   <App />
 * </I18nProvider>
 */
export const TEMPEST_MESSAGES: Readonly<Record<'pt-BR' | 'en', Record<TempestMessageKey, string>>> = {
  'pt-BR': TEMPEST_MESSAGES_PT_BR,
  en: TEMPEST_MESSAGES_EN,
};
