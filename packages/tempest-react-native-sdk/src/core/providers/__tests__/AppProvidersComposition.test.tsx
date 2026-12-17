import { act, render, screen } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Text } from 'react-native';

import { AppProviders } from '../AppProviders';
import { TempestProvider } from '../TempestProvider';
import { useTranslate } from '../../../services/i18n/I18nProvider';
import { createQueryClient } from '../../../services/query/createQueryClient';
import { useQueryClient } from '../../../services/query/client/context';
import { type QueryClient } from '../../../services/query/client/QueryClient';
import { useThemeMode } from '../../../shared/hooks/useTheme';
import { createMemoryStorage } from '../../../storage/memoryStorage';

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: jest.requireActual<typeof import('react-native')>('react-native').View,
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);

/** Renders `"client"` and reports the mounted query client; throws without one. */
function QueryProbe({ onClient }: { onClient?: (client: QueryClient) => void }) {
  const client = useQueryClient();
  onClient?.(client);
  return <Text>client</Text>;
}

/** Renders the resolved theme mode. */
function ModeProbe() {
  return <Text>{`mode:${useThemeMode().mode}`}</Text>;
}

/** Renders a translated greeting. */
function GreetingProbe() {
  const t = useTranslate();
  return <Text>{t('greeting')}</Text>;
}

/** Always throws during render. */
function Boom(): never {
  throw new Error('kaboom');
}

/** Renders the tree and flushes the async preference reads. */
async function mount(element: ReactElement) {
  await render(element);
  await act(async () => undefined);
}

describe('AppProviders composition', () => {
  it('mounts a query client by default', async () => {
    await mount(
      <AppProviders storage={createMemoryStorage()}>
        <QueryProbe />
      </AppProviders>
    );
    expect(screen.getByText('client')).toBeOnTheScreen();
  });

  it('uses the query client passed through query.client', async () => {
    const client = createQueryClient();
    const onClient = jest.fn();
    await mount(
      <AppProviders storage={createMemoryStorage()} query={{ client }}>
        <QueryProbe onClient={onClient} />
      </AppProviders>
    );
    expect(onClient).toHaveBeenLastCalledWith(client);
  });

  it('skips the query provider when query is false', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await mount(
      <AppProviders
        storage={createMemoryStorage()}
        query={false}
        errorBoundary={{ fallback: <Text>none</Text> }}>
        <QueryProbe />
      </AppProviders>
    );
    expect(screen.getByText('none')).toBeOnTheScreen();
    consoleError.mockRestore();
  });

  it('applies theme.defaultTheme as the initial preference', async () => {
    await mount(
      <AppProviders storage={createMemoryStorage()} theme={{ defaultTheme: 'dark' }}>
        <ModeProbe />
      </AppProviders>
    );
    expect(screen.getByText('mode:dark')).toBeOnTheScreen();
  });

  it('reuses an outer TempestProvider when theme is false', async () => {
    await mount(
      <TempestProvider storage={createMemoryStorage()} initialThemePreference="dark">
        <AppProviders theme={false} storage={createMemoryStorage()}>
          <ModeProbe />
        </AppProviders>
      </TempestProvider>
    );
    expect(screen.getByText('mode:dark')).toBeOnTheScreen();
  });

  it('mounts the i18n provider when i18n is configured', async () => {
    await mount(
      <AppProviders
        storage={createMemoryStorage()}
        i18n={{
          locale: 'pt-BR',
          storageKey: null,
          messages: { 'pt-BR': { greeting: 'Olá' }, en: { greeting: 'Hello' } },
        }}>
        <GreetingProbe />
      </AppProviders>
    );
    expect(screen.getByText('Olá')).toBeOnTheScreen();
  });

  it('wraps the tree in the error boundary when errorBoundary is configured', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const onError = jest.fn();
    await mount(
      <AppProviders
        storage={createMemoryStorage()}
        errorBoundary={{
          onError,
          fallback: ({ error }) => <Text>{`falhou:${error.message}`}</Text>,
        }}>
        <Boom />
      </AppProviders>
    );
    expect(screen.getByText('falhou:kaboom')).toBeOnTheScreen();
    expect(onError).toHaveBeenCalledTimes(1);
    consoleError.mockRestore();
  });
});
