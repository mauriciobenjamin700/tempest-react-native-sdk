import type { MessageTable } from '../tempestLocale';

/** `MaterialDatePicker` (Android) defaults: the empty-state button of each mode. */
export const MATERIAL_DATE_PICKER_MESSAGES = {
  'pt-BR': {
    'tempest.materialDatePicker.selectDate': 'Selecionar data',
    'tempest.materialDatePicker.selectTime': 'Selecionar horário',
  },
  en: {
    'tempest.materialDatePicker.selectDate': 'Select date',
    'tempest.materialDatePicker.selectTime': 'Select time',
  },
} as const satisfies MessageTable<string>;
