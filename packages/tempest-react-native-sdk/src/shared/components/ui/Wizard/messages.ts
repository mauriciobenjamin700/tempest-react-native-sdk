import type { MessageTable } from '../internal/messages';

/** Wizard strings, ported from the web SDK `WIZARD_MESSAGES`. */
export const WIZARD_MESSAGES: MessageTable<'next' | 'back' | 'finish' | 'optional'> = {
  'pt-BR': {
    next: 'Avançar',
    back: 'Voltar',
    finish: 'Concluir',
    optional: '(opcional)',
  },
  en: {
    next: 'Next',
    back: 'Back',
    finish: 'Finish',
    optional: '(optional)',
  },
};
