import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { findHostAncestor } from '../__testUtils__/overlay';

import { Button } from '../Button';
import { ContextMenu } from '../ContextMenu';
import { DropdownMenu, type DropdownMenuEntry } from '../DropdownMenu';
import { Popover } from '../Popover';

type MeasureCallback = (x: number, y: number, width: number, height: number) => void;
const hostMethods = (View as unknown as { prototype: { measureInWindow: jest.Mock; focus: jest.Mock } })
  .prototype;

const HIDDEN = { includeHiddenElements: true };
const originalOS = Platform.OS;
const globals = globalThis as { document?: unknown; window?: unknown };
const originalDocument = globals.document;
const originalWindow = globals.window;

function keyDown(key: string) {
  return { nativeEvent: { key }, preventDefault: jest.fn() };
}

function setWeb() {
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
}

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  globals.document = originalDocument;
  globals.window = originalWindow;
  hostMethods.focus.mockClear();
  hostMethods.measureInWindow.mockReset();
});

describe('floating backdrop on web', () => {
  test('Popover and DropdownMenu backdrops have no tabIndex and close on click', async () => {
    setWeb();
    await render(
      <Popover trigger={<Button label="Filtros" />} defaultOpen>
        Painel
      </Popover>
    );
    const popoverBackdrop = screen.getByTestId('floating-layer-backdrop', HIDDEN);
    expect(popoverBackdrop.props.tabIndex).toBeUndefined();
    await fireEvent(popoverBackdrop, 'click');
    expect(screen.queryByText('Painel')).toBeNull();

    await render(
      <DropdownMenu
        trigger={<Button label="Ações" />}
        items={[{ type: 'item', id: 'edit', label: 'Editar', onSelect: jest.fn() }]}
      />
    );
    await fireEvent.press(screen.getByText('Ações'));
    const menuBackdrop = screen.getByTestId('floating-layer-backdrop', HIDDEN);
    expect(menuBackdrop.props.tabIndex).toBeUndefined();
    await fireEvent(menuBackdrop, 'click');
    expect(screen.queryByRole('menuitem', { name: 'Editar' })).toBeNull();
  });
});

describe('restore focus on web', () => {
  test('returns focus to the trigger element on close when still in document', async () => {
    setWeb();
    const triggerEl = { focus: jest.fn(), isConnected: true };
    globals.document = { activeElement: triggerEl, contains: () => true };

    await render(
      <DropdownMenu
        trigger={<Button label="Menu" />}
        items={[{ type: 'item', id: 'a', label: 'Item A', onSelect: jest.fn() }]}
      />
    );
    await fireEvent.press(screen.getByText('Menu'));
    expect(triggerEl.focus).not.toHaveBeenCalled();

    await fireEvent(screen.getByTestId('floating-layer-backdrop', HIDDEN), 'click');
    expect(triggerEl.focus).toHaveBeenCalledTimes(1);
  });

  test('does not call focus if the previous element left the document', async () => {
    setWeb();
    const triggerEl = { focus: jest.fn(), isConnected: true };
    globals.document = { activeElement: triggerEl, contains: () => true };

    await render(
      <DropdownMenu
        trigger={<Button label="Menu" />}
        items={[{ type: 'item', id: 'a', label: 'Item A', onSelect: jest.fn() }]}
      />
    );
    await fireEvent.press(screen.getByText('Menu'));
    triggerEl.isConnected = false;

    await fireEvent(screen.getByTestId('floating-layer-backdrop', HIDDEN), 'click');
    expect(triggerEl.focus).not.toHaveBeenCalled();
  });
});

