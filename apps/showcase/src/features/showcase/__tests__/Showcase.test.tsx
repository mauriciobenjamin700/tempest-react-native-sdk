import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import * as ReactNative from 'react-native';

import { TempestProvider, createMemoryStorage } from 'tempest-react-native-sdk';
import { createMockCameraAdapter } from 'tempest-react-native-sdk/camera';

import {
  ComponentDetailScreen,
  ComponentsCatalogScreen,
  filterShowcaseItems,
  findShowcaseItem,
  FlowsHubScreen,
  groupShowcaseByCategory,
  OverviewScreen,
  SHOWCASE_REGISTRY,
} from '../index';
import { DemoRenderer } from '../components/DemoRenderer';

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => {
  const { Pressable } = require('react-native');
  return {
    useRouter: () => ({
      push: mockPush,
      replace: mockReplace,
      back: jest.fn(),
    }),
    Link: ({ children, ...rest }: { children: ReactNode }) => (
      <Pressable {...rest}>{children}</Pressable>
    ),
  };
});

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) =>
    fn(...args),
}));

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: { View },
    Easing: { bezier: () => (value: number) => value },
    ReduceMotion: { System: 'system' },
    interpolate: (value: number) => value,
    useReducedMotion: () => false,
    useSharedValue: (initial: number) => {
      const ref = React.useRef(null);
      if (ref.current === null) {
        let current = initial;
        ref.current = {
          get: () => current,
          set: (next: number) => {
            current = next;
          },
        };
      }
      return ref.current;
    },
    useAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    withTiming: (
      toValue: number,
      _config?: unknown,
      callback?: (finished?: boolean) => void
    ) => {
      callback?.(true);
      return toValue;
    },
    withSpring: (
      toValue: number,
      _config?: unknown,
      callback?: (finished?: boolean) => void
    ) => {
      callback?.(true);
      return toValue;
    },
  };
});

jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  const createPan = () => {
    const pan = {
      onUpdate: () => pan,
      onEnd: () => pan,
    };
    return pan;
  };

  return {
    Gesture: { Pan: createPan },
    GestureDetector: ({ children }: { children: unknown }) => children,
    GestureHandlerRootView: View,
    usePanGesture: (config: unknown) => config,
    useTapGesture: (config: unknown) => config,
    useExclusiveGestures: (...gestures: unknown[]) => gestures,
  };
});

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 16, left: 0 }),
  };
});

function renderWithProviders(
  ui: ReactNode,
  camera = createMockCameraAdapter({
    available: true,
    initialStatus: 'granted',
    mockMedia: { uri: 'file:///mock/tempest-shot.jpg', width: 800, height: 600 },
  })
) {
  const storage = createMemoryStorage();
  return render(
    <TempestProvider
      storage={storage}
      camera={camera}
      initialThemePreference="light"
      defaultProfile={{ displayName: 'Dev Tempest', email: 'dev@tempest.sdk' }}>
      {ui}
    </TempestProvider>
  );
}

