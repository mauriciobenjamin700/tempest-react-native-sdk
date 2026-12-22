import type { MessageTable } from '../tempestLocale';

/**
 * `Kanban` defaults. `empty` and `label` are the web SDK's strings; `card` is
 * reworded because the web one describes the keyboard (Space/arrows), while
 * here the screen reader offers the move actions; the `move*` action labels
 * are native additions.
 */
export const KANBAN_MESSAGES = {
  'pt-BR': {
    'tempest.kanban.empty': 'Nenhum card',
    'tempest.kanban.card': 'Card do quadro — segure e arraste, ou use as ações para mover',
    'tempest.kanban.label': 'Quadro',
    'tempest.kanban.moveUp': 'Mover para cima',
    'tempest.kanban.moveDown': 'Mover para baixo',
    'tempest.kanban.movePrevious': 'Mover para a coluna anterior',
    'tempest.kanban.moveNext': 'Mover para a próxima coluna',
  },
  en: {
    'tempest.kanban.empty': 'No cards',
    'tempest.kanban.card': 'Board card — press and hold to drag, or use the actions to move',
    'tempest.kanban.label': 'Board',
    'tempest.kanban.moveUp': 'Move up',
    'tempest.kanban.moveDown': 'Move down',
    'tempest.kanban.movePrevious': 'Move to previous column',
    'tempest.kanban.moveNext': 'Move to next column',
  },
} as const satisfies MessageTable<string>;
