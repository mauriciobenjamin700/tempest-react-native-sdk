import { act, fireEvent, render } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { AppBar } from '../AppBar';
import { AppShell } from '../AppShell';
import { Page } from '../Page';
import { SafeArea } from '../SafeArea';

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

async function setWindowWidth(width: number): Promise<void> {
  const metrics = { width, height: 800, scale: 1, fontScale: 1 };
  await act(async () => {
    Dimensions.set({ window: metrics, screen: metrics });
  });
}

describe('App shell components', () => {
  afterEach(async () => {
    await setWindowWidth(390);
  });

  describe('AppBar', () => {
    test('renders the title as a header and fires onBack from the back button', async () => {
      const onBack = jest.fn();
      const { getByRole } = await render(
        <AppBar title="Perfil" showBack onBack={onBack} backLabel="Retornar" />
      );
      expect(getByRole('header', { name: 'Perfil' })).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: 'Retornar' }));
      expect(onBack).toHaveBeenCalledTimes(1);
    });

    test('leading replaces the back button and brand; tone paints the bar', async () => {
      const { queryByRole, getByText, getByTestId } = await render(
        <AppBar
          testID="bar"
          title="Início"
          showBack
          brand="Marca"
          leading={<Text>custom</Text>}
          tone="primary"
          safeArea={false}
        />
      );
      expect(getByText('custom')).toBeTruthy();
      expect(queryByRole('button')).toBeNull();
      expect(StyleSheet.flatten(getByTestId('bar').props.style).backgroundColor).toBe(
        lightTheme.colors.primarySolid
      );
      expect(StyleSheet.flatten(getByText('Início').props.style).color).toBe(
        lightTheme.colors.primaryOnSolid
      );
    });

    test('the back button reaches the 48dp touch target through hitSlop', async () => {
      const { getByRole } = await render(<AppBar title="X" showBack onBack={jest.fn()} />);
      expect(getByRole('button', { name: 'Voltar' }).props.hitSlop).toBe(4);
    });

    test('a plain-string actions slot renders as themed text', async () => {
      const { getByText } = await render(<AppBar title="X" actions="Ações" safeArea={false} />);
      expect(StyleSheet.flatten(getByText('Ações').props.style).color).toBe(lightTheme.colors.text);
    });

    test('a plain-string leading slot renders as themed text', async () => {
      const { getByText } = await render(<AppBar title="X" leading="Menu" safeArea={false} />);
      expect(StyleSheet.flatten(getByText('Menu').props.style).color).toBe(lightTheme.colors.text);
    });

    test('brand next to a title keeps its width and stays on one line', async () => {
      const { getByText } = await render(<AppBar title="Pedidos" brand="Tempest" safeArea={false} />);
      const brand = getByText('Tempest');
      expect(StyleSheet.flatten(brand.props.style).flex).toBeUndefined();
      expect(StyleSheet.flatten(brand.props.style).flexShrink).toBe(0);
      expect(brand.props.numberOfLines).toBe(1);
    });

    test('on native showBack without onBack renders no dead back button', async () => {
      const { queryByRole } = await render(<AppBar title="X" showBack safeArea={false} />);
      expect(queryByRole('button', { name: 'Voltar' })).toBeNull();
    });

    test('pads the top and horizontal safe-area edges when safeArea is on', async () => {
      const { getByTestId } = await render(<AppBar testID="bar" title="X" />);
      expect(getByTestId('bar').props.edges).toEqual(['top', 'left', 'right']);
    });
  });

  describe('Page', () => {
    test('renders header slots, toolbar, text content and footer with the main role', async () => {
      const { getByRole, getByText, getByTestId } = await render(
        <Page testID="page" title="Pedidos" description="Acompanhe" toolbar="Filtros" footer="Rodapé">
          Total: {3}
        </Page>
      );
      expect(getByRole('header', { name: 'Pedidos' })).toBeTruthy();
      expect(getByText('Acompanhe')).toBeTruthy();
      expect(getByText('Filtros')).toBeTruthy();
      expect(getByText('Total: 3')).toBeTruthy();
      expect(getByText('Rodapé')).toBeTruthy();
      expect(getByTestId('page').props.role).toBe('main');
    });
  });

  describe('AppShell', () => {
    const shell = (
      <AppShell
        navbar={<Text>nav</Text>}
        sidebar={<Text>side</Text>}
        bottomNav={<Text>bottom</Text>}
        footer={<Text>foot</Text>}>
        <Page testID="page" title="Painel" />
      </AppShell>
    );

    test('shows the bottom nav on a phone and the sidebar on a wide window', async () => {
      await setWindowWidth(390);
      const { queryByText } = await render(shell);
      expect(queryByText('bottom')).toBeTruthy();
      expect(queryByText('side')).toBeNull();
      expect(queryByText('nav')).toBeTruthy();
      expect(queryByText('foot')).toBeTruthy();

      await setWindowWidth(1024);
      expect(queryByText('bottom')).toBeNull();
      expect(queryByText('side')).toBeTruthy();
    });

    test('plain-string navbar, footer and children render as themed text', async () => {
      const { getByText } = await render(
        <AppShell navbar="Topo" footer="© 2026">
          conteúdo
        </AppShell>
      );
      for (const text of ['Topo', '© 2026', 'conteúdo']) {
        expect(StyleSheet.flatten(getByText(text).props.style).color).toBe(lightTheme.colors.text);
      }
    });

    test('plain-string sidebar and bottomNav render as themed text', async () => {
      const { getByText, rerender } = await render(
        <AppShell sidebar="Lateral" bottomNav="Inferior">
          x
        </AppShell>
      );
      expect(StyleSheet.flatten(getByText('Inferior').props.style).color).toBe(
        lightTheme.colors.text
      );
      await setWindowWidth(1024);
      await rerender(
        <AppShell sidebar="Lateral" bottomNav="Inferior">
          x
        </AppShell>
      );
      expect(StyleSheet.flatten(getByText('Lateral').props.style).color).toBe(
        lightTheme.colors.text
      );
    });

    test('the sidebar slot adds no border of its own (Sidebar and rail draw theirs)', async () => {
      await setWindowWidth(1024);
      const { toJSON } = await render(<AppShell sidebar={<Text>side</Text>}>x</AppShell>);
      expect(JSON.stringify(toJSON())).not.toContain('borderRightWidth');
    });

    test('a Page inside the shell drops its own main role', async () => {
      const { getByTestId } = await render(shell);
      expect(getByTestId('page').props.role).toBeUndefined();
    });
  });

  describe('SafeArea', () => {
    test('wraps plain-text children in themed text', async () => {
      const { getByText } = await render(<SafeArea>área segura</SafeArea>);
      expect(StyleSheet.flatten(getByText('área segura').props.style).color).toBe(
        lightTheme.colors.text
      );
    });

    test('forwards the chosen edges', async () => {
      const { getByTestId } = await render(
        <SafeArea testID="safe" edges={['top', 'bottom']}>
          <Text>x</Text>
        </SafeArea>
      );
      expect(getByTestId('safe').props.edges).toEqual(['top', 'bottom']);
    });
  });
});
