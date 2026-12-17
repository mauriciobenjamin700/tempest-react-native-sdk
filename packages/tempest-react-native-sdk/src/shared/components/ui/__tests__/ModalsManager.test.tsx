import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { findHostAncestor } from '../__testUtils__/overlay';
import { Modal } from '../Modal';
import { type ModalsApi, useModals } from '../ModalsManager/context';
import { ModalsProvider } from '../ModalsManager';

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

  it('presents each newer entry inside the native window of the one below it', async () => {
    const api = await renderProvider();
    await act(async () => {
      api.open({ title: 'Base', children: 'Corpo base' });
      api.confirm({ message: 'Confirmar por cima?' });
      api.open({ title: 'Topo', children: 'Corpo topo' });
    });
    const confirmHost = findHostAncestor(screen.getByText('Confirmar por cima?'), 'Modal');
    const topHost = findHostAncestor(screen.getByText('Corpo topo'), 'Modal');
    expect(findHostAncestor(confirmHost, 'Modal')).toBe(
      findHostAncestor(screen.getByText('Corpo base'), 'Modal')
    );
    expect(findHostAncestor(topHost, 'Modal')).toBe(confirmHost);
  });

  it('keeps the base entry and its state mounted while a newer one opens and closes', async () => {
    const api = await renderProvider();
    let top = '';
    await act(async () => {
      api.open({ title: 'Base', children: 'Corpo base' });
    });
    const baseHost = findHostAncestor(screen.getByText('Corpo base'), 'Modal');
    await act(async () => {
      top = api.confirm({ message: 'Por cima' });
    });
    await act(async () => api.close(top));
    expect(screen.queryByText('Por cima')).toBeNull();
    expect(findHostAncestor(screen.getByText('Corpo base'), 'Modal')).toBe(baseHost);
  });

  it('renders a newer entry once even when the entry below holds its own Modal', async () => {
    const api = await renderProvider();
    await act(async () => {
      api.open({
        title: 'Base',
        children: (
          <Modal open onClose={() => undefined} title="Interno">
            Corpo interno
          </Modal>
        ),
      });
      api.confirm({ message: 'Único' });
    });
    expect(screen.getAllByText('Único')).toHaveLength(1);
  });

  it('keeps a confirm dialog loading lock when a modal below it closes', async () => {
    const api = await renderProvider();
    let resolve: () => void = () => undefined;
    const onConfirm = jest.fn(
      () =>
        new Promise<void>((done) => {
          resolve = done;
        })
    );
    let baseId = '';
    await act(async () => {
      baseId = api.open({ title: 'Base', children: 'Corpo base' });
      api.confirm({ title: 'Confirmar ação?', message: 'Aguarde.', onConfirm });
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await act(async () => {
      api.close(baseId);
    });
    expect(screen.queryByText('Corpo base')).toBeNull();

    const confirm = screen.getByRole('button', { name: 'Confirmar' });
    expect(confirm.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    await fireEvent.press(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await act(async () => resolve());
    await waitFor(() => expect(screen.queryByText('Aguarde.')).toBeNull());
  });
});
