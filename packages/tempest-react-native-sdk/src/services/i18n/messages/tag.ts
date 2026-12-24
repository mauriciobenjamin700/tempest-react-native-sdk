import type { MessageTable } from '../tempestLocale';

/** `Tag` defaults. */
export const TAG_MESSAGES = {
  'pt-BR': {
    'tempest.tag.remove': 'Remover',
  },
  en: {
    'tempest.tag.remove': 'Remove',
  },
} as const satisfies MessageTable<string>;
