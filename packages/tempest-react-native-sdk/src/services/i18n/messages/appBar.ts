import type { MessageTable } from '../tempestLocale';

/** `AppBar` defaults. Native addition: the web SDK has no `tempest.appBar.*` key. */
export const APP_BAR_MESSAGES = {
  'pt-BR': {
    'tempest.appBar.back': 'Voltar',
  },
  en: {
    'tempest.appBar.back': 'Back',
  },
} as const satisfies MessageTable<string>;
