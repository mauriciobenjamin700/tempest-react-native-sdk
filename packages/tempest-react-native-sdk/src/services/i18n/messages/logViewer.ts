import type { MessageTable } from '../tempestLocale';

/** Default labels for `LogViewer` and `LogOverlay`. */
export const LOG_VIEWER_MESSAGES = {
  'pt-BR': {
    'tempest.logViewer.copy': 'Copiar',
    'tempest.logViewer.copied': 'Copiado',
    'tempest.logViewer.clear': 'Limpar',
    'tempest.logViewer.close': 'Fechar',
    'tempest.logViewer.filterPlaceholder': 'Filtrar logs...',
    'tempest.logViewer.empty': 'Nenhum log corresponde ao filtro atual.',
  },
  en: {
    'tempest.logViewer.copy': 'Copy',
    'tempest.logViewer.copied': 'Copied',
    'tempest.logViewer.clear': 'Clear',
    'tempest.logViewer.close': 'Close',
    'tempest.logViewer.filterPlaceholder': 'Filter logs...',
    'tempest.logViewer.empty': 'No logs match the current filter.',
  },
} as const satisfies MessageTable<string>;
