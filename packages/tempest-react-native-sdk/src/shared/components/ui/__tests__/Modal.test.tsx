import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet } from 'react-native';

import { Modal, type ModalProps } from '../Modal';
import { expectAvoidsKeyboard, findHostAncestor } from '../__testUtils__/overlay';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 8, bottom: 16, left: 12 }),
}));

const reduceMotionSpy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
const HIDDEN = { includeHiddenElements: true };
const originalOS = Platform.OS;

beforeEach(() => {
  reduceMotionSpy.mockReset();
  reduceMotionSpy.mockResolvedValue(false);
});

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
});

async function renderModal(props: Partial<ModalProps> = {}, body: ReactNode = 'Conteúdo') {
  const onClose = jest.fn();
  await render(
    <Modal open onClose={onClose} title="Editar perfil" testID="dlg" {...props}>
      {body}
    </Modal>
  );
  return onClose;
}

function dialogStyle() {
  return StyleSheet.flatten(screen.getByTestId('dlg').props.style);
}

describe('Modal', () => {
  it('renders title, text body and footer while open', async () => {
    await renderModal({ footer: 'Rodapé' });
    expect(screen.getByRole('heading', { name: 'Editar perfil' })).toBeOnTheScreen();
    expect(screen.getByText('Conteúdo')).toBeOnTheScreen();
    expect(screen.getByText('Rodapé')).toBeOnTheScreen();
    expect(screen.getByTestId('dlg').props['aria-modal']).toBe(true);
  });

  it('renders nothing while closed', async () => {
    await renderModal({ open: false });
    expect(screen.queryByText('Conteúdo')).toBeNull();
  });

  it('closes from the close button and the backdrop', async () => {
    const onClose = await renderModal();
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
    await fireEvent.press(screen.getByTestId('dlg-backdrop', HIDDEN));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('ignores the backdrop when closeOnBackdrop is false', async () => {
    const onClose = await renderModal({ closeOnBackdrop: false });
    await fireEvent.press(screen.getByTestId('dlg-backdrop', HIDDEN));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on Escape / Android back (onRequestClose)', async () => {
    const onClose = await renderModal();
    await fireEvent(findHostAncestor(screen.getByTestId('dlg'), 'Modal'), 'requestClose');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps open on Escape / Android back when closeOnEsc is false', async () => {
    const onClose = await renderModal({ closeOnEsc: false });
    await fireEvent(findHostAncestor(screen.getByTestId('dlg'), 'Modal'), 'requestClose');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('hides the close button with hideCloseButton', async () => {
    await renderModal({ hideCloseButton: true, title: undefined, 'aria-label': 'Aviso' });
    expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('uses a custom close label', async () => {
    const onClose = await renderModal({ closeLabel: 'Close' });
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('caps the width by size', async () => {
    await renderModal({ size: 'sm' });
    expect(dialogStyle().maxWidth).toBe(400);
  });

  it('goes fullscreen with safe-area padding', async () => {
    await renderModal({ fullscreen: true });
    expect(dialogStyle()).toMatchObject({ maxWidth: '100%', paddingTop: 24, borderRadius: 0 });
  });

  it('pads a fullscreen dialog by the left and right insets for the landscape notch', async () => {
    await renderModal({ fullscreen: true });
    expect(dialogStyle()).toMatchObject({ paddingLeft: 12, paddingRight: 8, paddingBottom: 16 });
  });

  it('keeps the dialog above the iOS software keyboard', async () => {
    await renderModal();
    await expectAvoidsKeyboard('dlg');
  });

  it('keeps the card with fullscreenOnMobile on a window of 640px or more', async () => {
    await renderModal({ fullscreenOnMobile: true });
    expect(dialogStyle().borderRadius).not.toBe(0);
  });

  it('fades by default', async () => {
    await renderModal();
    expect(findHostAncestor(screen.getByTestId('dlg'), 'Modal').props.animationType).toBe('fade');
  });

  it('skips the fade when the OS asks for reduced motion', async () => {
    reduceMotionSpy.mockResolvedValue(true);
    await renderModal();
    expect(findHostAncestor(screen.getByTestId('dlg'), 'Modal').props.animationType).toBe('none');
  });

  it('keeps the dialog above the Android software keyboard', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    await renderModal();
    await expectAvoidsKeyboard('dlg', 'keyboardDidShow');
  });

  describe('on web', () => {
    beforeEach(() => {
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    });

    it('renders a non-focusable backdrop that closes on click', async () => {
      const onClose = await renderModal();
      const backdrop = screen.getByTestId('dlg-backdrop', HIDDEN);
      expect(backdrop.props.tabIndex).toBeUndefined();
      expect(backdrop.props.focusable).toBeUndefined();
      expect(backdrop.props['aria-hidden']).toBe(true);
      backdrop.props.onClick();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('omits backdrop onClick when closeOnBackdrop is false', async () => {
      await renderModal({ closeOnBackdrop: false });
      const backdrop = screen.getByTestId('dlg-backdrop', HIDDEN);
      expect(backdrop.props.onClick).toBeUndefined();
    });

    it('passes aria-label to the Modal host and omits role and aria-modal on the card', async () => {
      await renderModal();
      const card = screen.getByTestId('dlg');
      const host = findHostAncestor(card, 'Modal');
      expect(host.props['aria-label']).toBe('Editar perfil');
      expect(card.props.role).toBeUndefined();
      expect(card.props['aria-modal']).toBeUndefined();
    });

    it('forwards aria-label to the Modal host when there is no title', async () => {
      await renderModal({ title: undefined, 'aria-label': 'Aviso' });
      const host = findHostAncestor(screen.getByTestId('dlg'), 'Modal');
      expect(host.props['aria-label']).toBe('Aviso');
    });
  });
});
