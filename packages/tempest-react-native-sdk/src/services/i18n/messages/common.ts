import type { MessageTable } from '../tempestLocale';

/** Shared by the close buttons of `Modal`, `Banner` and the other overlays. */
export const COMMON_MESSAGES = {
  'pt-BR': {
    'tempest.common.close': 'Fechar',
  },
  en: {
    'tempest.common.close': 'Close',
  },
} as const satisfies MessageTable<string>;
