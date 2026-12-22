import { render, screen } from '@testing-library/react-native';

import { withLocale } from '../../__testUtils__/i18n';
import { Kanban, type KanbanProps } from '../index';
import type { KanbanColumn } from '../model';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: unknown) => config,
  GestureDetector: ({ children }: { children: unknown }) => children,
}));

const BOARD: KanbanColumn[] = [
  { id: 'todo', title: 'A fazer', cards: [{ id: '1', content: 'Login' }] },
  { id: 'doing', title: 'Fazendo', cards: [] },
];
const board = (props: Partial<KanbanProps> = {}) => <Kanban columns={BOARD} onMove={jest.fn()} {...props} />;
const card = () => screen.getByTestId('kanban-card-1');

describe('Kanban i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(board());
    expect(screen.getByText('Nenhum card')).toBeTruthy();
    expect(screen.getByLabelText('Quadro')).toBeTruthy();
    expect(card().props.accessibilityActions).toEqual([{ name: 'next', label: 'Mover para a próxima coluna' }]);
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', board()));
    expect(screen.getByText('No cards')).toBeTruthy();
    expect(screen.getByLabelText('Board')).toBeTruthy();
    expect(card().props.accessibilityHint).toBe('Board card — press and hold to drag, or use the actions to move');
    expect(card().props.accessibilityActions).toEqual([{ name: 'next', label: 'Move to next column' }]);
  });

  it('lets the app catalog override the tempest.kanban keys', async () => {
    const es = { 'tempest.kanban.empty': 'Sin tarjetas', 'tempest.kanban.moveNext': 'Mover a la siguiente' };
    await render(withLocale('es', board(), { es }));
    expect(screen.getByText('Sin tarjetas')).toBeTruthy();
    expect(card().props.accessibilityActions).toEqual([{ name: 'next', label: 'Mover a la siguiente' }]);
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', board({ locale: 'en' })));
    expect(screen.getByText('No cards')).toBeTruthy();
    await render(withLocale('en', board({ emptyLabel: 'Vazio', label: 'Tarefas', cardRoleDescription: 'Dica' })));
    expect(screen.getByText('Vazio')).toBeTruthy();
    expect(screen.getByLabelText('Tarefas')).toBeTruthy();
    expect(card().props.accessibilityHint).toBe('Dica');
  });
});
