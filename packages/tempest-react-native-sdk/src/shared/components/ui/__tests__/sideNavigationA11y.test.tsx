import { render } from '@testing-library/react-native';
import { Platform, StyleSheet, Text } from 'react-native';

import { NavigationRail } from '../NavigationRail';
import { Sidebar } from '../Sidebar';
import { type SidebarEntry } from '../Sidebar/types';

describe('Side navigation accessibility and layout', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test.each(['ios', 'web'] as const)(
    '%s: active item has aria-current="page" while preserving selection state',
    async (os) => {
      Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
      const { getByRole } = await render(
        <NavigationRail
          items={[
            { key: 'home', label: 'Início' },
            { key: 'inbox', label: 'Caixa' },
          ]}
          value="home"
          onChange={jest.fn()}
        />
      );
      const active = getByRole('button', { name: 'Início' });
      const inactive = getByRole('button', { name: 'Caixa' });
      expect(active.props['aria-current']).toBe('page');
      expect(inactive.props['aria-current']).toBeUndefined();
      expect(active).toBeSelected();
      expect(inactive).not.toBeSelected();

      const sidebarEntries: SidebarEntry[] = [
        { key: 'home', label: 'Início' },
        { key: 'inbox', label: 'Caixa' },
      ];
      const sidebar = await render(<Sidebar items={sidebarEntries} value="home" />);
      const sbActive = sidebar.getByRole('button', { name: 'Início' });
      const sbInactive = sidebar.getByRole('button', { name: 'Caixa' });
      expect(sbActive.props['aria-current']).toBe('page');
      expect(sbInactive.props['aria-current']).toBeUndefined();
      expect(sbActive).toBeSelected();
      expect(sbInactive).not.toBeSelected();
    }
  );

  test('includes numeric badges (including 0) in accessible name, even when Sidebar is collapsed', async () => {
    const rail = await render(
      <NavigationRail
        items={[
          { key: 'a', label: 'Início', badge: 3 },
          { key: 'b', label: 'Alertas', badge: 0 },
        ]}
        value="a"
        onChange={jest.fn()}
      />
    );
    expect(rail.getByRole('button', { name: 'Início, 3' })).toBeTruthy();
    expect(rail.getByRole('button', { name: 'Alertas, 0' })).toBeTruthy();

    const sidebar = await render(
      <Sidebar
        collapsed
        items={[{ key: 'a', label: 'Início', badge: 3 }]}
        value="a"
      />
    );
    expect(sidebar.getByRole('button', { name: 'Início, 3' })).toBeTruthy();
    expect(sidebar.queryByText('3')).toBeNull();
  });

  test('NavigationRail omits empty badge, header, and footer slots but renders badge 0', async () => {
    const { getByTestId, getByText } = await render(
      <NavigationRail
        testID="rail"
        items={[
          { key: 'null', label: 'Null', icon: <Text>N</Text>, badge: null },
          { key: 'false', label: 'False', icon: <Text>F</Text>, badge: false },
          { key: 'empty', label: 'Empty', icon: <Text>E</Text>, badge: '' },
          { key: 'zero', label: 'Zero', icon: <Text>Z</Text>, badge: 0 },
        ]}
        value="zero"
        onChange={jest.fn()}
        header={null}
        footer={false}
      />
    );

    const rail = getByTestId('rail');
    // Only the ScrollView child should exist when header and footer are empty
    expect(rail.children).toHaveLength(1);
    expect(getByText('0')).toBeTruthy();
    expect(getByText('N').parent?.children).toHaveLength(1);
    expect(getByText('F').parent?.children).toHaveLength(1);
    expect(getByText('E').parent?.children).toHaveLength(1);
    expect(getByText('Z').parent?.children).toHaveLength(2);
  });

  test('Sidebar omits header={null} and footer={false} boxes', async () => {
    const { getByTestId } = await render(
      <Sidebar
        testID="sb"
        items={[{ key: 'a', label: 'A' }]}
        header={null}
        footer={false}
      />
    );
    expect(getByTestId('sb').children).toHaveLength(1);
  });

  test('NavigationRail keeps role="navigation" on root and scrolls items inside a ScrollView', async () => {
    const { getByLabelText, getByText } = await render(
      <NavigationRail
        items={[{ key: 'home', label: 'Início' }]}
        value="home"
        onChange={jest.fn()}
        header={<Text>H</Text>}
        footer={<Text>F</Text>}
      />
    );
    const root = getByLabelText('Navegação lateral');
    expect(root.props.role).toBe('navigation');
    expect(root.children).toHaveLength(3);
    const scroll = root.children[1];
    expect(typeof scroll).not.toBe('string');
    if (typeof scroll !== 'string') {
      expect(scroll.type).toBe('RCTScrollView');
      expect(scroll.props.showsVerticalScrollIndicator).toBe(false);
    }
    expect(getByText('H')).toBeTruthy();
    expect(getByText('F')).toBeTruthy();
  });

  test('NavigationRail and Sidebar roots use height 100% without flexGrow, and Sidebar rows meet 44dp minHeight', async () => {
    const rail = await render(
      <NavigationRail testID="rail" items={[{ key: 'a', label: 'A' }]} value="a" onChange={jest.fn()} />
    );
    const railStyle = StyleSheet.flatten(rail.getByTestId('rail').props.style);
    expect(railStyle.flexGrow).toBeUndefined();
    expect(railStyle.height).toBe('100%');

    const sidebar = await render(
      <Sidebar testID="sb" items={[{ key: 'a', label: 'A' }]} value="a" />
    );
    const sbStyle = StyleSheet.flatten(sidebar.getByTestId('sb').props.style);
    expect(sbStyle.flexGrow).toBeUndefined();
    expect(sbStyle.height).toBe('100%');

    const rowStyle = StyleSheet.flatten(sidebar.getByRole('button', { name: 'A' }).props.style);
    expect(rowStyle.minHeight).toBe(44);
  });
});
