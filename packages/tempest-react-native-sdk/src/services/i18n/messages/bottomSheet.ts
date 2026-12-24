import type { MessageTable } from '../tempestLocale';

/**
 * `BottomSheet` defaults; its close button reads `tempest.common.close`.
 * `backdrop` names the dimmed area that dismisses the sheet (native addition;
 * the web SDK's `tempest.bottomSheet.handle` stays in the flat catalog).
 */
export const BOTTOM_SHEET_MESSAGES = {
  'pt-BR': {
    'tempest.bottomSheet.backdrop': 'Fechar modal',
  },
  en: {
    'tempest.bottomSheet.backdrop': 'Close sheet',
  },
} as const satisfies MessageTable<string>;
