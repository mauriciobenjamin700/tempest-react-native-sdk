import type { MessageTable } from '../internal/messages';

/** DatePicker strings; the web SDK delegates them to the browser's native input. */
export const DATE_PICKER_MESSAGES: MessageTable<
  'placeholder' | 'done' | 'clear' | 'previousYear' | 'nextYear'
> = {
  'pt-BR': {
    placeholder: 'Selecionar',
    done: 'Concluir',
    clear: 'Limpar',
    previousYear: 'Ano anterior',
    nextYear: 'Próximo ano',
  },
  en: {
    placeholder: 'Select',
    done: 'Done',
    clear: 'Clear',
    previousYear: 'Previous year',
    nextYear: 'Next year',
  },
};