describe('ContextMenu trigger events', () => {
  test('opens at measured trigger rect for raw Enter event on web and empty nativeEvent on native', async () => {
    hostMethods.measureInWindow.mockImplementation((cb: MeasureCallback) => cb(40, 80, 120, 32));

    setWeb();
    const { rerender } = await render(
      <ContextMenu trigger="click" testID="ctx" items={[{ label: 'Copiar', onSelect: jest.fn() }]}>
        <Text>Alvo</Text>
      </ContextMenu>
    );
    await fireEvent(screen.getByTestId('ctx'), 'press', { key: 'Enter' });
    expect(screen.getByRole('menuitem', { name: 'Copiar' })).toBeTruthy();

    await fireEvent(screen.getByTestId('floating-layer-backdrop', HIDDEN), 'click');
    expect(screen.queryByRole('menuitem', { name: 'Copiar' })).toBeNull();

    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    await rerender(
      <ContextMenu trigger="click" testID="ctx" items={[{ label: 'Copiar', onSelect: jest.fn() }]}>
        <Text>Alvo</Text>
      </ContextMenu>
    );
    await fireEvent(screen.getByTestId('ctx'), 'press', { nativeEvent: {} });
    expect(screen.getByRole('menuitem', { name: 'Copiar' })).toBeTruthy();
  });

  test('opens at pointer coordinates including (0, 0) and subtracts scroll on web', async () => {
    setWeb();
    globals.window = { scrollX: 15, scrollY: 25 };

    await render(
      <ContextMenu trigger="click" testID="ctx" items={[{ label: 'Abrir', onSelect: jest.fn() }]}>
        <Text>Alvo</Text>
      </ContextMenu>
    );
    await fireEvent.press(screen.getByTestId('ctx'), { nativeEvent: { clientX: 0, clientY: 0 } });
    expect(screen.getByRole('menuitem', { name: 'Abrir' })).toBeTruthy();
    await fireEvent(screen.getByTestId('floating-layer-backdrop', HIDDEN), 'click');

    await fireEvent.press(screen.getByTestId('ctx'), { nativeEvent: { pageX: 100, pageY: 200 } });
    expect(screen.getByRole('menuitem', { name: 'Abrir' })).toBeTruthy();
    expect(hostMethods.measureInWindow).not.toHaveBeenCalled();
  });

  test('ignores mousedown long-press on web with trigger="contextmenu" but opens on touchstart', async () => {
    setWeb();
    await render(
      <ContextMenu testID="ctx" items={[{ label: 'Apagar', onSelect: jest.fn() }]}>
        <Text>Alvo</Text>
      </ContextMenu>
    );

    await fireEvent(screen.getByTestId('ctx'), 'longPress', {
      nativeEvent: { type: 'mousedown', clientX: 50, clientY: 60 },
    });
    expect(screen.queryByRole('menuitem', { name: 'Apagar' })).toBeNull();

    await fireEvent(screen.getByTestId('ctx'), 'longPress', {
      nativeEvent: { type: 'touchstart', clientX: 50, clientY: 60 },
    });
    expect(screen.getByRole('menuitem', { name: 'Apagar' })).toBeTruthy();
  });
});

describe('DropdownMenu keyboard and initial active item', () => {
  const items: DropdownMenuEntry[] = [
    { type: 'separator', id: 's1' },
    { type: 'item', id: 'a', label: 'Primeiro', onSelect: jest.fn() },
    { type: 'item', id: 'b', label: 'Último', onSelect: jest.fn() },
  ];

  test('on web opens with first selectable active, supports ArrowDown/ArrowUp on trigger, and Tab closes', async () => {
    setWeb();
    await render(<DropdownMenu trigger={<Button label="Opções" />} items={items} />);

    await fireEvent.press(screen.getByText('Opções'));
    expect(screen.getByRole('menuitem', { name: 'Primeiro' }).props.tabIndex).toBe(0);

    const tabEvent = keyDown('Tab');
    await fireEvent(screen.getByTestId('menu-list'), 'keyDown', tabEvent);
    expect(tabEvent.preventDefault).toHaveBeenCalled();
    expect(screen.queryByTestId('menu-list')).toBeNull();

    const downEvent = keyDown('ArrowDown');
    await fireEvent(screen.getByRole('button', { name: 'Opções' }), 'keyDown', downEvent);
    expect(downEvent.preventDefault).toHaveBeenCalled();
    expect(screen.getByRole('menuitem', { name: 'Primeiro' }).props.tabIndex).toBe(0);

    await fireEvent(screen.getByTestId('floating-layer-backdrop', HIDDEN), 'click');

    const upEvent = keyDown('ArrowUp');
    await fireEvent(screen.getByRole('button', { name: 'Opções' }), 'keyDown', upEvent);
    expect(upEvent.preventDefault).toHaveBeenCalled();
    expect(screen.getByRole('menuitem', { name: 'Último' }).props.tabIndex).toBe(0);
  });

  test('on native opens with no active item', async () => {
    await render(<DropdownMenu trigger={<Button label="Opções" />} items={items} />);
    await fireEvent.press(screen.getByText('Opções'));
    expect(screen.getByRole('menuitem', { name: 'Primeiro' }).props.tabIndex).toBeUndefined();
  });
});

