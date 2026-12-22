import type { MessageTable } from '../tempestLocale';

/** `useSortable` defaults: the hint read on each item. */
export const SORTABLE_MESSAGES = {
  'pt-BR': {
    'tempest.sortable.roleDescription': 'Item reordenável',
  },
  en: {
    'tempest.sortable.roleDescription': 'Sortable item',
  },
} as const satisfies MessageTable<string>;
