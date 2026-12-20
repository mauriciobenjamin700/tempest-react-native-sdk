import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState, Linking, Text } from 'react-native';

import { renderWithTempestProviders } from '../../../services/testing';
import { PermissionPage } from '../index';

const mockGetCamera = jest.fn();
const mockRequestCamera = jest.fn();

jest.mock('expo-camera', () => ({
  Camera: {
    getCameraPermissionsAsync: () => mockGetCamera(),
    requestCameraPermissionsAsync: () => mockRequestCamera(),
  },
}));

describe('PermissionPage', () => {
  const originalOpenSettings = Linking.openSettings;
  let appStateListener: ((state: string) => void) | undefined;

  beforeEach(() => {
    mockGetCamera.mockReset();
    mockRequestCamera.mockReset();
    Linking.openSettings = jest.fn(() => Promise.resolve());
    appStateListener = undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      appStateListener = handler as (state: string) => void;
      return { remove: jest.fn() };
    });
  });

  afterEach(() => {
    Linking.openSettings = originalOpenSettings;
    jest.restoreAllMocks();
  });

  it('shows rationale and requests permission when undetermined', async () => {
    mockGetCamera.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    mockRequestCamera.mockResolvedValue({ status: 'granted', granted: true, canAskAgain: true });

    await renderWithTempestProviders(
      <PermissionPage permission="camera">
        <Text>Camera ready</Text>
      </PermissionPage>,
    );
    await act(async () => undefined);

    expect(screen.getByText('Acesso à câmera')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
    await act(async () => undefined);

    expect(mockRequestCamera).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Camera ready')).toBeOnTheScreen();
  });

  it('renders children and fires onGranted when already granted', async () => {
    const onGranted = jest.fn();
    mockGetCamera.mockResolvedValue({ status: 'granted', granted: true, canAskAgain: true });

    await renderWithTempestProviders(
      <PermissionPage permission="camera" onGranted={onGranted}>
        <Text>Protected content</Text>
      </PermissionPage>,
    );
    await act(async () => undefined);

    expect(screen.getByText('Protected content')).toBeOnTheScreen();
    expect(onGranted).toHaveBeenCalledTimes(1);
  });

  it('offers retry when denied with canAskAgain true', async () => {
    mockGetCamera.mockResolvedValue({ status: 'denied', canAskAgain: true });

    await renderWithTempestProviders(<PermissionPage permission="camera" />);
    await act(async () => undefined);

    expect(screen.getByRole('button', { name: 'Permitir' })).toBeOnTheScreen();
  });

  it('opens settings when permanently denied and refreshes on AppState active', async () => {
    mockGetCamera.mockResolvedValue({ status: 'denied', canAskAgain: false });

    await renderWithTempestProviders(
      <PermissionPage permission="camera">
        <Text>Unlocked</Text>
      </PermissionPage>,
    );
    await act(async () => undefined);

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir ajustes' }));
    expect(Linking.openSettings).toHaveBeenCalledTimes(1);

    mockGetCamera.mockResolvedValue({ status: 'granted', granted: true, canAskAgain: true });
    await act(async () => {
      appStateListener?.('active');
    });

    expect(screen.getByText('Unlocked')).toBeOnTheScreen();
  });

  it('shows a loading indicator before resolving and fires onGranted only once on re-render', async () => {
    let resolveCheck!: (val: { status: string; granted: boolean; canAskAgain: boolean }) => void;
    mockGetCamera.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCheck = resolve;
        }),
    );
    const onGranted = jest.fn();

    const view = await renderWithTempestProviders(
      <PermissionPage permission="camera" onGranted={() => onGranted()}>
        <Text>Ready</Text>
      </PermissionPage>,
    );

    expect(screen.getByTestId('permission-loading')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Permitir' })).toBeNull();

    await act(async () => {
      resolveCheck({ status: 'granted', granted: true, canAskAgain: true });
    });
    expect(onGranted).toHaveBeenCalledTimes(1);

    await view.rerender(
      <PermissionPage permission="camera" onGranted={() => onGranted()}>
        <Text>Ready</Text>
      </PermissionPage>,
    );
    expect(onGranted).toHaveBeenCalledTimes(1);
  });

  it('renders a friendly error state without leaking raw error messages and supports custom retryLabel', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockGetCamera.mockRejectedValue(new Error('Install it with npx expo install expo-camera'));
    await renderWithTempestProviders(
      <PermissionPage permission="camera" retryLabel="Recarregar" />,
    );
    await act(async () => undefined);

    expect(screen.getByText('Não foi possível verificar a permissão')).toBeOnTheScreen();
    expect(screen.queryByText(/npx expo install/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Recarregar' })).toBeOnTheScreen();
    warn.mockRestore();
  });

  it('does not flicker back to loading during AppState foreground revalidation', async () => {
    mockGetCamera.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    await renderWithTempestProviders(<PermissionPage permission="camera" />);
    await act(async () => undefined);

    expect(screen.getByRole('button', { name: 'Permitir' })).toBeOnTheScreen();

    let resolveNext!: (val: { status: string; canAskAgain: boolean }) => void;
    mockGetCamera.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveNext = resolve;
        }),
    );

    await act(async () => {
      appStateListener?.('active');
    });
    expect(screen.queryByTestId('permission-loading')).toBeNull();
    expect(screen.getByRole('button', { name: 'Permitir' })).toBeOnTheScreen();

    await act(async () => {
      resolveNext({ status: 'undetermined', canAskAgain: true });
    });
  });
});
