import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { type ModalsApi, ModalsProvider, useModals } from '../index';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

async function renderProvider(): Promise<ModalsApi> {
  const { result } = await renderHook(() => useModals(), { wrapper: ModalsProvider });
  return result.current;
}

describe('ModalsProvider / useModals', () => {
  it('throws outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(renderHook(() => useModals())).rejects.toThrow(
      'useModals must be used within a <ModalsProvider>'
    );
  });

  it('opens content modals with sequential ids and closes them by id', async () => {
    const api = await renderProvider();
    let first = '';
    let second = '';
    await act(async () => {
      first = api.open({ title: 'Primeiro', children: <Text>Corpo 1</Text> });
      second = api.open({ title: 'Segundo', children: 'Corpo 2' });
    });
    expect([first, second]).toEqual(['modal-1', 'modal-2']);
    expect(screen.getByText('Corpo 1')).toBeOnTheScreen();
    expect(screen.getByText('Corpo 2')).toBeOnTheScreen();

    await act(async () => api.close(first));
    expect(screen.queryByText('Corpo 1')).toBeNull();
    expect(screen.getByText('Corpo 2')).toBeOnTheScreen();

    await act(async () => api.closeAll());
    expect(screen.queryByText('Corpo 2')).toBeNull();
  });

  it('calls onClose and pops the modal when the user closes it', async () => {
    const api = await renderProvider();
    const onClose = jest.fn();
    await act(async () => {
      api.open({ title: 'Detalhes', children: 'Corpo', onClose });
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Corpo')).toBeNull();
  });

  it('keeps a confirm dialog loading until an async onConfirm settles', async () => {
    const api = await renderProvider();
    let resolve: () => void = () => undefined;
    const onConfirm = jest.fn(
      () =>
        new Promise<void>((done) => {
          resolve = done;
        })
    );
    await act(async () => {
      api.confirm({ title: 'Excluir?', message: 'Sem volta.', danger: true, onConfirm });
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Confirmar' }).props.accessibilityState).toMatchObject({
      busy: true,
    });

    await act(async () => resolve());
    await waitFor(() => expect(screen.queryByText('Sem volta.')).toBeNull());
  });

  it('calls onCancel and pops the confirm dialog on cancel', async () => {
    const api = await renderProvider();
    const onCancel = jest.fn();
    await act(async () => {
      api.confirm({ message: 'Sair?', cancelLabel: 'Ficar', onCancel });
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Ficar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Sair?')).toBeNull();
  });
});
