import type { MessageTable } from '../tempestLocale';

/** `TruncateText` defaults. Native addition: the web SDK has no `tempest.truncateText.*` key. */
export const TRUNCATE_TEXT_MESSAGES = {
  'pt-BR': {
    'tempest.truncateText.expand': 'Ver mais',
    'tempest.truncateText.collapse': 'Ver menos',
  },
  en: {
    'tempest.truncateText.expand': 'Show more',
    'tempest.truncateText.collapse': 'Show less',
  },
} as const satisfies MessageTable<string>;
