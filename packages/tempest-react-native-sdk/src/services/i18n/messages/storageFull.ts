import type { MessageTable } from '../tempestLocale';

/** `StorageFullError` message, by its `code`. */
export const STORAGE_FULL_MESSAGES = {
  'pt-BR': {
    'tempest.storageFull.message': 'O armazenamento do dispositivo está cheio.',
  },
  en: {
    'tempest.storageFull.message': 'The device storage is full.',
  },
} as const satisfies MessageTable<string>;
