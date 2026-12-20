import { fireEvent, screen } from '@testing-library/react-native';
import { BackHandler, Linking, Platform } from 'react-native';

import { renderWithTempestProviders } from '../../../services/testing';
import { ForceUpdatePage, MaintenancePage, compareVersions } from '../index';

const mockReloadAsync = jest.fn(() => Promise.resolve());
const mockCheckForUpdate = jest.fn(() => Promise.resolve({ isAvailable: true }));
const mockFetchUpdate = jest.fn(() => Promise.resolve({ isNew: true }));
let mockUpdatesEnabled = true;

jest.mock('expo-application', () => ({
  nativeApplicationVersion: '1.2.3',
}));

jest.mock(
  'expo-updates',
  () => ({
    get isEnabled() {
      return mockUpdatesEnabled;
    },
    checkForUpdateAsync: () => mockCheckForUpdate(),
    fetchUpdateAsync: () => mockFetchUpdate(),
    reloadAsync: () => mockReloadAsync(),
  }),
  { virtual: true },
);

describe('compareVersions', () => {
  it('compares standard, prefixed, unequal-length and prerelease versions', () => {
    expect(compareVersions('1.2.3', '1.2.3')).toBe(0);
    expect(compareVersions('1.2', '1.2.0')).toBe(0);
    expect(compareVersions('v1.10.0', '1.2.9')).toBe(1);
    expect(compareVersions('1.2.0', '1.2.1')).toBe(-1);
    expect(compareVersions('2.0.0-beta.1', '2.0.0')).toBe(0);
    expect(compareVersions('', '0.0.1')).toBe(-1);
  });
});

describe('ForceUpdatePage', () => {
  const originalOs = Platform.OS;
  const originalOpenUrl = Linking.openURL;

  beforeEach(() => {
    mockUpdatesEnabled = true;
    mockCheckForUpdate.mockReset().mockResolvedValue({ isAvailable: true });
    mockFetchUpdate.mockReset().mockResolvedValue({ isNew: true });
    mockReloadAsync.mockClear();
    Linking.openURL = jest.fn(() => Promise.resolve());
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOs });
    Linking.openURL = originalOpenUrl;
    jest.restoreAllMocks();
  });

  it('opens the platform store URL and displays current/minimum versions', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    await renderWithTempestProviders(
      <ForceUpdatePage
        minimumVersion="2.0.0"
        storeUrl={{ ios: 'https://apps.apple.com/app/id1', android: 'https://play.google.com/store/apps/id1' }}
      />,
    );

    expect(screen.getByText('Atual: 1.2.3 · Mínima: 2.0.0')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Atualizar' }));
    expect(Linking.openURL).toHaveBeenCalledWith('https://play.google.com/store/apps/id1');
  });

  it('reloads OTA update only when check and fetch report a new update', async () => {
    await renderWithTempestProviders(<ForceUpdatePage preferOta />);

    await fireEvent.press(screen.getByRole('button', { name: 'Atualizar' }));
    expect(mockCheckForUpdate).toHaveBeenCalledTimes(1);
    expect(mockFetchUpdate).toHaveBeenCalledTimes(1);
    expect(mockReloadAsync).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).not.toHaveBeenCalled();

    mockReloadAsync.mockClear();
    mockCheckForUpdate.mockResolvedValue({ isAvailable: false });
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    await renderWithTempestProviders(
      <ForceUpdatePage
        preferOta
        storeUrl={{ android: 'https://play.google.com/store/apps/id1' }}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Atualizar' }));
    expect(mockReloadAsync).not.toHaveBeenCalled();
    expect(Linking.openURL).toHaveBeenCalledWith('https://play.google.com/store/apps/id1');
  });

  it('falls back from market:// to HTTPS and reports errors via onError', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    Linking.openURL = jest
      .fn()
      .mockRejectedValueOnce(new Error('no play store'))
      .mockResolvedValueOnce(undefined);

    await renderWithTempestProviders(
      <ForceUpdatePage
        storeUrl={{
          android: 'market://details?id=com.example',
          androidFallback: 'https://play.google.com/store/apps/details?id=com.example',
        }}
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Atualizar' }));
    expect(Linking.openURL).toHaveBeenNthCalledWith(1, 'market://details?id=com.example');
    expect(Linking.openURL).toHaveBeenNthCalledWith(
      2,
      'https://play.google.com/store/apps/details?id=com.example',
    );

    const onError = jest.fn();
    Linking.openURL = jest.fn().mockRejectedValue(new Error('cannot open'));
    await renderWithTempestProviders(
      <ForceUpdatePage storeUrl={{ android: 'https://broken.example' }} onError={onError} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Atualizar' }));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('blocks Android back button when non-dismissible', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    let capturedHandler: (() => boolean | null | undefined) | undefined;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      capturedHandler = handler as () => boolean | null | undefined;
      return { remove: jest.fn() };
    });

    await renderWithTempestProviders(<ForceUpdatePage />);
    expect(capturedHandler?.()).toBe(true);
  });

  it('renders dismiss action when dismissible', async () => {
    const onDismiss = jest.fn();
    await renderWithTempestProviders(<ForceUpdatePage dismissible onDismiss={onDismiss} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe('MaintenancePage', () => {
  const originalOpenUrl = Linking.openURL;

  beforeEach(() => {
    Linking.openURL = jest.fn(() => Promise.resolve());
  });

  afterEach(() => {
    Linking.openURL = originalOpenUrl;
  });

  it('renders expected return date, retry button and status link', async () => {
    const onRetry = jest.fn();
    await renderWithTempestProviders(
      <MaintenancePage
        until={new Date('2026-12-20T12:00:00Z')}
        onRetry={onRetry}
        statusUrl="https://status.example.com"
      />,
    );

    expect(screen.getByText('Em manutenção')).toBeOnTheScreen();
    expect(screen.getByText(/Previsão de retorno:/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ver status do serviço' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).toHaveBeenCalledWith('https://status.example.com');
  });
});
