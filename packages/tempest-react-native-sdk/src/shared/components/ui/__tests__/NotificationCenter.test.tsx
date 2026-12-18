import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import type { NotificationItem } from '../../../hooks/useNotificationInbox';

import { NotificationCenter, type NotificationCenterProps } from '../NotificationCenter';

const NOW = 1_700_000_000_000;
const ITEMS: NotificationItem[] = [
  { id: 'n1', title: 'Pedido enviado', body: 'Chega amanhã', receivedAt: NOW - 5 * 60_000 },
  { id: 'n2', title: 'Pagamento aprovado', receivedAt: NOW - 2 * 3_600_000, read: true },
];

async function renderCenter(props: Partial<NotificationCenterProps> = {}) {
  await render(<NotificationCenter items={ITEMS} now={NOW} {...props} />);
}

describe('NotificationCenter', () => {
  it('renders the default header, unread badge, entries and relative times', async () => {
    await renderCenter();
    expect(screen.getByRole('heading', { name: 'Notificações' })).toBeOnTheScreen();
    expect(screen.getByLabelText('1 não lidas')).toBeOnTheScreen();
    expect(screen.getByText('Pedido enviado')).toBeOnTheScreen();
    expect(screen.getByText('Chega amanhã')).toBeOnTheScreen();
    expect(screen.getByText('5 min atrás')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('activates an unread entry: marks it read and selects it', async () => {
    const onSelect = jest.fn();
    const onMarkRead = jest.fn();
    await renderCenter({ onSelect, onMarkRead });
    await fireEvent.press(
      screen.getByRole('button', { name: 'Não lida, Pedido enviado, Chega amanhã' })
    );
    expect(onMarkRead).toHaveBeenCalledWith('n1');
    expect(onSelect).toHaveBeenCalledWith(ITEMS[0]);

    await fireEvent.press(screen.getByRole('button', { name: 'Pagamento aprovado' }));
    expect(onMarkRead).toHaveBeenCalledTimes(1);
  });

  it('marks all read and dismisses one entry', async () => {
    const onMarkAllRead = jest.fn();
    const onDismiss = jest.fn();
    await renderCenter({ onMarkAllRead, onDismiss });
    await fireEvent.press(screen.getByRole('button', { name: 'Marcar todas como lidas' }));
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Descartar: Pagamento aprovado' }));
    expect(onDismiss).toHaveBeenCalledWith('n2');
  });

  it('hides the mark-all action when everything is read', async () => {
    await renderCenter({ items: [ITEMS[1]], onMarkAllRead: jest.fn() });
    expect(screen.queryByRole('button', { name: 'Marcar todas como lidas' })).toBeNull();
  });

  it('drops the header with title null and renders icons', async () => {
    await renderCenter({ title: null, renderIcon: (item) => <Text>{`icon-${item.id}`}</Text> });
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('icon-n1')).toBeOnTheScreen();
  });

  it('omits the icon container when renderIcon returns null', async () => {
    await renderCenter({ renderIcon: () => null });
    expect(screen.getByTestId('notification-n1').children).toHaveLength(1);
  });

  it('switches strings and timestamps with locale en', async () => {
    await renderCenter({ locale: 'en', onDismiss: jest.fn() });
    expect(screen.getByRole('heading', { name: 'Notifications' })).toBeOnTheScreen();
    expect(screen.getByLabelText('1 unread')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Dismiss: Pedido enviado' })).toBeOnTheScreen();
  });

  it('shows the default empty state or a custom one', async () => {
    await renderCenter({ items: [] });
    expect(screen.getByText('Nenhuma notificação')).toBeOnTheScreen();
  });

  it('renders a text emptyState inside a Text', async () => {
    await renderCenter({ items: [], emptyState: 'Tudo limpo' });
    expect(screen.getByText('Tudo limpo')).toBeOnTheScreen();
  });
});
