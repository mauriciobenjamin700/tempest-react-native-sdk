import type { MessageTable } from '../tempestLocale';

/**
 * `ContextMenu` defaults: the label of the `longpress` accessibility action
 * that opens it and the accessible name of the open menu.
 */
export const CONTEXT_MENU_MESSAGES = {
  'pt-BR': {
    'tempest.contextMenu.open': 'Abrir menu',
    'tempest.contextMenu.label': 'Menu de contexto',
  },
  en: {
    'tempest.contextMenu.open': 'Open menu',
    'tempest.contextMenu.label': 'Context menu',
  },
} as const satisfies MessageTable<string>;
