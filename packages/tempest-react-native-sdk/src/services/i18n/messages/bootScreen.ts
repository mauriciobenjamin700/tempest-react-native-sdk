import type { MessageTable } from '../tempestLocale';

/** `BootScreen` defaults: the accessible name of its spinner. */
export const BOOT_SCREEN_MESSAGES = {
  'pt-BR': {
    'tempest.bootScreen.label': 'Carregando',
  },
  en: {
    'tempest.bootScreen.label': 'Loading',
  },
} as const satisfies MessageTable<string>;
