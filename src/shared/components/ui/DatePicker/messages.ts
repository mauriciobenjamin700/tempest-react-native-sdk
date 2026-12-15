import type { MessageTable } from '../internal/messages';

/** DatePicker strings; the web SDK delegates them to the browser's native input. */
export const DATE_PICKER_MESSAGES: MessageTable<
  'placeholder' | 'done' | 'clear' | 'close' | 'previousYear' | 'nextYear'
> = {
  'pt-BR': {
    placeholder: 'Selecionar',
    done: 'Concluir',
    clear: 'Limpar',
    close: 'Fechar',
    previousYear: 'Ano anterior',
    nextYear: 'Próximo ano',
  },
  en: {
    placeholder: 'Select',
    done: 'Done',
    clear: 'Clear',
    close: 'Close',
    previousYear: 'Previous year',
    nextYear: 'Next year',
  },
};
