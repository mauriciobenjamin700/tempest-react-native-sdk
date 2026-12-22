import { CALENDAR_MESSAGES } from './messages/calendar';
import { CODE_BLOCK_MESSAGES } from './messages/codeBlock';
import { COMMON_MESSAGES } from './messages/common';
import { CONFIRM_DIALOG_MESSAGES } from './messages/confirmDialog';
import { COPY_BUTTON_MESSAGES } from './messages/copyButton';
import { DATE_PICKER_MESSAGES } from './messages/datePicker';
import { DATE_RANGE_MESSAGES } from './messages/dateRange';
import { TEMPEST_MESSAGES_EN } from './messages/en';
import { ERROR_STATE_MESSAGES } from './messages/errorState';
import { FILTER_BAR_MESSAGES } from './messages/filterBar';
import { FILTER_PANEL_MESSAGES } from './messages/filterPanel';
import { IMAGE_CROPPER_MESSAGES } from './messages/imageCropper';
import { MARKDOWN_MESSAGES } from './messages/markdown';
import { MATERIAL_DATE_PICKER_MESSAGES } from './messages/materialDatePicker';
import { NOTIFICATION_CENTER_MESSAGES } from './messages/notificationCenter';
import { PASSWORD_INPUT_MESSAGES } from './messages/passwordInput';
import { PICKER_MESSAGES } from './messages/picker';
import { TEMPEST_MESSAGES_PT_BR } from './messages/ptBR';
import { RANGE_SLIDER_MESSAGES } from './messages/rangeSlider';
import { SCHEDULER_MESSAGES } from './messages/scheduler';
import { SEARCH_BAR_MESSAGES } from './messages/searchBar';
import { SELECT_MESSAGES } from './messages/select';
import { SIGNATURE_PAD_MESSAGES } from './messages/signaturePad';
import { SPARKLINE_MESSAGES } from './messages/sparkline';
import { STEPPER_INPUT_MESSAGES } from './messages/stepperInput';
import { TIME_PICKER_MESSAGES } from './messages/timePicker';
import { TRANSFER_MESSAGES } from './messages/transfer';
import { UPLOAD_MESSAGES } from './messages/upload';
import type { TempestTableLocale } from './tempestLocale';

/**
 * The tables components resolve through `useTempestText`, one per component
 * (or shared group). Their keys live only here, not in the flat
 * `ptBR.ts`/`en.ts` files, which keep the keys no component reads yet.
 * Internal: exported for the catalog tests, not from a public subpath.
 */
export const COMPONENT_TABLES = [
  CALENDAR_MESSAGES,
  CODE_BLOCK_MESSAGES,
  COMMON_MESSAGES,
  CONFIRM_DIALOG_MESSAGES,
  COPY_BUTTON_MESSAGES,
  DATE_PICKER_MESSAGES,
  DATE_RANGE_MESSAGES,
  ERROR_STATE_MESSAGES,
  FILTER_BAR_MESSAGES,
  FILTER_PANEL_MESSAGES,
  IMAGE_CROPPER_MESSAGES,
  MARKDOWN_MESSAGES,
  MATERIAL_DATE_PICKER_MESSAGES,
  NOTIFICATION_CENTER_MESSAGES,
  PASSWORD_INPUT_MESSAGES,
  PICKER_MESSAGES,
  RANGE_SLIDER_MESSAGES,
  SCHEDULER_MESSAGES,
  SEARCH_BAR_MESSAGES,
  SELECT_MESSAGES,
  SIGNATURE_PAD_MESSAGES,
  SPARKLINE_MESSAGES,
  STEPPER_INPUT_MESSAGES,
  TIME_PICKER_MESSAGES,
  TRANSFER_MESSAGES,
  UPLOAD_MESSAGES,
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
