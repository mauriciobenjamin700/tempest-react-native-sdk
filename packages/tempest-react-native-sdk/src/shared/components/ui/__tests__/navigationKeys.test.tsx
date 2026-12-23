import { fireEvent, render, screen } from '@testing-library/react-native';

import { NavigationRail } from '../NavigationRail';
import { Sidebar, type SidebarEntry } from '../Sidebar';

type AppRoute = '/overview' | '/reports';

describe('navigation key typing', () => {
  test('Sidebar.onChange receives the literal key type of its items', async () => {
    const visited: AppRoute[] = [];
    await render(
      <Sidebar
        items={[
          { key: '/overview', label: 'Visão geral' },
          { key: '/reports', label: 'Relatórios' },
        ]}
        onChange={(key) => visited.push(key)}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Relatórios' }));
    expect(visited).toEqual(['/reports']);
  });

  test('a typed entry list keeps the key type next to sections', async () => {
    const items: SidebarEntry<AppRoute>[] = [
      { type: 'section', key: 'm', label: 'Monitoramento' },
      { key: '/overview', label: 'Visão geral' },
    ];
    const onChange = jest.fn<void, [AppRoute]>();
    await render(<Sidebar items={items} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Visão geral' }));
    expect(onChange).toHaveBeenCalledWith('/overview');
  });

  test('NavigationRail.onChange receives the literal key type of its items', async () => {
    const visited: ('home' | 'search')[] = [];
    await render(
      <NavigationRail
        value="home"
        items={[
          { key: 'home', label: 'Início' },
          { key: 'search', label: 'Busca' },
        ]}
        onChange={(key) => visited.push(key)}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Busca' }));
    expect(visited).toEqual(['search']);
  });

  test('string state still works', async () => {
    let tab = 'home';
    await render(
      <NavigationRail
        value={tab}
        items={[{ key: 'home', label: 'Início' }]}
        onChange={(key) => {
          tab = key;
        }}
      />
    );
    expect(tab).toBe('home');
  });
});
