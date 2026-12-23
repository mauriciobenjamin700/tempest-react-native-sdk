import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { ConfirmDialog, type ConfirmDialogProps } from '../ConfirmDialog';
import { findHostAncestor } from '../__testUtils__/overlay';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

async function renderDialog(props: Partial<ConfirmDialogProps> = {}) {
  const onConfirm = jest.fn();
  const onCancel = jest.fn();
  await render(
    <ConfirmDialog
      open
      title="Excluir item?"
      description="Essa ação não pode ser desfeita."
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />
  );
  return { onConfirm, onCancel };
}

describe('ConfirmDialog', () => {
  it('asks the question with default PT-BR labels and confirms', async () => {
    const { onConfirm, onCancel } = await renderDialog();
    expect(screen.getByRole('heading', { name: 'Excluir item?' })).toBeOnTheScreen();
    expect(screen.getByText('Essa ação não pode ser desfeita.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels from the Cancel button, the close button and the back button', async () => {
    const { onCancel } = await renderDialog({ cancelLabel: 'Voltar' });
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
    await fireEvent(findHostAncestor(screen.getByText('Voltar'), 'Modal'), 'requestClose');
    expect(onCancel).toHaveBeenCalledTimes(3);
  });

  it('locks every way out while loading', async () => {
    const { onConfirm, onCancel } = await renderDialog({ loading: true, confirmLabel: 'Sair' });
    expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
    const confirm = screen.getByRole('button', { name: 'Sair' });
    expect(confirm.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    await fireEvent.press(confirm);
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await fireEvent(findHostAncestor(confirm, 'Modal'), 'requestClose');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('does not set busy state when not loading', async () => {
    await renderDialog({ loading: false });
    const confirm = screen.getByRole('button', { name: 'Confirmar' });
    expect(confirm.props.accessibilityState?.busy).not.toBe(true);
  });

  it('shows one button with hideCancel', async () => {
    await renderDialog({ hideCancel: true, confirmLabel: 'Entendi' });
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Entendi' })).toBeOnTheScreen();
  });

  it('paints the confirm button with the danger solid token and renders confirmIcon', async () => {
    await renderDialog({ variant: 'danger', confirmIcon: <Text>icone</Text> });
    const style = StyleSheet.flatten(
      screen.getByRole('button', { name: /Confirmar/ }).props.style
    );
    expect(style.backgroundColor).toBe(lightTheme.colors.dangerSolid);
    expect(screen.getByText('icone')).toBeOnTheScreen();
  });
});
