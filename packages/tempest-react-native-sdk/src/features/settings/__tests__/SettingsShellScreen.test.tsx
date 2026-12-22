import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { TempestProvider } from '../../../core/providers/TempestProvider';
import { ListTile } from '../../../shared/components/ui/ListTile';
import { ListSection } from '../../../shared/components/ui/ListSection';
import { createMemoryStorage } from '../../../storage/memoryStorage';
import { STORAGE_KEYS } from '../../../storage/keys';

import { withLocale } from '../../../shared/components/ui/__testUtils__/i18n';

import { SettingsShellScreen } from '../screens/SettingsShellScreen';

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
  };
});

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: { children: unknown }) => children,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 16, left: 0 }),
  };
});

describe('SettingsShellScreen', () => {
  test('updates persisted theme preference via SegmentedControl (Claro/Escuro/Sistema)', async () => {
    const storage = createMemoryStorage();

    const { getByRole, getByText } = await render(
      <TempestProvider storage={storage} initialThemePreference="system">
        <SettingsShellScreen appVersion="2.1.0" />
      </TempestProvider>
    );

    await waitFor(() => {
      expect(getByRole('tab', { name: 'Sistema' }).props.accessibilityState.selected).toBe(true);
    });

    await fireEvent.press(getByText('Escuro'));

    await waitFor(async () => {
      expect(getByRole('tab', { name: 'Escuro' }).props.accessibilityState.selected).toBe(true);
      expect(await storage.getItem(STORAGE_KEYS.themePreference)).toBe(JSON.stringify('dark'));
    });

    await fireEvent.press(getByText('Claro'));

    await waitFor(async () => {
      expect(getByRole('tab', { name: 'Claro' }).props.accessibilityState.selected).toBe(true);
      expect(await storage.getItem(STORAGE_KEYS.themePreference)).toBe(JSON.stringify('light'));
    });
  });

  test('edits user displayName inside BottomSheet and persists via UserPreferences', async () => {
    const storage = createMemoryStorage();

    const { getByLabelText, getByText, queryByText } = await render(
      <TempestProvider
        storage={storage}
        defaultProfile={{ displayName: 'Tempest User', email: 'old@tempest.dev' }}>
        <SettingsShellScreen />
      </TempestProvider>
    );

    await waitFor(() => {
      expect(getByText('Tempest User')).toBeTruthy();
    });

    await fireEvent.press(getByText('Tempest User'));

    expect(getByText('Editar perfil')).toBeTruthy();

    await fireEvent.changeText(getByLabelText('Nome'), 'Marina Costa');
    await fireEvent.changeText(getByLabelText('E-mail'), 'marina@tempest.dev');
    await fireEvent.press(getByText('Salvar'));

    await waitFor(async () => {
      expect(queryByText('Editar perfil')).toBeNull();
      expect(getByText('Marina Costa')).toBeTruthy();
      expect(getByText('marina@tempest.dev')).toBeTruthy();

      const persisted = await storage.getItem(STORAGE_KEYS.userProfile);
      expect(JSON.parse(persisted ?? '{}')).toEqual({
        displayName: 'Marina Costa',
        email: 'marina@tempest.dev',
      });
    });
  });

  test('triggers resetOnboarding and onReplayOnboarding when pressing Rever apresentação', async () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.hasCompletedOnboarding]: JSON.stringify(true),
    });
    const onReplayOnboarding = jest.fn();

    const { getByText } = await render(
      <TempestProvider storage={storage}>
        <SettingsShellScreen
          appVersion="1.4.0"
          onReplayOnboarding={onReplayOnboarding}
        />
      </TempestProvider>
    );

    await waitFor(() => {
      expect(getByText('Rever apresentação')).toBeTruthy();
      expect(getByText('v1.4.0')).toBeTruthy();
    });

    await fireEvent.press(getByText('Rever apresentação'));

    await waitFor(async () => {
      expect(await storage.getItem(STORAGE_KEYS.hasCompletedOnboarding)).toBe('false');
      expect(onReplayOnboarding).toHaveBeenCalledTimes(1);
    });
  });

  test('renders consumer extraSections without coupling to domain code', async () => {
    const storage = createMemoryStorage();

    const { getByText } = await render(
      <TempestProvider storage={storage}>
        <SettingsShellScreen
          footerNote="Rodapé customizado"
          extraSections={
            <ListSection title="Integrações">
              <ListTile title="Ambiente" value="Staging" />
              <Text>Bloco extra do consumidor</Text>
            </ListSection>
          }
        />
      </TempestProvider>
    );

    expect(getByText('Integrações')).toBeTruthy();
    expect(getByText('Ambiente')).toBeTruthy();
    expect(getByText('Staging')).toBeTruthy();
    expect(getByText('Bloco extra do consumidor')).toBeTruthy();
    expect(getByText('Rodapé customizado')).toBeTruthy();
  });

  test('validates required displayName inside EditProfileModal before saving', async () => {
    const storage = createMemoryStorage();

    const { getByLabelText, getByText } = await render(
      <TempestProvider
        storage={storage}
        defaultProfile={{ displayName: 'Tempest User' }}>
        <SettingsShellScreen />
      </TempestProvider>
    );

    await waitFor(() => {
      expect(getByText('Tempest User')).toBeTruthy();
    });

    await fireEvent.press(getByText('Tempest User'));
    await fireEvent.changeText(getByLabelText('Nome'), '   ');
    await fireEvent.press(getByText('Salvar'));

    expect(getByText('Informe seu nome.')).toBeTruthy();
    expect(await storage.getItem(STORAGE_KEYS.userProfile)).toBeNull();
  });

  test('surfaces failed theme and onboarding writes instead of leaving rejected promises', async () => {
    const storage = createMemoryStorage();
    storage.setItem = () => Promise.reject(new Error('disk full'));
    const onReplayOnboarding = jest.fn();

    const { getByRole, getByText, findByText } = await render(
      <TempestProvider storage={storage} initialThemePreference="system">
        <SettingsShellScreen onReplayOnboarding={onReplayOnboarding} />
      </TempestProvider>
    );

    await waitFor(() => {
      expect(getByRole('tab', { name: 'Sistema' }).props.accessibilityState.selected).toBe(true);
    });

    await fireEvent.press(getByText('Escuro'));
    expect(await findByText('Não foi possível salvar o tema.')).toBeTruthy();
    expect(getByRole('tab', { name: 'Sistema' }).props.accessibilityState.selected).toBe(true);

    await fireEvent.press(getByText('Rever apresentação'));
    expect(await findByText('Não foi possível reiniciar a apresentação.')).toBeTruthy();
    expect(onReplayOnboarding).not.toHaveBeenCalled();
  });
});

