import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { TempestProvider } from '../../../core/providers/TempestProvider';
import { createMemoryStorage } from '../../../storage/memoryStorage';

import { HomeShellScreen } from '../screens/HomeShellScreen';
import { type HomeQuickAction } from '../types';

jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  return {
    GestureHandlerRootView: View,
  };
});

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: unknown }) => children,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

describe('HomeShellScreen', () => {
  test('renders personalized greeting with userProfile.displayName and fires quick action onPress', async () => {
    const storage = createMemoryStorage();
    const onOpenCatalog = jest.fn();
    const onOpenFlows = jest.fn();

    const quickActions: HomeQuickAction[] = [
      {
        id: 'catalog',
        title: 'Catálogo UI',
        subtitle: 'Explore primitivas do SDK',
        badge: 'Novo',
        icon: <Text>UI</Text>,
        onPress: onOpenCatalog,
      },
      {
        id: 'flows',
        title: 'Fluxos',
        subtitle: 'Onboarding e câmera',
        onPress: onOpenFlows,
      },
    ];

    const { getByText } = await render(
      <TempestProvider
        storage={storage}
        defaultProfile={{ displayName: 'Hermeson Silva', email: 'hermeson@tempest.dev' }}>
        <HomeShellScreen
          appName="Tempest App"
          subtitle="Painel principal do SDK"
          headerRight={<Text>Status OK</Text>}
          quickActions={quickActions}>
          <Text>Widget de domínio</Text>
        </HomeShellScreen>
      </TempestProvider>
    );

    await waitFor(() => {
      expect(getByText('Olá, Hermeson Silva')).toBeTruthy();
    });

    expect(getByText('HS')).toBeTruthy();
    expect(getByText('Tempest App')).toBeTruthy();
    expect(getByText('Painel principal do SDK')).toBeTruthy();
    expect(getByText('Status OK')).toBeTruthy();
    expect(getByText('Catálogo UI')).toBeTruthy();
    expect(getByText('Novo')).toBeTruthy();
    expect(getByText('UI')).toBeTruthy();
    expect(getByText('Widget de domínio')).toBeTruthy();

    await fireEvent.press(getByText('Catálogo UI'));
    expect(onOpenCatalog).toHaveBeenCalledTimes(1);
    expect(onOpenFlows).not.toHaveBeenCalled();

    await fireEvent.press(getByText('Fluxos'));
    expect(onOpenFlows).toHaveBeenCalledTimes(1);
  });
});
