import type { MessageTable } from '../tempestLocale';

/**
 * `Combobox` and `MultiSelect` defaults, plus the native bottom sheet they
 * and `Select` open (search box, backdrop). The sheet's close button reads
 * `tempest.common.close`.
 */
export const PICKER_MESSAGES = {
  'pt-BR': {
    'tempest.picker.placeholder': 'Selecione',
    'tempest.picker.empty': 'Nenhuma opção encontrada',
    'tempest.picker.remove': 'Remover {label}',
    'tempest.picker.search': 'Buscar...',
    'tempest.picker.searchIn': 'Buscar em {label}',
    'tempest.picker.searchOption': 'Buscar opção',
    'tempest.picker.closeList': 'Fechar lista',
  },
  en: {
    'tempest.picker.placeholder': 'Select',
    'tempest.picker.empty': 'No options found',
    'tempest.picker.remove': 'Remove {label}',
    'tempest.picker.search': 'Search...',
    'tempest.picker.searchIn': 'Search {label}',
    'tempest.picker.searchOption': 'Search option',
    'tempest.picker.closeList': 'Close list',
  },
} as const satisfies MessageTable<string>;