describe('SettingsShellScreen i18n', () => {
  const settings = (ui: React.ReactElement, locale?: string, messages = {}) => {
    const tree = (
      <TempestProvider storage={createMemoryStorage()} defaultProfile={{ displayName: 'Ana' }}>
        {ui}
      </TempestProvider>
    );
    return render(locale === undefined ? tree : withLocale(locale, tree, messages));
  };

  test('speaks pt-BR with no provider and English under an en provider', async () => {
    const pt = await settings(<SettingsShellScreen />);
    await waitFor(() => expect(pt.getByText('Configurações')).toBeTruthy());
    expect(pt.getByText('Toque para configurar seu perfil')).toBeTruthy();
    const en = await settings(<SettingsShellScreen />, 'en');
    await waitFor(() => expect(en.getByText('Settings')).toBeTruthy());
    expect(en.getByRole('tab', { name: 'Dark' })).toBeTruthy();
    expect(en.getByText('Tap to set up your profile')).toBeTruthy();
    expect(en.getByRole('button', { name: 'Edit the profile of Ana' })).toBeTruthy();
  });

  test('lets the catalog, the locale prop and the labels win in that order', async () => {
    const es = await settings(<SettingsShellScreen />, 'es', { es: { 'tempest.settingsShell.themeDark': 'Oscuro' } });
    await waitFor(() => expect(es.getByRole('tab', { name: 'Oscuro' })).toBeTruthy());
    const prop = await settings(<SettingsShellScreen locale="en" />, 'pt-BR');
    await waitFor(() => expect(prop.getByText('Appearance')).toBeTruthy());
    expect(prop.getByText('Edit')).toBeTruthy();
    const label = await settings(<SettingsShellScreen labels={{ appearance: 'Visual' }} />, 'en');
    await waitFor(() => expect(label.getByText('Visual')).toBeTruthy());
  });
});