describe('menu scrolling and safe area', () => {
  test('renders a ScrollView inside menu-list and respects safe area insets and maxHeight', async () => {
    hostMethods.measureInWindow.mockImplementation((cb: MeasureCallback) => cb(10, 800, 100, 40));
    const winHeight = Dimensions.get('window').height;

    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 40, right: 0, bottom: 48, left: 0 }}>
        <DropdownMenu
          trigger={<Button label="Mais" />}
          items={[{ type: 'item', id: 'a', label: 'Ação', onSelect: jest.fn() }]}
        />
      </SafeAreaInsetsContext.Provider>
    );
    await fireEvent.press(screen.getByText('Mais'));

    const menuList = screen.getByTestId('menu-list');
    const firstChild = menuList.children[0] as { type?: unknown };
    expect(firstChild.type).toBe('RCTScrollView');

    const panel = menuList.parent!;
    const panelStyle = StyleSheet.flatten(panel.props.style);
    expect(panelStyle.maxHeight).toBe(winHeight - 40 - 48 - 16);

    await fireEvent(panel, 'layout', { nativeEvent: { layout: { width: 180, height: 120 } } });
    const positionedBottom = StyleSheet.flatten(panel.props.style);
    expect(positionedBottom.top + 120).toBeLessThanOrEqual(winHeight - 48 - 8);

    hostMethods.measureInWindow.mockImplementation((cb: MeasureCallback) => cb(10, 0, 100, 40));
    await fireEvent.press(screen.getByTestId('floating-layer-backdrop', HIDDEN));
    await fireEvent.press(screen.getByText('Mais'));

    const topPanel = screen.getByTestId('menu-list').parent!;
    await fireEvent(topPanel, 'layout', { nativeEvent: { layout: { width: 180, height: 120 } } });
    const positionedTop = StyleSheet.flatten(topPanel.props.style);
    expect(positionedTop.top).toBeGreaterThanOrEqual(40 + 8);
  });
});

describe('Modal aria-label and roles', () => {
  test('on web Modal receives aria-label and Popover panel omits role; native keeps dialog role', async () => {
    setWeb();
    await render(
      <Popover trigger={<Button label="Ajuda" />} defaultOpen testID="pop">
        Texto
      </Popover>
    );
    expect(findHostAncestor(screen.getByTestId('pop'), 'Modal').props['aria-label']).toBe('Ajuda');
    expect(screen.getByTestId('pop').props.role).toBeUndefined();

    await render(
      <DropdownMenu
        trigger={<Button label="Ações" />}
        items={[{ type: 'checkbox', id: 'c', label: 'Ativo', checked: true, onSelect: jest.fn() }]}
      />
    );
    await fireEvent.press(screen.getByText('Ações'));
    expect(findHostAncestor(screen.getByTestId('menu-list'), 'Modal').props['aria-label']).toBe(
      'Ações'
    );
    expect(screen.getByRole('menuitemcheckbox', { name: 'Ativo' })).toBeTruthy();

    await render(
      <ContextMenu trigger="click" testID="ctx" items={[{ label: 'Copiar', onSelect: jest.fn() }]}>
        <Text>Alvo</Text>
      </ContextMenu>
    );
    await fireEvent.press(screen.getByTestId('ctx'), { nativeEvent: { clientX: 10, clientY: 10 } });
    expect(findHostAncestor(screen.getByTestId('menu-list'), 'Modal').props['aria-label']).toBe(
      'Menu de contexto'
    );

    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    await render(
      <Popover trigger={<Button label="Nativo" />} defaultOpen testID="pop-native">
        Texto
      </Popover>
    );
    expect(screen.getByTestId('pop-native').props.role).toBe('dialog');
  });

  test('checkbox item uses role menuitem on native', async () => {
    await render(
      <DropdownMenu
        trigger={<Button label="Ações" />}
        items={[{ type: 'checkbox', id: 'c', label: 'Ativo', checked: true, onSelect: jest.fn() }]}
      />
    );
    await fireEvent.press(screen.getByText('Ações'));
    expect(screen.getByRole('menuitem', { name: 'Ativo' })).toBeTruthy();
  });
});

describe('accessibilityEscape and resize re-measure', () => {
  test('accessibilityEscape closes Popover unless closeOnEsc is false', async () => {
    await render(
      <Popover trigger={<Button label="Abrir" />} defaultOpen testID="pop">
        Conteúdo
      </Popover>
    );
    await fireEvent(screen.getByTestId('pop'), 'accessibilityEscape');
    expect(screen.queryByText('Conteúdo')).toBeNull();

    await render(
      <Popover trigger={<Button label="Fixo" />} defaultOpen closeOnEsc={false} testID="pop-fixed">
        Fixo conteúdo
      </Popover>
    );
    await fireEvent(screen.getByTestId('pop-fixed'), 'accessibilityEscape');
    expect(screen.getByText('Fixo conteúdo')).toBeTruthy();
  });

  test('changing window dimensions while open re-measures the anchor', async () => {
    hostMethods.measureInWindow.mockImplementation((cb: MeasureCallback) => cb(10, 20, 100, 30));
    await render(
      <Popover trigger={<Button label="Abrir" />} defaultOpen>
        Conteúdo
      </Popover>
    );
    const initialCalls = hostMethods.measureInWindow.mock.calls.length;

    const current = Dimensions.get('window');
    await act(async () => {
      Dimensions.set({ window: { ...current, width: current.width + 100, height: current.height - 50 } });
    });
    expect(hostMethods.measureInWindow.mock.calls.length).toBeGreaterThan(initialCalls);
  });
});
