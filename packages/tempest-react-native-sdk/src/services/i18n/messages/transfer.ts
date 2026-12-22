import type { MessageTable } from '../tempestLocale';

/**
 * `Transfer` defaults. The move labels say "down"/"up" instead of the web
 * "right"/"left" because the native layout stacks the panes. Native keys: the
 * web SDK `Transfer` keeps its strings in the component.
 */
export const TRANSFER_MESSAGES = {
  'pt-BR': {
    'tempest.transfer.sourceTitle': 'Disponíveis',
    'tempest.transfer.targetTitle': 'Selecionados',
    'tempest.transfer.search': 'Buscar',
    'tempest.transfer.toTarget': 'Mover marcados para baixo',
    'tempest.transfer.toSource': 'Mover marcados para cima',
    'tempest.transfer.allToTarget': 'Mover todos para baixo',
    'tempest.transfer.allToSource': 'Mover todos para cima',
    'tempest.transfer.empty': 'Nada aqui',
    'tempest.transfer.noMatches': 'Nenhum resultado',
    'tempest.transfer.selected': '{count} de {total} marcados',
    'tempest.transfer.moved_one': '{count} item movido para {side}',
    'tempest.transfer.moved_other': '{count} itens movidos para {side}',
  },
  en: {
    'tempest.transfer.sourceTitle': 'Available',
    'tempest.transfer.targetTitle': 'Selected',
    'tempest.transfer.search': 'Search',
    'tempest.transfer.toTarget': 'Move checked down',
    'tempest.transfer.toSource': 'Move checked up',
    'tempest.transfer.allToTarget': 'Move all down',
    'tempest.transfer.allToSource': 'Move all up',
    'tempest.transfer.empty': 'Nothing here',
    'tempest.transfer.noMatches': 'No matches',
    'tempest.transfer.selected': '{count} of {total} checked',
    'tempest.transfer.moved_one': '{count} item moved to {side}',
    'tempest.transfer.moved_other': '{count} items moved to {side}',
  },
} as const satisfies MessageTable<string>;
