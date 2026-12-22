import type { MessageTable } from '../tempestLocale';

/** `CopyButton` labels, shown when no `children` are given. */
export const COPY_BUTTON_MESSAGES = {
  'pt-BR': {
    'tempest.copyButton.copy': 'Copiar',
    'tempest.copyButton.copied': 'Copiado',
  },
  en: {
    'tempest.copyButton.copy': 'Copy',
    'tempest.copyButton.copied': 'Copied',
  },
} as const satisfies MessageTable<string>;
