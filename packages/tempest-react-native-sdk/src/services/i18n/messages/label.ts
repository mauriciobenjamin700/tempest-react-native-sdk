import type { MessageTable } from '../tempestLocale';

/** `Label` defaults: the accessible name of the required asterisk. */
export const LABEL_MESSAGES = {
  'pt-BR': {
    'tempest.label.required': 'obrigatório',
  },
  en: {
    'tempest.label.required': 'required',
  },
} as const satisfies MessageTable<string>;
