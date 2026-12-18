/** Language of the board's default texts. */
export type KanbanLocale = 'pt-BR' | 'en';

/**
 * Default texts per locale. `empty` and `label` are the web SDK's
 * `tempest.kanban.*` strings; `card` is reworded because the web one describes
 * the keyboard (Space/arrows), while here the screen reader offers the move
 * actions; the action labels are native additions.
 */
export const KANBAN_MESSAGES = {
  'pt-BR': {
    empty: 'Nenhum card',
    card: 'Card do quadro — segure e arraste, ou use as ações para mover',
    label: 'Quadro',
    up: 'Mover para cima',
    down: 'Mover para baixo',
    previous: 'Mover para a coluna anterior',
    next: 'Mover para a próxima coluna',
  },
  en: {
    empty: 'No cards',
    card: 'Board card — press and hold to drag, or use the actions to move',
    label: 'Board',
    up: 'Move up',
    down: 'Move down',
    previous: 'Move to previous column',
    next: 'Move to next column',
  },
} as const;

/** The resolved texts of one locale. */
export type KanbanMessages = (typeof KANBAN_MESSAGES)[KanbanLocale];
