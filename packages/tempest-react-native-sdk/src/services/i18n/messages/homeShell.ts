import type { MessageTable } from '../tempestLocale';

/** `HomeShellScreen` defaults. `{name}` is the user's display name. */
export const HOME_SHELL_MESSAGES = {
  'pt-BR': {
    'tempest.homeShell.subtitle': 'Explore recursos, componentes e preferências do aplicativo.',
    'tempest.homeShell.greeting': 'Olá, {name}',
    'tempest.homeShell.quickActions': 'Ações rápidas',
  },
  en: {
    'tempest.homeShell.subtitle': 'Explore the app features, components and preferences.',
    'tempest.homeShell.greeting': 'Hi, {name}',
    'tempest.homeShell.quickActions': 'Quick actions',
  },
} as const satisfies MessageTable<string>;
