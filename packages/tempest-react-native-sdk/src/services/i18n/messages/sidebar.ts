import type { MessageTable } from '../tempestLocale';

/** `Sidebar` defaults. */
export const SIDEBAR_MESSAGES = {
  'pt-BR': {
    'tempest.sidebar.label': 'Navegação lateral',
  },
  en: {
    'tempest.sidebar.label': 'Side navigation',
  },
} as const satisfies MessageTable<string>;
