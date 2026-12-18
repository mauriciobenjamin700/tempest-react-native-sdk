import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { activeNavKey } from '../Sidebar/activeNavKey';
import { NavigationRail } from '../NavigationRail';
import { Sidebar } from '../Sidebar';
import { type SidebarEntry } from '../Sidebar/types';

const railItems = [
  { key: 'home', label: 'Início', icon: <Text>H</Text>, badge: 3 },
  { key: 'inbox', label: 'Caixa' },
  { key: 'off', label: 'Desligado', disabled: true },
];

describe('Side navigation', () => {
  describe('NavigationRail', () => {
    test('marks the active item and reports presses with the item key', async () => {
      const onChange = jest.fn();
      const { getByRole, getByText } = await render(
        <NavigationRail items={railItems} value="home" onChange={onChange} />
      );
      expect(getByRole('button', { name: 'Início, 3' })).toBeSelected();
      expect(getByRole('button', { name: 'Caixa' })).not.toBeSelected();
      expect(getByText('3')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: 'Caixa' }));
      expect(onChange).toHaveBeenCalledWith('inbox');
    });

    test('disabled items do not fire and labelVisibility hides labels', async () => {
      const onChange = jest.fn();
      const { getByRole, queryByText } = await render(
        <NavigationRail
          items={railItems}
          value="home"
          onChange={onChange}
          labelVisibility="selected"
        />
      );
      expect(queryByText('Início')).toBeTruthy();
      expect(queryByText('Caixa')).toBeNull();
      const off = getByRole('button', { name: 'Desligado' });
      expect(off).toBeDisabled();
      await fireEvent.press(off);
      expect(onChange).not.toHaveBeenCalled();
    });

    test('plain-string header and footer render as themed text', async () => {
      const { getByText } = await render(
        <NavigationRail
          items={railItems}
          value="home"
          onChange={jest.fn()}
          header="Admin"
          footer="v1"
        />
      );
      expect(StyleSheet.flatten(getByText('Admin').props.style).color).toBe(lightTheme.colors.text);
      expect(StyleSheet.flatten(getByText('v1').props.style).color).toBe(lightTheme.colors.text);
    });

    test('a plain-string emoji icon renders as text', async () => {
      const { getByText } = await render(
        <NavigationRail items={[{ key: 'a', label: 'A', icon: '🏠' }]} value="a" onChange={jest.fn()} />
      );
      expect(StyleSheet.flatten(getByText('🏠').props.style).color).toBe(lightTheme.colors.text);
    });
  });

  describe('Sidebar', () => {
    test('a plain-string emoji icon renders as text', async () => {
      const { getByText } = await render(
        <Sidebar items={[{ key: 'a', label: 'A', icon: '📦' }]} value="a" onChange={jest.fn()} />
      );
      expect(StyleSheet.flatten(getByText('📦').props.style).color).toBe(lightTheme.colors.text);
    });

    const entries: SidebarEntry[] = [
      { key: 'overview', label: 'Visão geral', href: '/dashboard' },
      { type: 'section', key: 'mon', label: 'Monitoramento' },
      { key: 'tips', label: 'Dicas', href: '/dashboard/tips' },
      { type: 'separator', key: 'sep' },
      { key: 'settings', label: 'Ajustes', href: '/settings' },
    ];

    test('renders sections as labelled groups and fires onChange', async () => {
      const onChange = jest.fn();
      const { getByRole, getByText, getByLabelText } = await render(
        <Sidebar items={entries} value="overview" onChange={onChange} />
      );
      expect(getByLabelText('Monitoramento').props.role).toBe('group');
      expect(getByText('Monitoramento')).toBeTruthy();
      expect(getByRole('button', { name: 'Visão geral' })).toBeSelected();
      await fireEvent.press(getByRole('button', { name: 'Ajustes' }));
      expect(onChange).toHaveBeenCalledWith('settings');
    });

    test('match="route" lights the longest covering href', async () => {
      const { getByRole } = await render(
        <Sidebar items={entries} match="route" value="/dashboard/tips/42?x=1" />
      );
      expect(getByRole('button', { name: 'Dicas' })).toBeSelected();
      expect(getByRole('button', { name: 'Visão geral' })).not.toBeSelected();
    });

    test('collapsed hides labels but keeps accessible names and switches width', async () => {
      const { getByRole, queryByText, getByTestId } = await render(
        <Sidebar testID="sb" items={entries} collapsed collapsedWidth="72px" />
      );
      expect(queryByText('Dicas')).toBeNull();
      expect(getByRole('button', { name: 'Dicas' })).toBeTruthy();
      expect(StyleSheet.flatten(getByTestId('sb').props.style).width).toBe(72);
    });

    test('the item list scrolls so rows past a short landscape window stay reachable', async () => {
      const { getByLabelText, getByText } = await render(
        <Sidebar items={entries} header={<Text>topo</Text>} footer={<Text>fim</Text>} />
      );
      const nav = getByLabelText('Navegação lateral');
      expect(nav.type).toBe('RCTScrollView');
      expect(nav.props.role).toBe('navigation');
      expect(getByText('topo')).toBeTruthy();
      expect(getByText('fim')).toBeTruthy();
    });

    test('plain-string header and footer render as themed text', async () => {
      const { getByText } = await render(
        <Sidebar items={entries} header="Admin" footer="© 2026" />
      );
      expect(StyleSheet.flatten(getByText('Admin').props.style).color).toBe(lightTheme.colors.text);
      expect(StyleSheet.flatten(getByText('© 2026').props.style).color).toBe(
        lightTheme.colors.text
      );
    });
  });

  test('activeNavKey follows the web SDK rules', () => {
    const keys = ['/', '/dashboard', '/dashboard/tips', '/users'];
    expect(activeNavKey('/dashboard/tips/42', keys)).toBe('/dashboard/tips');
    expect(activeNavKey('/dashboard/tip', keys)).toBe('/dashboard');
    expect(activeNavKey('/users-admin', keys)).toBe('');
    expect(activeNavKey('/users/#top', keys)).toBe('/users');
    expect(activeNavKey('/', keys)).toBe('/');
  });
});
