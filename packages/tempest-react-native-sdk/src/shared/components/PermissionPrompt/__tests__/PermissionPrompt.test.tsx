import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState, Linking } from 'react-native';

import { I18nProvider } from '../../../../services/i18n';
import type { PermissionDriver, RawPermissionResponse } from '../../../../services/permissions/types';
import { renderWithTempestProviders } from '../../../../services/testing';
import { PermissionPrompt } from '../index';

function makeDriver(initial: RawPermissionResponse, requested: RawPermissionResponse = initial) {
  const driver = {
    get: jest.fn(() => Promise.resolve(initial)),
    request: jest.fn(() => Promise.resolve(requested)),
  } satisfies PermissionDriver;
  return driver;
}

describe('PermissionPrompt', () => {
  const originalOpenSettings = Linking.openSettings;
  let appStateListener: ((state: string) => void) | undefined;

  beforeEach(() => {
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

  it('calls the system only after "Permitir" and reports the result', async () => {
    const driver = makeDriver({ status: 'undetermined', canAskAgain: true }, { status: 'granted', granted: true });
    const onResult = jest.fn();
    const onClose = jest.fn();
    await renderWithTempestProviders(
      <PermissionPrompt permission="camera" open driver={driver} onResult={onResult} onClose={onClose} />,
    );
    await act(async () => undefined);

    expect(screen.getByText('Acesso à câmera')).toBeOnTheScreen();
    expect(driver.request).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
    await act(async () => undefined);

    expect(driver.request).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith('granted', 'system');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('"Agora não" closes without calling the system', async () => {
    const driver = makeDriver({ status: 'undetermined', canAskAgain: true });
    const onResult = jest.fn();
    const onClose = jest.fn();
    await renderWithTempestProviders(
      <PermissionPrompt permission="location" open driver={driver} onResult={onResult} onClose={onClose} />,
    );
    await act(async () => undefined);

    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));

    expect(driver.request).not.toHaveBeenCalled();
    expect(onResult).toHaveBeenCalledWith('undetermined', 'dismissed');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('resolves granted without showing when already granted', async () => {
    const driver = makeDriver({ status: 'granted', granted: true });
    const onResult = jest.fn();
    await renderWithTempestProviders(
      <PermissionPrompt permission="camera" open driver={driver} onResult={onResult} onClose={jest.fn()} />,
    );
    await act(async () => undefined);

    expect(screen.queryByText('Acesso à câmera')).toBeNull();
    expect(onResult).toHaveBeenCalledWith('granted', 'already');
    expect(driver.request).not.toHaveBeenCalled();
  });

  it('shows the blocked variant, opens settings and resolves once granted on return', async () => {
    const driver = makeDriver({ status: 'denied', canAskAgain: false });
    const onResult = jest.fn();
    await renderWithTempestProviders(
      <PermissionPrompt permission="camera" presentation="dialog" open driver={driver} onResult={onResult} onClose={jest.fn()} />,
    );
    await act(async () => undefined);

    expect(screen.getByText(/A permissão da câmera foi negada/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir ajustes' }));
    expect(Linking.openSettings).toHaveBeenCalledTimes(1);
    expect(onResult).not.toHaveBeenCalled();

    driver.get.mockResolvedValue({ status: 'granted', granted: true });
    await act(async () => {
      appStateListener?.('active');
    });

    expect(onResult).toHaveBeenCalledWith('granted', 'settings');
    expect(driver.request).not.toHaveBeenCalled();
  });

  it('reports a read failure through onError', async () => {
    const error = new Error('boom');
    const driver = { get: jest.fn(() => Promise.reject(error)), request: jest.fn() };
    const onError = jest.fn();
    const onClose = jest.fn();
    await renderWithTempestProviders(
      <PermissionPrompt permission="camera" open driver={driver} onError={onError} onClose={onClose} />,
    );
    await act(async () => undefined);

    expect(onError).toHaveBeenCalledWith(error);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('uses the provider language, and labels win over the catalog', async () => {
    const driver = makeDriver({ status: 'undetermined', canAskAgain: true });
    await renderWithTempestProviders(
      <I18nProvider locale="en" storageKey={null} messages={{}}>
        <PermissionPrompt permission="mediaLibrary" open driver={driver} labels={{ allow: 'Continuar' }} onClose={jest.fn()} />
      </I18nProvider>,
    );
    await act(async () => undefined);

    expect(screen.getByText('Photo access')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Not now' })).toBeOnTheScreen();
  });
});
