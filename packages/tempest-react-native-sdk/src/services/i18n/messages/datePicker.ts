import type { MessageTable } from '../tempestLocale';

/**
 * `DatePicker` defaults: the field placeholder, the dialog actions and the
 * year navigation of the `month` mode. Native: the web SDK delegates these to
 * the browser's `<input type="date">`.
 */
export const DATE_PICKER_MESSAGES = {
  'pt-BR': {
    'tempest.datePicker.placeholder': 'Selecionar',
    'tempest.datePicker.done': 'Concluir',
    'tempest.datePicker.clear': 'Limpar',
    'tempest.datePicker.previousYear': 'Ano anterior',
    'tempest.datePicker.nextYear': 'Próximo ano',
  },
  en: {
    'tempest.datePicker.placeholder': 'Select',
    'tempest.datePicker.done': 'Done',
    'tempest.datePicker.clear': 'Clear',
    'tempest.datePicker.previousYear': 'Previous year',
    'tempest.datePicker.nextYear': 'Next year',
  },
} as const satisfies MessageTable<string>;
