import { APP_BAR_MESSAGES } from './messages/appBar';
import { BOTTOM_SHEET_MESSAGES } from './messages/bottomSheet';
import { CAROUSEL_MESSAGES } from './messages/carousel';
import { COMMON_MESSAGES } from './messages/common';
import { CONFIRM_DIALOG_MESSAGES } from './messages/confirmDialog';
import { COPY_BUTTON_MESSAGES } from './messages/copyButton';
import { TEMPEST_MESSAGES_EN } from './messages/en';
import { ERROR_STATE_MESSAGES } from './messages/errorState';
import { KANBAN_MESSAGES } from './messages/kanban';
import { LIGHTBOX_MESSAGES } from './messages/lightbox';
import { NAVIGATION_RAIL_MESSAGES } from './messages/navigationRail';
import { OFFLINE_INDICATOR_MESSAGES } from './messages/offlineIndicator';
import { PAGINATION_MESSAGES } from './messages/pagination';
import { PROGRESS_MESSAGES } from './messages/progress';
import { TEMPEST_MESSAGES_PT_BR } from './messages/ptBR';
import { SIDEBAR_MESSAGES } from './messages/sidebar';
import { SPINNER_MESSAGES } from './messages/spinner';
import { STEP_INDICATOR_MESSAGES } from './messages/stepIndicator';
import { TAG_MESSAGES } from './messages/tag';
import { TOUR_MESSAGES } from './messages/tour';
import { TREE_VIEW_MESSAGES } from './messages/treeView';
import { TRUNCATE_TEXT_MESSAGES } from './messages/truncateText';
import { WIZARD_MESSAGES } from './messages/wizard';
import type { TempestTableLocale } from './tempestLocale';

/**
 * The tables components resolve through `useTempestText`, one per component
 * (or shared group). Their keys live only here, not in the flat
 * `ptBR.ts`/`en.ts` files, which keep the keys no component reads yet.
 * Internal: exported for the catalog tests, not from a public subpath.
 */
export const COMPONENT_TABLES = [
  APP_BAR_MESSAGES,
  BOTTOM_SHEET_MESSAGES,
  CAROUSEL_MESSAGES,
  COMMON_MESSAGES,
  CONFIRM_DIALOG_MESSAGES,
  COPY_BUTTON_MESSAGES,
  ERROR_STATE_MESSAGES,
  KANBAN_MESSAGES,
  LIGHTBOX_MESSAGES,
  NAVIGATION_RAIL_MESSAGES,
  OFFLINE_INDICATOR_MESSAGES,
  PAGINATION_MESSAGES,
  PROGRESS_MESSAGES,
  SIDEBAR_MESSAGES,
  SPINNER_MESSAGES,
  STEP_INDICATOR_MESSAGES,
  TAG_MESSAGES,
  TOUR_MESSAGES,
  TREE_VIEW_MESSAGES,
  TRUNCATE_TEXT_MESSAGES,
  WIZARD_MESSAGES,
] as const;

type TableKey<T> = T extends { 'pt-BR': infer R } ? keyof R & string : never;

/** Keys of the SDK's own sentences, the defaults its components show. */
export type TempestMessageKey =
  | keyof typeof TEMPEST_MESSAGES_PT_BR
  | TableKey<(typeof COMPONENT_TABLES)[number]>;

/**
 * Merges the flat catalog of one language with every component table.
 *
 * @param flat - The flat catalog of that language.
 * @param locale - The language.
 * @returns Every SDK sentence in that language.
 */
function mergeCatalog(
  flat: Readonly<Record<string, string>>,
  locale: TempestTableLocale
): Record<TempestMessageKey, string> {
  return Object.assign({}, flat, ...COMPONENT_TABLES.map((table) => table[locale])) as Record<
    TempestMessageKey,
    string
  >;
}

/**
 * The SDK's default texts in the two languages it ships, `pt-BR` and `en`,
 * with the same keys as the web SDK. An app in another language copies these
 * keys into its own catalog; spreading `TEMPEST_MESSAGES.en` is a fine start.
 * Placeholders in braces (`{count}`) are filled by the component.
 *
 * `I18nProvider` does not merge this table into the app's catalog: a
 * component that finds no `tempest.*` key in the catalog falls back to its own
 * built-in sentence in the provider's language (English for `en`/`en-*`,
 * pt-BR otherwise). Put a key in the catalog only to change it.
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
export const TEMPEST_MESSAGES: Readonly<Record<TempestTableLocale, Record<TempestMessageKey, string>>> = {
  'pt-BR': mergeCatalog(TEMPEST_MESSAGES_PT_BR, 'pt-BR'),
  en: mergeCatalog(TEMPEST_MESSAGES_EN, 'en'),
};
