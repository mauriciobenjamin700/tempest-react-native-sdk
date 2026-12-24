import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform, StyleSheet } from 'react-native';

import { getDrawerFrame } from '../Drawer/placement';
import { Drawer, type DrawerProps } from '../Drawer';
import { expectAvoidsKeyboard, findHostAncestor } from '../__testUtils__/overlay';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 30, right: 0, bottom: 20, left: 0 }),
}));

const reduceMotionSpy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
const HIDDEN = { includeHiddenElements: true };
const INSETS = { top: 30, right: 4, bottom: 20, left: 6 };
const originalOS = Platform.OS;

beforeEach(() => {
  reduceMotionSpy.mockReset();
  reduceMotionSpy.mockResolvedValue(true);
});

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
});

async function renderDrawer(props: Partial<DrawerProps> = {}) {
  const onClose = jest.fn();
  await render(
    <Drawer open onClose={onClose} title="Filtros" testID="drawer" footer="Rodapé" {...props}>
      Corpo do drawer
    </Drawer>
  );
  return onClose;
}

function panelStyle() {
  return StyleSheet.flatten(screen.getByTestId('drawer').props.style);
}

describe('Drawer', () => {
  it('renders title, body and footer on the right edge by default', async () => {
    await renderDrawer();
    expect(screen.getByRole('heading', { name: 'Filtros' })).toBeOnTheScreen();
    expect(screen.getByText('Corpo do drawer')).toBeOnTheScreen();
    expect(screen.getByText('Rodapé')).toBeOnTheScreen();
    expect(panelStyle()).toMatchObject({ right: 0, top: 0, bottom: 0, paddingTop: 30 });
  });

  it('closes from the close button, the backdrop and the back button', async () => {
    const onClose = await renderDrawer();
    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
    await fireEvent.press(screen.getByTestId('drawer-backdrop', HIDDEN));
    await fireEvent(findHostAncestor(screen.getByTestId('drawer'), 'Modal'), 'requestClose');
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('honours closeOnBackdrop and closeOnEsc set to false', async () => {
    const onClose = await renderDrawer({ closeOnBackdrop: false, closeOnEsc: false });
    await fireEvent.press(screen.getByTestId('drawer-backdrop', HIDDEN));
    await fireEvent(findHostAncestor(screen.getByTestId('drawer'), 'Modal'), 'requestClose');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('switches to mobilePlacement on a narrow window and shows the handle', async () => {
    await renderDrawer({ placement: 'left', mobilePlacement: 'bottom', showHandle: true });
    expect(panelStyle()).toMatchObject({ bottom: 0, left: 0, right: 0, paddingBottom: 20 });
  });

  it('renders nothing while closed', async () => {
    await renderDrawer({ open: false });
    expect(screen.queryByText('Corpo do drawer')).toBeNull();
  });

  it('keeps a bottom sheet above the iOS software keyboard', async () => {
    await renderDrawer({ placement: 'bottom' });
    await expectAvoidsKeyboard('drawer');
  });

  it('keeps a bottom sheet above the Android software keyboard', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    await renderDrawer({ placement: 'bottom' });
    await expectAvoidsKeyboard('drawer', 'keyboardDidShow');
  });

  describe('on web', () => {
    beforeEach(() => {
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    });

    it('renders a non-focusable backdrop that closes on click', async () => {
      const onClose = await renderDrawer();
      const backdrop = screen.getByTestId('drawer-backdrop', HIDDEN);
      expect(backdrop.props.tabIndex).toBeUndefined();
      expect(backdrop.props.focusable).toBeUndefined();
      expect(backdrop.props['aria-hidden']).toBe(true);
      backdrop.props.onClick();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('omits backdrop onClick when closeOnBackdrop is false', async () => {
      await renderDrawer({ closeOnBackdrop: false });
      const backdrop = screen.getByTestId('drawer-backdrop', HIDDEN);
      expect(backdrop.props.onClick).toBeUndefined();
    });

    it('passes aria-label to the Modal host and omits role and aria-modal on the panel', async () => {
      await renderDrawer();
      const panel = screen.getByTestId('drawer');
      const host = findHostAncestor(panel, 'Modal');
      expect(host.props['aria-label']).toBe('Filtros');
      expect(panel.props.role).toBeUndefined();
      expect(panel.props['aria-modal']).toBeUndefined();
    });

    it('forwards aria-label to the Modal host when there is no title', async () => {
      await renderDrawer({ title: undefined, 'aria-label': 'Menu principal' });
      const host = findHostAncestor(screen.getByTestId('drawer'), 'Modal');
      expect(host.props['aria-label']).toBe('Menu principal');
    });

    it('prefers the text title over aria-label', async () => {
      await renderDrawer({ 'aria-label': 'Menu principal' });
      const host = findHostAncestor(screen.getByTestId('drawer'), 'Modal');
      expect(host.props['aria-label']).toBe('Filtros');
    });
  });
});

describe('getDrawerFrame', () => {
  const window = { width: 400, height: 800 };

  it('caps side panels at min(420, 92% of the width) and slides along x', () => {
    expect(getDrawerFrame('right', window, INSETS)).toMatchObject({
      frame: { right: 0, width: 368, paddingRight: 4, paddingTop: 30 },
      offset: 368,
      axis: 'x',
    });
    expect(getDrawerFrame('left', window, INSETS)).toMatchObject({
      frame: { left: 0, paddingLeft: 6 },
      offset: -368,
    });
  });

  it('caps top/bottom panels at min(480, 70% of the height) and slides along y', () => {
    expect(getDrawerFrame('bottom', window, INSETS)).toMatchObject({
      frame: { bottom: 0, height: 480, maxHeight: '100%', paddingBottom: 20 },
      offset: 480,
      axis: 'y',
    });
    expect(getDrawerFrame('top', { width: 400, height: 500 }, INSETS)).toMatchObject({
      frame: { top: 0, height: 350, paddingTop: 30 },
      offset: -350,
    });
  });

  it('sizes top/bottom panels to their content, under the same cap, when fitContent is set', () => {
    const { frame, offset } = getDrawerFrame('bottom', window, INSETS, { fitContent: true });
    expect(frame.height).toBeUndefined();
    expect(frame).toMatchObject({ bottom: 0, maxHeight: 480, paddingBottom: 20 });
    expect(offset).toBe(480);
    expect(getDrawerFrame('right', window, INSETS, { fitContent: true }).frame).toMatchObject({ width: 368 });
  });
});

describe('Drawer fitContent', () => {
  it('lets a bottom panel shrink to its content instead of a fixed height', async () => {
    await renderDrawer({ placement: 'bottom', fitContent: true });
    const panel = panelStyle();
    expect(panel.height).toBeUndefined();
    expect(typeof panel.maxHeight).toBe('number');
    const body = StyleSheet.flatten(screen.getByTestId('drawer-scroll').props.style);
    expect(body.flex).toBeUndefined();
    expect(body.flexGrow).toBe(0);
  });

  it('keeps the fixed height by default', async () => {
    await renderDrawer({ placement: 'bottom' });
    expect(typeof panelStyle().height).toBe('number');
  });
});
