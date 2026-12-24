import type { MessageTable } from '../tempestLocale';

/**
 * `Markdown` defaults: the name of the horizontally scrolling table. Fenced
 * code reads the `CodeBlock` and `CopyButton` keys.
 */
export const MARKDOWN_MESSAGES = {
  'pt-BR': {
    'tempest.markdown.table': 'Tabela rolável',
  },
  en: {
    'tempest.markdown.table': 'Scrollable table',
  },
} as const satisfies MessageTable<string>;
