import type { MessageTable } from '../internal/messages';

/** Pagination strings, ported from the web SDK `PAGINATION_MESSAGES`. */
export const PAGINATION_MESSAGES: MessageTable<
  | 'resultsOne'
  | 'resultsOther'
  | 'pageOf'
  | 'previous'
  | 'next'
  | 'pageSize'
  | 'pageSizeOption'
  | 'goTo'
> = {
  'pt-BR': {
    resultsOne: '{count} resultado',
    resultsOther: '{count} resultados',
    pageOf: 'Página {page} de {total}',
    previous: 'Página anterior',
    next: 'Próxima página',
    pageSize: 'Itens por página',
    pageSizeOption: '{size} / página',
    goTo: 'Página {page}',
  },
  en: {
    resultsOne: '{count} result',
    resultsOther: '{count} results',
    pageOf: 'Page {page} of {total}',
    previous: 'Previous page',
    next: 'Next page',
    pageSize: 'Items per page',
    pageSizeOption: '{size} / page',
    goTo: 'Page {page}',
  },
};
