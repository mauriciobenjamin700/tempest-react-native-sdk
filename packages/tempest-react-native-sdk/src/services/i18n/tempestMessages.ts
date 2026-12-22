import { AI_CHAT_MESSAGES } from './messages/aiChat';
import { ANDROID_BACK_MESSAGES } from './messages/androidBack';
import { AUDIO_PLAYER_MESSAGES } from './messages/audioPlayer';
import { AUDIO_RECORDER_MESSAGES } from './messages/audioRecorder';
import { AUTH_MESSAGES } from './messages/auth';
import { BARCODE_SCANNER_MESSAGES } from './messages/barcodeScanner';
import { BOOT_SCREEN_MESSAGES } from './messages/bootScreen';
import { CAMERA_PREVIEW_MESSAGES } from './messages/cameraPreview';
import { CARD_CHARGE_MESSAGES } from './messages/cardCharge';
import { CHAT_MESSAGES } from './messages/chat';
import { COMMON_MESSAGES } from './messages/common';
import { CONFIRM_DIALOG_MESSAGES } from './messages/confirmDialog';
import { COPY_BUTTON_MESSAGES } from './messages/copyButton';
import { TEMPEST_MESSAGES_EN } from './messages/en';
import { ERROR_PAGE_MESSAGES } from './messages/errorPage';
import { ERROR_STATE_MESSAGES } from './messages/errorState';
import { GOOGLE_SIGN_IN_MESSAGES } from './messages/googleSignIn';
import { LIVE_ROUTE_MAP_MESSAGES, TRAJECTORY_MAP_MESSAGES } from './messages/geo';
import { HOME_SHELL_MESSAGES } from './messages/homeShell';
import { MAINTENANCE_PAGE_MESSAGES } from './messages/maintenancePage';
import { NOT_FOUND_PAGE_MESSAGES } from './messages/notFoundPage';
import { ONBOARDING_MESSAGES } from './messages/onboarding';
import { PERMISSION_PAGE_MESSAGES } from './messages/permissionPage';
import { PIX_CHECKOUT_MESSAGES } from './messages/pixCheckout';
import { PROFILE_PAGE_MESSAGES } from './messages/profilePage';
import { TEMPEST_MESSAGES_PT_BR } from './messages/ptBR';
import { PUSH_ERROR_MESSAGES } from './messages/pushErrors';
import { PUSH_TO_TALK_MESSAGES } from './messages/pushToTalk';
import { EDIT_PROFILE_MESSAGES, SETTINGS_SHELL_MESSAGES, USER_PROFILE_CARD_MESSAGES } from './messages/settings';
import { SHARE_MESSAGES } from './messages/share';
import { SORTABLE_MESSAGES } from './messages/sortable';
import { STORAGE_FULL_MESSAGES } from './messages/storageFull';
import { VIDEO_PLAYER_MESSAGES } from './messages/videoPlayer';
import type { TempestTableLocale } from './tempestLocale';

/**
 * The tables components resolve through `useTempestText`, one per component
 * (or shared group). Their keys live only here, not in the flat
 * `ptBR.ts`/`en.ts` files, which keep the keys no component reads yet.
 * Internal: exported for the catalog tests, not from a public subpath.
 */
export const COMPONENT_TABLES = [
  AI_CHAT_MESSAGES,
  ANDROID_BACK_MESSAGES,
  AUDIO_PLAYER_MESSAGES,
  AUDIO_RECORDER_MESSAGES,
  AUTH_MESSAGES,
  BARCODE_SCANNER_MESSAGES,
  BOOT_SCREEN_MESSAGES,
  CAMERA_PREVIEW_MESSAGES,
  CARD_CHARGE_MESSAGES,
  CHAT_MESSAGES,
  COMMON_MESSAGES,
  CONFIRM_DIALOG_MESSAGES,
  COPY_BUTTON_MESSAGES,
  EDIT_PROFILE_MESSAGES,
  ERROR_PAGE_MESSAGES,
  ERROR_STATE_MESSAGES,
  GOOGLE_SIGN_IN_MESSAGES,
  HOME_SHELL_MESSAGES,
  LIVE_ROUTE_MAP_MESSAGES,
  MAINTENANCE_PAGE_MESSAGES,
  NOT_FOUND_PAGE_MESSAGES,
  ONBOARDING_MESSAGES,
  PERMISSION_PAGE_MESSAGES,
  PIX_CHECKOUT_MESSAGES,
  PROFILE_PAGE_MESSAGES,
  PUSH_ERROR_MESSAGES,
  PUSH_TO_TALK_MESSAGES,
  SETTINGS_SHELL_MESSAGES,
  SHARE_MESSAGES,
  SORTABLE_MESSAGES,
  STORAGE_FULL_MESSAGES,
  TRAJECTORY_MAP_MESSAGES,
  USER_PROFILE_CARD_MESSAGES,
  VIDEO_PLAYER_MESSAGES,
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
