import type { MessageTable } from '../tempestLocale';

/** `useAndroidDoubleBackToExit` defaults: the toast of the first back press. */
export const ANDROID_BACK_MESSAGES = {
  'pt-BR': {
    'tempest.androidBack.exitHint': 'Toque em voltar de novo para sair',
  },
  en: {
    'tempest.androidBack.exitHint': 'Press back again to exit',
  },
} as const satisfies MessageTable<string>;
