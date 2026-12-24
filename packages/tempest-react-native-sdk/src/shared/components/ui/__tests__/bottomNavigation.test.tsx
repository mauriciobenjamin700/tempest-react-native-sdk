import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text, View } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { AppShell } from '../AppShell';
import { BottomNavigation } from '../BottomNavigation';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

jest.mock('react-native-safe-area-context', () => {
  const { View: MockView } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    SafeAreaView: ({ edges, ...props }: { edges?: string[] }) => (
      <MockView testID={`safe-area:${(edges ?? []).join(',')}`} {...props} />
    ),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

const ITEMS = [
  { key: 'home', label: 'Início', icon: <Text>H</Text> },
  { key: 'inbox', label: 'Caixa', icon: <Text>C</Text>, badge: 3 },
  { key: 'admin', label: 'Admin', disabled: true },
];

describe('BottomNavigation', () => {
  test('renders a labelled tablist whose active tab is selected', async () => {
    const { getByLabelText, getByRole } = await render(
      <BottomNavigation items={ITEMS} value="home" onChange={jest.fn()} />
    );
    expect(getByLabelText('Navegação principal').props.accessibilityRole).toBe('tablist');
    expect(getByRole('tab', { name: 'Início' })).toBeSelected();
    expect(getByRole('tab', { name: 'Caixa, 3' })).not.toBeSelected();
    expect(getByRole('tab', { name: 'Admin' })).toBeDisabled();
  });

  test('calls onChange with the pressed key and skips disabled items', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <BottomNavigation items={ITEMS} value="home" onChange={onChange} />
    );
    await fireEvent.press(getByRole('tab', { name: 'Caixa, 3' }));
    await fireEvent.press(getByRole('tab', { name: 'Admin' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('inbox');
  });

  test('tints the active label with the accent and hides labels with showLabels={false}', async () => {
    const view = await render(<BottomNavigation items={ITEMS} value="inbox" />);
    expect(StyleSheet.flatten(view.getByText('Caixa').props.style).color).toBe(
      lightTheme.colors.accent
    );
    expect(view.getByText('3')).toBeTruthy();
    await view.rerender(<BottomNavigation items={ITEMS} value="inbox" showLabels={false} />);
    expect(view.queryByText('Caixa')).toBeNull();
    expect(view.getByRole('tab', { name: 'Caixa, 3' })).toBeSelected();
  });

  test('match="route" lights the item whose href covers the current path', async () => {
    const { getByRole } = await render(
      <BottomNavigation
        match="route"
        value="/pacientes/42?tab=2"
        items={[
          { key: 'home', label: 'Painel', href: '/' },
          { key: 'patients', label: 'Pacientes', href: '/pacientes' },
        ]}
      />
    );
    expect(getByRole('tab', { name: 'Pacientes' })).toBeSelected();
    expect(getByRole('tab', { name: 'Painel' })).not.toBeSelected();
  });

  test('takes the landmark name from the app catalog, the locale prop or accessibilityLabel', async () => {
    const fromCatalog = await render(
      withLocale('pt-BR', <BottomNavigation items={ITEMS} value="home" />, {
        'pt-BR': { 'tempest.bottomNavigation.label': 'Abas' },
      })
    );
    expect(fromCatalog.getByLabelText('Abas').props.accessibilityRole).toBe('tablist');
    const english = await render(<BottomNavigation items={ITEMS} value="home" locale="en" />);
    expect(english.getByLabelText('Main navigation').props.accessibilityRole).toBe('tablist');
    const custom = await render(
      <BottomNavigation items={ITEMS} value="home" accessibilityLabel="Seções" />
    );
    expect(custom.getByLabelText('Seções').props.accessibilityRole).toBe('tablist');
  });

  test('pads the bottom inset on its own, but not inside the AppShell slot that already does', async () => {
    const alone = await render(<BottomNavigation items={ITEMS} value="home" />);
    expect(alone.getByTestId('safe-area:bottom,left,right')).toBeTruthy();

    const inShell = await render(
      <AppShell bottomNav={<BottomNavigation items={ITEMS} value="home" />}>
        <View />
      </AppShell>
    );
    expect(inShell.getAllByTestId('safe-area:bottom,left,right')).toHaveLength(1);
    expect(inShell.getByLabelText('Navegação principal').props.accessibilityRole).toBe('tablist');
  });
});
