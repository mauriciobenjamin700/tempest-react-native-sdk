import type { MessageTable } from '../tempestLocale';

/** `NotFoundPage` defaults. `{path}` is the requested pathname. */
export const NOT_FOUND_PAGE_MESSAGES = {
  'pt-BR': {
    'tempest.notFound.title': 'Página não encontrada',
    'tempest.notFound.description': 'O endereço solicitado não existe ou foi movido.',
    'tempest.notFound.home': 'Voltar ao início',
    'tempest.notFound.back': 'Voltar',
    'tempest.notFound.pathLabel': 'Caminho: {path}',
  },
  en: {
    'tempest.notFound.title': 'Page not found',
    'tempest.notFound.description': "The address you asked for doesn't exist or has moved.",
    'tempest.notFound.home': 'Back to home',
    'tempest.notFound.back': 'Go back',
    'tempest.notFound.pathLabel': 'Path: {path}',
  },
} as const satisfies MessageTable<string>;
