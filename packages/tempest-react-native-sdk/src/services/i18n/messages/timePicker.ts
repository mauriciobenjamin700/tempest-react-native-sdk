import type { MessageTable } from '../tempestLocale';

/** `TimePicker` defaults: the names of its columns. */
export const TIME_PICKER_MESSAGES = {
  'pt-BR': {
    'tempest.timePicker.hours': 'Horas',
    'tempest.timePicker.minutes': 'Minutos',
    'tempest.timePicker.period': 'Período',
  },
  en: {
    'tempest.timePicker.hours': 'Hours',
    'tempest.timePicker.minutes': 'Minutes',
    'tempest.timePicker.period': 'Period',
  },
} as const satisfies MessageTable<string>;
