import { act, fireEvent, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { PermissionDriver, PermissionStatus, RawPermissionResponse } from '../../../../services/permissions/types';
import { createMemoryStorage } from '../../../../storage/memoryStorage';
import { MissingProviderError } from '../../../utils/missingProviderError';
import { ModalsProvider } from '../../ui/ModalsManager';
import { type UsePermissionPromptResult, usePermissionPrompt } from '../usePermissionPrompt';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

function makeDriver(initial: RawPermissionResponse, requested: RawPermissionResponse = initial) {
  return {
    get: jest.fn(() => Promise.resolve(initial)),
    request: jest.fn(() => Promise.resolve(requested)),
  } satisfies PermissionDriver;
}

async function renderAsk(): Promise<UsePermissionPromptResult> {
  const wrapper = ({ children }: { children: ReactNode }) => <ModalsProvider>{children}</ModalsProvider>;
  const { result } = await renderHook(() => usePermissionPrompt(), { wrapper });
  return result.current;
}

describe('usePermissionPrompt', () => {
  it('throws MissingProviderError outside a ModalsProvider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(renderHook(() => usePermissionPrompt())).rejects.toBeInstanceOf(MissingProviderError);
  });

  it('resolves granted without showing when already granted', async () => {
    const { ask } = await renderAsk();
    const driver = makeDriver({ status: 'granted', granted: true });
    let pending!: Promise<PermissionStatus>;
    await act(async () => {
      pending = ask('camera', { driver });
    });
    await expect(pending).resolves.toBe('granted');
    expect(screen.queryByText('Acesso à câmera')).toBeNull();
  });

  it('"Agora não" resolves without calling the system; "Permitir" calls it', async () => {
    const { ask } = await renderAsk();
    const driver = makeDriver({ status: 'undetermined', canAskAgain: true }, { status: 'granted', granted: true });

    let first!: Promise<PermissionStatus>;
    await act(async () => {
      first = ask('camera', { driver });
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await expect(first).resolves.toBe('undetermined');
    expect(driver.request).not.toHaveBeenCalled();
    expect(screen.queryByText('Acesso à câmera')).toBeNull();

    let second!: Promise<PermissionStatus>;
    await act(async () => {
      second = ask('camera', { driver });
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
    await expect(second).resolves.toBe('granted');
    expect(driver.request).toHaveBeenCalledTimes(1);
  });

  it('shares one prompt between concurrent asks of the same kind', async () => {
    const { ask } = await renderAsk();
    const driver = makeDriver({ status: 'undetermined', canAskAgain: true }, { status: 'denied', canAskAgain: false });
    let a!: Promise<PermissionStatus>;
    let b!: Promise<PermissionStatus>;
    await act(async () => {
      a = ask('location', { driver });
      b = ask('location', { driver });
    });
    expect(a).toBe(b);
    expect(screen.getAllByText('Acesso à localização')).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
    await expect(a).resolves.toBe('denied');
    expect(driver.request).toHaveBeenCalledTimes(1);
  });

  it('skips the prompt during cooldownDays after "Agora não"', async () => {
    const { ask } = await renderAsk();
    const storage = createMemoryStorage();
    const driver = makeDriver({ status: 'undetermined', canAskAgain: true });

    let first!: Promise<PermissionStatus>;
    await act(async () => {
      first = ask('notifications', { driver, storage, cooldownDays: 3 });
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await expect(first).resolves.toBe('undetermined');

    let again!: Promise<PermissionStatus>;
    await act(async () => {
      again = ask('notifications', { driver, storage, cooldownDays: 3 });
    });
    await expect(again).resolves.toBe('undetermined');
    expect(screen.queryByText('Ativar notificações')).toBeNull();

    let other!: Promise<PermissionStatus>;
    await act(async () => {
      other = ask('notifications', { driver, storage });
    });
    expect(screen.getByText('Ativar notificações')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Agora não' }));
    await expect(other).resolves.toBe('undetermined');
  });

  it('rejects when the status cannot be read', async () => {
    const { ask } = await renderAsk();
    const error = new Error('missing');
    const driver = { get: jest.fn(() => Promise.reject(error)), request: jest.fn() };
    let pending!: Promise<PermissionStatus>;
    await act(async () => {
      pending = ask('camera', { driver });
      pending.catch(() => undefined);
    });
    await expect(pending).rejects.toBe(error);
  });
});