describe('Showcase feature', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
    jest.restoreAllMocks();
  });

  describe('Registry helpers', () => {
    test('registers unique showcase items across 4 categories and supports search/lookup', () => {
      const slugs = SHOWCASE_REGISTRY.map((item) => item.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      expect(slugs).toEqual(expect.arrayContaining(['foundations', 'camera', 'masks']));
      expect(findShowcaseItem('camera')?.name).toBe('Hybrid Camera');
      expect(findShowcaseItem('unknown')).toBeUndefined();

      const filtered = filterShowcaseItems('cpf');
      expect(filtered.map((item) => item.slug)).toEqual(['masks']);

      const grouped = groupShowcaseByCategory(SHOWCASE_REGISTRY);
      expect(grouped.map((g) => g.category)).toEqual([
        'Foundations',
        'UI Primitives',
        'Overlays & Media',
        'Utils',
      ]);
    });
  });

  describe('ComponentsCatalogScreen responsive layouts', () => {
    test('renders desktop split-pane with ShowcaseSidebar when width >= 768 and switches demos', async () => {
      jest.spyOn(ReactNative.Dimensions, 'get').mockReturnValue({
        width: 1024,
        height: 800,
        scale: 2,
        fontScale: 1,
      });

      const { getByRole, getByTestId, getByText } = await renderWithProviders(
        <ComponentsCatalogScreen />
      );

      expect(getByTestId('showcase-desktop-layout')).toBeTruthy();
      expect(getByTestId('showcase-sidebar')).toBeTruthy();
      expect(getByTestId('playground-foundations')).toBeTruthy();

      await fireEvent.press(getByText('Button & Badge'));
      expect(getByTestId('playground-button-badge')).toBeTruthy();

      await fireEvent.press(getByRole('button', { name: 'success' }));
      expect(getByText('Cliques: 1')).toBeTruthy();
    });

    test('renders searchable mobile catalog when width < 768 and navigates on press', async () => {
      jest.spyOn(ReactNative.Dimensions, 'get').mockReturnValue({
        width: 390,
        height: 844,
        scale: 3,
        fontScale: 1,
      });

      const { getByTestId, getByPlaceholderText, getByText } =
        await renderWithProviders(<ComponentsCatalogScreen />);

      expect(getByTestId('showcase-mobile-layout')).toBeTruthy();

      await fireEvent.press(getByText('Button & Badge'));
      expect(mockPush).toHaveBeenCalledWith('/components/button-badge');

      const searchInput = getByPlaceholderText('Buscar componente...');
      await fireEvent.changeText(searchInput, 'nao-existe-xyz');
      expect(getByText('Nenhum componente encontrado')).toBeTruthy();

      await fireEvent.press(getByText('Limpar busca'));
      expect(getByText('BottomSheet')).toBeTruthy();
    });
  });

  describe('ComponentDetailScreen & interactive demos', () => {
    test('drives the Stepper and Pagination in NavigationStepsDemo', async () => {
      const { getByRole, getByText } = await renderWithProviders(
        <ComponentDetailScreen slug="navigation-steps" />
      );

      await fireEvent.press(getByRole('button', { name: 'Revisão' }));
      expect(getByRole('button', { name: 'Revisão' }).props.accessibilityState.selected).toBe(true);

      await fireEvent.press(getByRole('radio', { name: '50 / página' }));
      expect(getByText('600 resultados')).toBeTruthy();
    });

    test('switches the locale of every picker in DatePickersDemo', async () => {
      const { getByRole, getAllByRole } = await renderWithProviders(
        <ComponentDetailScreen slug="date-pickers" />
      );

      expect(getAllByRole('button', { name: 'Próximo mês' }).length).toBeGreaterThan(0);
      await fireEvent.press(getByRole('button', { name: 'Locale: pt-BR' }));
      expect(getAllByRole('button', { name: 'Next month' }).length).toBeGreaterThan(0);
      expect(getByRole('radio', { name: 'PM' })).toBeTruthy();
    });

    test('formats CPF and phone live in MasksDemo', async () => {
      const { getByDisplayValue, getByText } = await renderWithProviders(
        <ComponentDetailScreen slug="masks" />
      );

      const cpfInput = getByDisplayValue('123.456.789-01');
      await fireEvent.changeText(cpfInput, '98765432100');
      expect(getByDisplayValue('987.654.321-00')).toBeTruthy();

      const phoneInput = getByDisplayValue('(11) 98765-4321');
      await fireEvent.changeText(phoneInput, '1133445566');
      expect(getByDisplayValue('(11) 3344-5566')).toBeTruthy();
      expect(getByText('onlyDigits: 1133445566')).toBeTruthy();
    });

    test('removes tags and counts overflow presses in LayoutDisplayDemo', async () => {
      const { getAllByRole, getByRole, getByText, queryByText } = await renderWithProviders(
        <ComponentDetailScreen slug="layout-display" />
      );

      expect(getByText('São Paulo')).toBeTruthy();
      await fireEvent.press(getAllByRole('button', { name: 'Remover' })[0]);
      expect(queryByText('São Paulo')).toBeNull();

      await fireEvent.press(getByRole('button', { name: 'Mais 3' }));
      expect(getByText('+N pressionado: 1')).toBeTruthy();
      expect(getByText('Conteúdo centralizado')).toBeTruthy();
    });

    test('opens BottomSheet in BottomSheetDemo and applies selected density', async () => {
      const { getByText } = await renderWithProviders(
        <ComponentDetailScreen slug="bottom-sheet" />
      );

      expect(getByText('comfortable')).toBeTruthy();
      await fireEvent.press(getByText('Abrir BottomSheet'));
      expect(getByText('Selecionar densidade')).toBeTruthy();

      await fireEvent.press(getByText('Compacto'));
      await fireEvent.press(getByText('Aplicar'));
      expect(getByText('compact')).toBeTruthy();
    });

    test('captures photo via useCamera() and toggles CameraPreview in CameraDemo', async () => {
      const { getByText, getByTestId, queryByTestId } =
        await renderWithProviders(<ComponentDetailScreen slug="camera" />);

      await waitFor(() => {
        expect(getByText('Permissão: granted')).toBeTruthy();
      });

      await fireEvent.press(getByText('Capturar foto'));

      await waitFor(() => {
        expect(getByTestId('camera-capture-preview')).toBeTruthy();
        expect(getByText('file:///mock/tempest-shot.jpg')).toBeTruthy();
      });

      await fireEvent.press(getByText('Limpar'));
      expect(queryByTestId('camera-capture-preview')).toBeNull();

      await fireEvent.press(getByText('Ativar CameraPreview'));
      expect(getByText('Pausar CameraPreview')).toBeTruthy();

      await fireEvent.press(getByText('Tirar foto do preview'));
      await waitFor(() => {
        expect(getByText(/^(not-ready|unavailable|permission): /)).toBeTruthy();
      });
    });

    test('renders EmptyState when slug is unknown', async () => {
      const { getByText } = await renderWithProviders(
        <ComponentDetailScreen slug="slug-invalido" />
      );

      expect(getByText('Componente não encontrado')).toBeTruthy();
      await fireEvent.press(getByText('Voltar ao catálogo'));
      expect(mockPush).toHaveBeenCalledWith('/(tabs)/components');
    });
  });

  describe('OverviewScreen & FlowsHubScreen', () => {
    test('OverviewScreen renders HomeShellScreen quick actions and navigates', async () => {
      const { getByText } = await renderWithProviders(<OverviewScreen />);

      expect(getByText('Tempest SDK')).toBeTruthy();
      await fireEvent.press(getByText('Catálogo de Componentes'));
      expect(mockPush).toHaveBeenCalledWith('/(tabs)/components');
    });

    test('FlowsHubScreen renders all 4 flows and launches onboarding replay', async () => {
      const { getByText } = await renderWithProviders(<FlowsHubScreen />);

      expect(getByText('Onboarding (3 Passos)')).toBeTruthy();
      expect(getByText('HomeShell')).toBeTruthy();
      expect(getByText('SettingsShell')).toBeTruthy();
      expect(getByText('Hybrid Camera')).toBeTruthy();

      await fireEvent.press(getByText('Resetar & Rever'));
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/onboarding');
      });
    });
  });

  describe('FlowsHubScreen storage failures', () => {
    test('shows an error and stays put when the onboarding reset fails', async () => {
      const storage = createMemoryStorage();
      storage.setItem = () => Promise.reject(new Error('disk full'));
      const { getByText, findByText } = await render(
        <TempestProvider storage={storage}>
          <FlowsHubScreen />
        </TempestProvider>
      );

      await fireEvent.press(getByText('Resetar & Rever'));

      expect(await findByText('Não foi possível reiniciar a apresentação.')).toBeTruthy();
      expect(mockPush).not.toHaveBeenCalled();
    });
  });

  describe('ChoiceControlsDemo', () => {
    test('drives the indeterminate select-all and the global disabled control', async () => {
      const { getByRole, getByTestId, getByText } = await renderWithProviders(
        <DemoRenderer slug="choice-controls" />
      );

      expect(getByTestId('playground-choice-controls')).toBeTruthy();
      const selectAll = () =>
        getByRole('checkbox', { name: 'Todas as permissões' });
      expect(selectAll().props.accessibilityState.checked).toBe('mixed');

      await fireEvent.press(selectAll());
      expect(selectAll().props.accessibilityState.checked).toBe(true);

      await fireEvent.press(getByRole('radio', { name: 'Equipe' }));
      expect(getByText('Selecionado: team')).toBeTruthy();

      await fireEvent.press(getByText('Desabilitado: Off'));
      expect(selectAll().props.accessibilityState.disabled).toBe(true);
    });
  });

  describe('HooksDemo', () => {
    test('drives the counter and reorders the list through accessibility actions', async () => {
      const { getByTestId, getByText } = await renderWithProviders(<DemoRenderer slug="hooks" />);

      expect(getByTestId('playground-hooks')).toBeTruthy();
      await fireEvent.press(getByText('+'));
      await fireEvent.press(getByText('+'));
      expect(getByText('useCounter: 2/5')).toBeTruthy();

      await fireEvent(getByTestId('hooks-sort-0'), 'accessibilityAction', {
        nativeEvent: { actionName: 'increment' },
      });
      expect(getByTestId('hooks-sort-0')).toHaveTextContent('Bravo');
      expect(getByTestId('hooks-sort-1')).toHaveTextContent('Alfa');

      await fireEvent.press(getByText('Pular'));
      expect(getByTestId('hooks-typewriter')).toHaveTextContent(
        'Hooks do tempest-react-sdk rodando em Android, iOS e web.'
      );
      });
    });

  describe('SlidersDemo', () => {
    test('moves the slider by keyboard, steps the quantity and disables everything', async () => {
      const { getAllByRole, getByRole, getByTestId, getByText } = await renderWithProviders(
        <DemoRenderer slug="sliders" />
      );

      expect(getByTestId('playground-sliders')).toBeTruthy();
      const volume = getByRole('adjustable', { name: 'Volume' });
      await fireEvent(volume, 'keyDown', {
        nativeEvent: { key: 'ArrowRight' },
        preventDefault: jest.fn(),
      });
      expect(getByText('45%')).toBeTruthy();

      await fireEvent.press(getAllByRole('button', { name: 'Aumentar' })[0]);
      expect(getByText('2 un.')).toBeTruthy();

      await fireEvent.press(getByText('Desabilitado: Off'));
      expect(getByRole('adjustable', { name: 'Preço (mínimo)' }).props.focusable).toBe(false);
    });
  });
});
