import { fireEvent, render, screen } from '@testing-library/react-native';

import type { NotificationItem } from '../../../hooks/useNotificationInbox';
import { FilterBar, type FilterBarProps } from '../FilterBar';
import { describeFilter } from '../FilterBar/filterModel';
import { FilterPanel, type FilterPanelProps } from '../FilterPanel';
import { NotificationCenter, type NotificationCenterProps } from '../NotificationCenter';
import { Sparkline, type SparklineProps } from '../Sparkline';
import { Transfer, type TransferProps } from '../Transfer';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const FIELDS = [{ name: 'total', label: 'Total', type: 'number' as const }];
const NOW = 1_700_000_000_000;
const ITEMS: NotificationItem[] = [{ id: 'n1', title: 'Pedido', receivedAt: NOW - 5 * 60_000 }];

const bar = (props: Partial<FilterBarProps> = {}) => (
  <FilterBar fields={FIELDS} value={[{ field: 'total', operator: 'gt', value: '10' }]} onChange={jest.fn()} {...props} />
);
const panel = (props: Partial<FilterPanelProps> = {}) => (
  <FilterPanel onApply={jest.fn()} onClear={jest.fn()} {...props}>
    {null}
  </FilterPanel>
);
const transfer = (props: Partial<TransferProps> = {}) => (
  <Transfer items={[{ id: 'a', label: 'A' }]} value={[]} onChange={jest.fn()} {...props} />
);
const center = (props: Partial<NotificationCenterProps> = {}) => (
  <NotificationCenter items={ITEMS} now={NOW} onDismiss={jest.fn()} {...props} />
);
const spark = (props: Partial<SparklineProps> = {}) => <Sparkline data={[3, 1]} {...props} />;

describe('FilterBar i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(bar());
    expect(screen.getByText('Total maior que 10')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remover filtro: Total maior que 10' })).toBeTruthy();
    await render(withLocale('en', bar()));
    expect(screen.getByText('Total greater than 10')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeTruthy();
  });

  it('lets the app catalog override any key, operators included', async () => {
    await render(
      withLocale('es', bar(), {
        es: { 'tempest.filterBar.operators.gt': 'mayor que', 'tempest.filterBar.clear': 'Borrar filtros' },
      })
    );
    expect(screen.getByText('Total mayor que 10')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Borrar filtros' })).toBeTruthy();
  });

  it('gives the locale prop precedence, and describeFilter takes any tag', async () => {
    await render(withLocale('pt-BR', bar({ locale: 'en' })));
    await fireEvent.press(screen.getByRole('button', { name: '+ Add filter' }));
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    expect(describeFilter({ field: 'total', operator: 'lt', value: '1' }, FIELDS, 'en-GB')).toBe('Total less than 1');
  });
});

describe('FilterPanel i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(panel());
    expect(screen.getByRole('button', { name: 'Filtrar' })).toBeTruthy();
    await render(withLocale('en', panel()));
    expect(screen.getByRole('button', { name: 'Apply filters' })).toBeTruthy();
  });

  it('lets the app catalog override the key; the locale and labels props win', async () => {
    await render(withLocale('es', panel(), { es: { 'tempest.filterPanel.apply': 'Aplicar' } }));
    expect(screen.getByRole('button', { name: 'Aplicar' })).toBeTruthy();
    await render(withLocale('pt-BR', panel({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeTruthy();
    await render(withLocale('en', panel({ labels: { apply: 'Buscar' } })));
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeTruthy();
  });
});

describe('Transfer i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(transfer());
    expect(screen.getByText('Disponíveis')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mover todos para baixo' })).toBeTruthy();
    await render(withLocale('en', transfer()));
    expect(screen.getByText('Available')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Move all down' })).toBeTruthy();
  });

  it('lets the app catalog override the key; the locale and title props win', async () => {
    await render(withLocale('es', transfer(), { es: { 'tempest.transfer.sourceTitle': 'Disponibles' } }));
    expect(screen.getByText('Disponibles')).toBeTruthy();
    await render(withLocale('pt-BR', transfer({ locale: 'en', targetTitle: 'Escolhidos' })));
    expect(screen.getByText('Available')).toBeTruthy();
    expect(screen.getByText('Escolhidos')).toBeTruthy();
  });
});

describe('NotificationCenter i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(center());
    expect(screen.getByRole('heading', { name: 'Notificações' })).toBeTruthy();
    expect(screen.getByText('5 min atrás')).toBeTruthy();
    await render(withLocale('en', center()));
    expect(screen.getByRole('heading', { name: 'Notifications' })).toBeTruthy();
    expect(screen.getByLabelText('1 unread')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Dismiss: Pedido' })).toBeTruthy();
    expect(screen.getByText('5m ago')).toBeTruthy();
  });

  it('lets the app catalog override the key; the locale prop (legacy codes too) wins', async () => {
    await render(withLocale('es', center(), { es: { 'tempest.notifications.title': 'Notificaciones' } }));
    expect(screen.getByRole('heading', { name: 'Notificaciones' })).toBeTruthy();
    await render(withLocale('en', center({ locale: 'pt' })));
    expect(screen.getByRole('heading', { name: 'Notificações' })).toBeTruthy();
    await render(withLocale('pt-BR', center({ locale: 'en-US' })));
    expect(screen.getByRole('heading', { name: 'Notifications' })).toBeTruthy();
  });
});

describe('Sparkline i18n', () => {
  it('describes in pt-BR with no provider and in English under an en provider', async () => {
    await render(spark());
    expect(screen.getByRole('image').props.accessibilityLabel).toContain('descendo');
    await render(withLocale('en', spark()));
    expect(screen.getByRole('image').props.accessibilityLabel).toContain('falling');
  });

  it('lets the app catalog override the key; the locale prop wins', async () => {
    await render(withLocale('es', spark(), { es: { 'tempest.sparkline.down': 'bajando' } }));
    expect(screen.getByRole('image').props.accessibilityLabel).toContain('bajando');
    await render(withLocale('pt-BR', spark({ locale: 'en' })));
    expect(screen.getByRole('image').props.accessibilityLabel).toContain('falling');
  });
});
