import type { MessageTable } from '../tempestLocale';

/** `BottomNavigation` defaults. */
export const BOTTOM_NAVIGATION_MESSAGES = {
  'pt-BR': {
    'tempest.bottomNavigation.label': 'Navegação principal',
  },
  en: {
    'tempest.bottomNavigation.label': 'Main navigation',
  },
} as const satisfies MessageTable<string>;
