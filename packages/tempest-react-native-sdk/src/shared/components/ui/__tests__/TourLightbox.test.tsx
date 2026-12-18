import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { lightTheme } from '../../../../styles/theme';

import { Lightbox } from '../Lightbox';
import { Tour, TourTarget } from '../Tour';
import { findHostAncestor } from '../__testUtils__/overlay';

type MeasureCallback = (x: number, y: number, width: number, height: number) => void;
const hostMethods = (View as unknown as { prototype: { measureInWindow: jest.Mock; focus: jest.Mock } })
  .prototype;

const HIDDEN = { includeHiddenElements: true };
const originalOS = Platform.OS;
const globals = globalThis as { document?: unknown };
const originalDocument = globals.document;

function setWeb() {
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
}

function keyDown(key: string) {
  return { nativeEvent: { key }, preventDefault: jest.fn() };
}

afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  globals.document = originalDocument;
  hostMethods.focus.mockClear();
  hostMethods.measureInWindow.mockReset();
});

describe('Tour web backdrop, focus and semantics', () => {
  const steps = [
    { target: 'a', title: <Text>Um</Text>, body: 'Primeiro' },
    { target: 'a', body: 'Segundo' },
  ];

  test('backdrops have no tabIndex on web and onClick calls onClose', async () => {
    setWeb();
    const onClose = jest.fn();
    await render(<Tour open steps={steps} onClose={onClose} />);
    const backdrops = screen.getAllByTestId('tour-backdrop', HIDDEN);
    expect(backdrops.length).toBeGreaterThan(0);
    for (const backdrop of backdrops) {
      expect(backdrop.props.tabIndex).toBeUndefined();
    }
    await fireEvent(backdrops[0], 'click');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('closing Tour restores focus to the previous activeElement on web', async () => {
    setWeb();
    const triggerEl = { focus: jest.fn(), isConnected: true };
    globals.document = { activeElement: triggerEl, contains: () => true };

    const { rerender } = await render(<Tour open steps={steps} onClose={jest.fn()} />);
    expect(triggerEl.focus).not.toHaveBeenCalled();

    await rerender(<Tour open={false} steps={steps} onClose={jest.fn()} />);
    expect(triggerEl.focus).toHaveBeenCalledTimes(1);
  });

  test('Modal receives title text (even from element) or progress fallback; card is group on web and dialog on native', async () => {
    setWeb();
    const { rerender } = await render(<Tour open steps={steps} onClose={jest.fn()} />);
    const firstModal = findHostAncestor(screen.getByText('Primeiro'), 'Modal');
    expect(firstModal.props['aria-label']).toBe('Um');

    const webCard = screen.getByText('Passo 1 de 2').parent!.parent!;
    expect(webCard.props.role).toBe('group');
    expect(webCard.props['aria-label']).toBe('Um');
    expect(webCard.props['aria-modal']).toBeUndefined();

    await fireEvent(screen.getByText('Primeiro'), 'keyDown', keyDown('ArrowRight'));
    const secondModal = findHostAncestor(screen.getByText('Segundo'), 'Modal');
    expect(secondModal.props['aria-label']).toBe('Passo 2 de 2');
    const secondCard = screen.getByText('Passo 2 de 2').parent!.parent!;
    expect(secondCard.props.role).toBe('group');
    expect(secondCard.props['aria-label']).toBe('Passo 2 de 2');

    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    await rerender(<Tour open steps={steps} onClose={jest.fn()} />);
    const nativeCard = screen.getByText('Passo 2 de 2').parent!.parent!;
    expect(nativeCard.props.role).toBe('dialog');
    expect(nativeCard.props['aria-label']).toBe('Passo 2 de 2');
    expect(nativeCard.props['aria-modal']).toBe(true);
  });

  test('title and body live inside an aria-live="polite" region', async () => {
    await render(<Tour open steps={steps} onClose={jest.fn()} />);
    const bodyNode = screen.getByText('Primeiro');
    let node = bodyNode.parent;
    let foundPolite = false;
    while (node) {
      if (node.props['aria-live'] === 'polite') {
        foundPolite = true;
        break;
      }
      node = node.parent;
    }
    expect(foundPolite).toBe(true);
    expect(StyleSheet.flatten(node!.props.style).gap).toBe(lightTheme.spacing.sm);
  });
});

describe('Tour layout: offscreen targets and safe area', () => {
  test('hides spotlight and centers card when target is completely outside the window; keeps spotlight when partially visible', async () => {
    hostMethods.measureInWindow.mockImplementation((cb: MeasureCallback) => cb(0, -100, 80, 40));
    const steps = [{ target: 'a', title: 'Passo', body: 'Corpo' }];

    const { rerender } = await render(
      <View>
        <TourTarget name="a">
          <Text>Alvo</Text>
        </TourTarget>
        <Tour open steps={steps} onClose={jest.fn()} />
      </View>
    );
    expect(screen.queryByTestId('tour-spotlight')).toBeNull();

    hostMethods.measureInWindow.mockImplementation((cb: MeasureCallback) => cb(0, -20, 80, 40));
    await rerender(
      <View>
        <TourTarget name="a">
          <Text>Alvo</Text>
        </TourTarget>
        <Tour open={false} steps={steps} onClose={jest.fn()} />
      </View>
    );
    await rerender(
      <View>
        <TourTarget name="a">
          <Text>Alvo</Text>
        </TourTarget>
        <Tour open steps={steps} onClose={jest.fn()} />
      </View>
    );
    expect(screen.getByTestId('tour-spotlight', HIDDEN)).toBeTruthy();
  });

  test('card does not invade top or bottom safe area insets', async () => {
    const winHeight = Dimensions.get('window').height;
    hostMethods.measureInWindow.mockImplementation((cb: MeasureCallback) => cb(20, 0, 100, 30));
    const steps = [{ target: 'a', title: 'Topo', body: 'Corpo', placement: 'top' as const }];

    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 40, right: 0, bottom: 48, left: 0 }}>
        <View>
          <TourTarget name="a">
            <Text>Alvo</Text>
          </TourTarget>
          <Tour open steps={steps} onClose={jest.fn()} />
        </View>
      </SafeAreaInsetsContext.Provider>
    );

    const card = screen.getByText('Passo 1 de 1').parent!.parent!;
    const cardStyle = StyleSheet.flatten(card.props.style);
    expect(cardStyle.top).toBeGreaterThanOrEqual(40 + 8);
    expect(cardStyle.top + 160).toBeLessThanOrEqual(winHeight - 48 - 8);
  });
});

