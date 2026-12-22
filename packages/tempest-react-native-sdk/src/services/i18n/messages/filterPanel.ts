import type { MessageTable } from '../tempestLocale';

/** `FilterPanel` defaults: its title and the clear and apply buttons. */
export const FILTER_PANEL_MESSAGES = {
  'pt-BR': {
    'tempest.filterPanel.title': 'Filtros',
    'tempest.filterPanel.clear': 'Limpar filtros',
    'tempest.filterPanel.apply': 'Filtrar',
  },
  en: {
    'tempest.filterPanel.title': 'Filters',
    'tempest.filterPanel.clear': 'Clear filters',
    'tempest.filterPanel.apply': 'Apply filters',
  },
} as const satisfies MessageTable<string>;
