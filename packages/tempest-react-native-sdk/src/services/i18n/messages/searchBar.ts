import type { MessageTable } from '../tempestLocale';

/** `SearchBar` defaults. `label` names the input when no placeholder is given. */
export const SEARCH_BAR_MESSAGES = {
  'pt-BR': {
    'tempest.searchBar.clear': 'Limpar busca',
    'tempest.searchBar.placeholder': 'Buscar...',
    'tempest.searchBar.label': 'Buscar',
  },
  en: {
    'tempest.searchBar.clear': 'Clear search',
    'tempest.searchBar.placeholder': 'Search...',
    'tempest.searchBar.label': 'Search',
  },
} as const satisfies MessageTable<string>;
