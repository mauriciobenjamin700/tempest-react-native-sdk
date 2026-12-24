import type { MessageTable } from '../tempestLocale';

/** `Tour` defaults, ported from the web SDK `TOUR_STRINGS`. `{current}`/`{total}` fill the progress. */
export const TOUR_MESSAGES = {
  'pt-BR': {
    'tempest.tour.next': 'Próximo',
    'tempest.tour.back': 'Voltar',
    'tempest.tour.finish': 'Concluir',
    'tempest.tour.skip': 'Pular',
    'tempest.tour.close': 'Fechar tour',
    'tempest.tour.progress': 'Passo {current} de {total}',
  },
  en: {
    'tempest.tour.next': 'Next',
    'tempest.tour.back': 'Back',
    'tempest.tour.finish': 'Done',
    'tempest.tour.skip': 'Skip',
    'tempest.tour.close': 'Close tour',
    'tempest.tour.progress': 'Step {current} of {total}',
  },
} as const satisfies MessageTable<string>;
