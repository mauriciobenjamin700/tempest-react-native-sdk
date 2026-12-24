import type { MessageTable } from '../tempestLocale';

/**
 * `ErrorPage` defaults: a generic pair, one for a 5xx and one for a 503, plus
 * the action and details labels.
 */
export const ERROR_PAGE_MESSAGES = {
  'pt-BR': {
    'tempest.errorPage.title': 'Algo deu errado',
    'tempest.errorPage.description': 'Ocorreu um erro inesperado. Tente novamente em instantes.',
    'tempest.errorPage.serverTitle': 'Erro no servidor',
    'tempest.errorPage.serverDescription': 'Não foi possível concluir a solicitação agora. Tente novamente.',
    'tempest.errorPage.unavailableTitle': 'Serviço indisponível',
    'tempest.errorPage.unavailableDescription':
      'O serviço está temporariamente fora do ar. Tente novamente em instantes.',
    'tempest.errorPage.retry': 'Tentar de novo',
    'tempest.errorPage.home': 'Voltar ao início',
    'tempest.errorPage.copy': 'Copiar detalhes',
    'tempest.errorPage.copied': 'Copiado!',
  },
  en: {
    'tempest.errorPage.title': 'Something went wrong',
    'tempest.errorPage.description': 'An unexpected error occurred. Please try again shortly.',
    'tempest.errorPage.serverTitle': 'Server error',
    'tempest.errorPage.serverDescription': "We couldn't complete the request right now. Please try again.",
    'tempest.errorPage.unavailableTitle': 'Service unavailable',
    'tempest.errorPage.unavailableDescription': 'The service is temporarily down. Please try again shortly.',
    'tempest.errorPage.retry': 'Try again',
    'tempest.errorPage.home': 'Back to home',
    'tempest.errorPage.copy': 'Copy details',
    'tempest.errorPage.copied': 'Copied!',
  },
} as const satisfies MessageTable<string>;