describe('Lightbox semantics, navigation and safe area', () => {
  const items = [
    { src: 'https://example.com/1.jpg', alt: 'Foto 1' },
    { src: 'https://example.com/2.jpg', alt: 'Foto 2' },
    { src: 'https://example.com/3.jpg', alt: 'Foto 3' },
  ];

  test('on web Modal receives current alt and inner View has no role or aria-modal', async () => {
    setWeb();
    await render(<Lightbox open items={items} index={0} onClose={jest.fn()} />);
    const modal = findHostAncestor(screen.getByText('1 / 3'), 'Modal');
    expect(modal.type).toBe(Modal.name === 'Modal' ? 'Modal' : modal.type);
    expect(modal.props['aria-label']).toBe('Foto 1');
    const inner = screen.getByText('1 / 3').parent!.parent!;
    expect(inner.props.role).toBeUndefined();
    expect(inner.props['aria-modal']).toBeUndefined();
  });

  test('uncontrolled Lightbox resets to index prop on reopen and respects index prop changes', async () => {
    const { rerender } = await render(<Lightbox open items={items} index={1} onClose={jest.fn()} />);
    expect(screen.getByText('2 / 3')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Próxima imagem' }));
    expect(screen.getByText('3 / 3')).toBeTruthy();

    await rerender(<Lightbox open={false} items={items} index={1} onClose={jest.fn()} />);
    await rerender(<Lightbox open items={items} index={1} onClose={jest.fn()} />);
    expect(screen.getByText('2 / 3')).toBeTruthy();

    await rerender(<Lightbox open items={items} index={0} onClose={jest.fn()} />);
    expect(screen.getByText('1 / 3')).toBeTruthy();
  });

  test('when items shrink from 3 to 2 with 3rd open, ArrowRight wraps to first item with loop', async () => {
    setWeb();
    const listeners = new Map<string, Set<(event: { key: string; preventDefault: () => void }) => void>>();
    globals.document = {
      addEventListener: (type: string, fn: (event: { key: string; preventDefault: () => void }) => void) => {
        const set = listeners.get(type) ?? new Set();
        set.add(fn);
        listeners.set(type, set);
      },
      removeEventListener: (type: string, fn: (event: { key: string; preventDefault: () => void }) => void) => {
        listeners.get(type)?.delete(fn);
      },
    };

    const { rerender } = await render(<Lightbox open items={items} index={2} loop onClose={jest.fn()} />);
    expect(screen.getByText('3 / 3')).toBeTruthy();

    await rerender(<Lightbox open items={items.slice(0, 2)} index={2} loop onClose={jest.fn()} />);
    expect(screen.getByText('2 / 2')).toBeTruthy();

    await act(async () => {
      for (const fn of listeners.get('keydown') ?? []) {
        fn({ key: 'ArrowRight', preventDefault: jest.fn() });
      }
    });
    expect(screen.getByText('1 / 2')).toBeTruthy();
  });

  test('applies safe area insets as padding and keeps default spacing without insets', async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 59, bottom: 34, left: 10, right: 12 }}>
        <Lightbox open items={items} index={0} onClose={jest.fn()} />
      </SafeAreaInsetsContext.Provider>
    );
    const padded = StyleSheet.flatten(screen.getByText('1 / 3').parent!.parent!.props.style);
    expect(padded.paddingTop).toBe(59);
    expect(padded.paddingBottom).toBe(34);
    expect(padded.paddingLeft).toBe(10);
    expect(padded.paddingRight).toBe(12);

    await render(<Lightbox open items={items} index={0} onClose={jest.fn()} />);
    const defaultOverlay = StyleSheet.flatten(screen.getByText('1 / 3').parent!.parent!.props.style);
    expect(defaultOverlay.paddingTop).toBe(lightTheme.spacing.xl);
    expect(defaultOverlay.paddingBottom).toBe(lightTheme.spacing.xl);
  });

  test('an inset smaller than the default spacing does not shrink it', async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={{ top: 5, bottom: 5, left: 0, right: 0 }}>
        <Lightbox open items={items} index={0} onClose={jest.fn()} />
      </SafeAreaInsetsContext.Provider>
    );
    const overlay = StyleSheet.flatten(screen.getByText('1 / 3').parent!.parent!.props.style);
    expect(overlay.paddingTop).toBe(lightTheme.spacing.xl);
    expect(overlay.paddingBottom).toBe(lightTheme.spacing.xl);
  });
});
