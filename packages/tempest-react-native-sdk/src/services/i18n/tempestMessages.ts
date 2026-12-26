import { AI_CHAT_MESSAGES } from './messages/aiChat';
import { ANDROID_BACK_MESSAGES } from './messages/androidBack';
import { APP_BAR_MESSAGES } from './messages/appBar';
import { AUDIO_PLAYER_MESSAGES } from './messages/audioPlayer';
import { AUDIO_RECORDER_MESSAGES } from './messages/audioRecorder';
import { AUTH_MESSAGES } from './messages/auth';
import { BARCODE_SCANNER_MESSAGES } from './messages/barcodeScanner';
import { BOOT_SCREEN_MESSAGES } from './messages/bootScreen';
import { BOTTOM_NAVIGATION_MESSAGES } from './messages/bottomNavigation';
import { BOTTOM_SHEET_MESSAGES } from './messages/bottomSheet';
import { CALENDAR_MESSAGES } from './messages/calendar';
import { CAMERA_PREVIEW_MESSAGES } from './messages/cameraPreview';
import { CARD_CHARGE_MESSAGES } from './messages/cardCharge';
import { CAROUSEL_MESSAGES } from './messages/carousel';
import { CHAT_MESSAGES } from './messages/chat';
import { CODE_BLOCK_MESSAGES } from './messages/codeBlock';
import { COMMON_MESSAGES } from './messages/common';
import { CONFIRM_DIALOG_MESSAGES } from './messages/confirmDialog';
import { CONTEXT_MENU_MESSAGES } from './messages/contextMenu';
import { COPY_BUTTON_MESSAGES } from './messages/copyButton';
import { DATE_PICKER_MESSAGES } from './messages/datePicker';
import { DATE_RANGE_MESSAGES } from './messages/dateRange';
import { TEMPEST_MESSAGES_EN } from './messages/en';
import { ERROR_PAGE_MESSAGES } from './messages/errorPage';
import { ERROR_STATE_MESSAGES } from './messages/errorState';
import { FILTER_BAR_MESSAGES } from './messages/filterBar';
import { FILTER_PANEL_MESSAGES } from './messages/filterPanel';
import { LIVE_ROUTE_MAP_MESSAGES, TRAJECTORY_MAP_MESSAGES } from './messages/geo';
import { GOOGLE_SIGN_IN_MESSAGES } from './messages/googleSignIn';
import { HOME_SHELL_MESSAGES } from './messages/homeShell';
import { IMAGE_CROPPER_MESSAGES } from './messages/imageCropper';
import { KANBAN_MESSAGES } from './messages/kanban';
import { LABEL_MESSAGES } from './messages/label';
import { LIGHTBOX_MESSAGES } from './messages/lightbox';
import { LOG_VIEWER_MESSAGES } from './messages/logViewer';
import { MAINTENANCE_PAGE_MESSAGES } from './messages/maintenancePage';
import { MARKDOWN_MESSAGES } from './messages/markdown';
import { MATERIAL_DATE_PICKER_MESSAGES } from './messages/materialDatePicker';
import { NAVIGATION_RAIL_MESSAGES } from './messages/navigationRail';
import { NOT_FOUND_PAGE_MESSAGES } from './messages/notFoundPage';
import { NOTIFICATION_CENTER_MESSAGES } from './messages/notificationCenter';
import { OFFLINE_INDICATOR_MESSAGES } from './messages/offlineIndicator';
import { ONBOARDING_MESSAGES } from './messages/onboarding';
import { PAGINATION_MESSAGES } from './messages/pagination';
import { PASSWORD_INPUT_MESSAGES } from './messages/passwordInput';
import { PERMISSION_PAGE_MESSAGES } from './messages/permissionPage';
import { PICKER_MESSAGES } from './messages/picker';
import { PIX_CHECKOUT_MESSAGES } from './messages/pixCheckout';
import { PROFILE_PAGE_MESSAGES } from './messages/profilePage';
import { PROGRESS_MESSAGES } from './messages/progress';
import { TEMPEST_MESSAGES_PT_BR } from './messages/ptBR';
import { PUSH_ERROR_MESSAGES } from './messages/pushErrors';
import { PUSH_TO_TALK_MESSAGES } from './messages/pushToTalk';
import { RANGE_SLIDER_MESSAGES } from './messages/rangeSlider';
import { SCHEDULER_MESSAGES } from './messages/scheduler';
import { SEARCH_BAR_MESSAGES } from './messages/searchBar';
import { SELECT_MESSAGES } from './messages/select';
import { EDIT_PROFILE_MESSAGES, SETTINGS_SHELL_MESSAGES, USER_PROFILE_CARD_MESSAGES } from './messages/settings';
import { SHARE_MESSAGES } from './messages/share';
import { SIDEBAR_MESSAGES } from './messages/sidebar';
import { SIGNATURE_PAD_MESSAGES } from './messages/signaturePad';
import { SORTABLE_MESSAGES } from './messages/sortable';
import { SPARKLINE_MESSAGES } from './messages/sparkline';
import { SPINNER_MESSAGES } from './messages/spinner';
import { STEP_INDICATOR_MESSAGES } from './messages/stepIndicator';
import { STEPPER_INPUT_MESSAGES } from './messages/stepperInput';
import { STORAGE_FULL_MESSAGES } from './messages/storageFull';
import { TAG_MESSAGES } from './messages/tag';
import { TIME_PICKER_MESSAGES } from './messages/timePicker';
import { TOUR_MESSAGES } from './messages/tour';
import { TRANSFER_MESSAGES } from './messages/transfer';
import { TREE_VIEW_MESSAGES } from './messages/treeView';
import { TRUNCATE_TEXT_MESSAGES } from './messages/truncateText';
import { UPLOAD_MESSAGES } from './messages/upload';
import { VIDEO_PLAYER_MESSAGES } from './messages/videoPlayer';
import { WIZARD_MESSAGES } from './messages/wizard';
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
  APP_BAR_MESSAGES,
  AUDIO_PLAYER_MESSAGES,
  AUDIO_RECORDER_MESSAGES,
  AUTH_MESSAGES,
  BARCODE_SCANNER_MESSAGES,
  BOOT_SCREEN_MESSAGES,
  BOTTOM_NAVIGATION_MESSAGES,
  BOTTOM_SHEET_MESSAGES,
  CALENDAR_MESSAGES,
  CAMERA_PREVIEW_MESSAGES,
  CARD_CHARGE_MESSAGES,
  CAROUSEL_MESSAGES,
  CHAT_MESSAGES,
  CODE_BLOCK_MESSAGES,
  COMMON_MESSAGES,
  CONFIRM_DIALOG_MESSAGES,
  CONTEXT_MENU_MESSAGES,
  COPY_BUTTON_MESSAGES,
  DATE_PICKER_MESSAGES,
  DATE_RANGE_MESSAGES,
  EDIT_PROFILE_MESSAGES,
  ERROR_PAGE_MESSAGES,
  ERROR_STATE_MESSAGES,
  FILTER_BAR_MESSAGES,
  FILTER_PANEL_MESSAGES,
  GOOGLE_SIGN_IN_MESSAGES,
  HOME_SHELL_MESSAGES,
  IMAGE_CROPPER_MESSAGES,
  KANBAN_MESSAGES,
  LABEL_MESSAGES,
  LIGHTBOX_MESSAGES,
  LIVE_ROUTE_MAP_MESSAGES,
  LOG_VIEWER_MESSAGES,
  MAINTENANCE_PAGE_MESSAGES,
  MARKDOWN_MESSAGES,
  MATERIAL_DATE_PICKER_MESSAGES,
  NAVIGATION_RAIL_MESSAGES,
  NOT_FOUND_PAGE_MESSAGES,
  NOTIFICATION_CENTER_MESSAGES,
  OFFLINE_INDICATOR_MESSAGES,
  ONBOARDING_MESSAGES,
  PAGINATION_MESSAGES,
  PASSWORD_INPUT_MESSAGES,
  PERMISSION_PAGE_MESSAGES,
  PICKER_MESSAGES,
  PIX_CHECKOUT_MESSAGES,
  PROFILE_PAGE_MESSAGES,
  PROGRESS_MESSAGES,
  PUSH_ERROR_MESSAGES,
  PUSH_TO_TALK_MESSAGES,
  RANGE_SLIDER_MESSAGES,
  SCHEDULER_MESSAGES,
  SEARCH_BAR_MESSAGES,
  SELECT_MESSAGES,
  SETTINGS_SHELL_MESSAGES,
  SHARE_MESSAGES,
  SIDEBAR_MESSAGES,
  SIGNATURE_PAD_MESSAGES,
  SORTABLE_MESSAGES,
  SPARKLINE_MESSAGES,
  SPINNER_MESSAGES,
  STEP_INDICATOR_MESSAGES,
  STEPPER_INPUT_MESSAGES,
  STORAGE_FULL_MESSAGES,
  TAG_MESSAGES,
  TIME_PICKER_MESSAGES,
  TOUR_MESSAGES,
  TRAJECTORY_MAP_MESSAGES,
  TRANSFER_MESSAGES,
  TREE_VIEW_MESSAGES,
  TRUNCATE_TEXT_MESSAGES,
  UPLOAD_MESSAGES,
  USER_PROFILE_CARD_MESSAGES,
  VIDEO_PLAYER_MESSAGES,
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
