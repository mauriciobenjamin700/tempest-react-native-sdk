import { act, fireEvent, render } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text } from 'react-native';

import { lightTheme } from '@/styles';

import { AppBar, AppShell, Page, SafeArea } from '../index';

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
        lightTheme.colors.accent
      );
      expect(StyleSheet.flatten(getByText('Início').props.style).color).toBe(
        lightTheme.colors.accentText
      );
    });

    test('pads only the top safe-area edge when safeArea is on', async () => {
      const { getByTestId } = await render(<AppBar testID="bar" title="X" />);
      expect(getByTestId('bar').props.edges).toEqual(['top']);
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

    test('a Page inside the shell drops its own main role', async () => {
      const { getByTestId } = await render(shell);
      expect(getByTestId('page').props.role).toBeUndefined();
    });
  });

  describe('SafeArea', () => {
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
