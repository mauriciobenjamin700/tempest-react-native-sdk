import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Platform, Pressable, Text } from 'react-native';

import { Tooltip } from '../Tooltip';

const originalOS = Platform.OS;
const globals = globalThis as { document?: unknown };
const originalDocument = globals.document;

function setWeb() {
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  globals.document = originalDocument;
});

describe('Tooltip on web', () => {
  test('sets aria-describedby to bubble nativeID when open and restores own value on close; never on native', async () => {
    setWeb();
    await render(
      <Tooltip content="Ajuda extra" openDelay={0}>
        <Pressable testID="trigger" aria-describedby="own-desc">
          <Text>Botão</Text>
        </Pressable>
      </Tooltip>
    );

    expect(screen.getByTestId('trigger').props['aria-describedby']).toBe('own-desc');
    await fireEvent(screen.getByTestId('trigger'), 'hoverIn');
    await act(async () => {
      jest.runAllTimers();
    });

    const bubble = screen.getByText('Ajuda extra').parent!;
    expect(bubble.props.role).toBe('tooltip');
    expect(bubble.props.nativeID).toBeTruthy();
    expect(screen.getByTestId('trigger').props['aria-describedby']).toBe(bubble.props.nativeID);

    await fireEvent(screen.getByTestId('trigger'), 'hoverOut');
    expect(screen.getByTestId('trigger').props['aria-describedby']).toBe('own-desc');

    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    await render(
      <Tooltip content="Ajuda nativa" openDelay={0}>
        <Pressable testID="native-trigger">
          <Text>Nativo</Text>
        </Pressable>
      </Tooltip>
    );
    await fireEvent(screen.getByTestId('native-trigger'), 'longPress');
    expect(screen.getByTestId('native-trigger').props['aria-describedby']).toBeUndefined();
  });

  test('Escape keydown on document closes hover-opened tooltip and removes listener on close', async () => {
    setWeb();
    const listeners = new Map<string, Set<(event: { key: string }) => void>>();
    const addEventListener = jest.fn((type: string, fn: (event: { key: string }) => void) => {
      const set = listeners.get(type) ?? new Set();
      set.add(fn);
      listeners.set(type, set);
    });
    const removeEventListener = jest.fn((type: string, fn: (event: { key: string }) => void) => {
      listeners.get(type)?.delete(fn);
    });
    globals.document = { addEventListener, removeEventListener };

    await render(
      <Tooltip content="Dica rápida" openDelay={0}>
        <Pressable testID="trigger">
          <Text>Alvo</Text>
        </Pressable>
      </Tooltip>
    );

    expect(screen.getByTestId('trigger').props.onKeyDown).toBeUndefined();

    await fireEvent(screen.getByTestId('trigger'), 'hoverIn');
    await act(async () => {
      jest.runAllTimers();
    });
    expect(screen.getByText('Dica rápida')).toBeTruthy();
    expect(addEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));

    await act(async () => {
      for (const fn of listeners.get('keydown') ?? []) {
        fn({ key: 'Escape' });
      }
    });
    expect(screen.queryByText('Dica rápida')).toBeNull();
    expect(removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(listeners.get('keydown')?.size ?? 0).toBe(0);
  });

  test('becoming disabled hides an open tooltip and it stays hidden when re-enabled', async () => {
    const { rerender } = await render(
      <Tooltip content="Dica" openDelay={0}>
        <Pressable testID="trigger">
          <Text>Alvo</Text>
        </Pressable>
      </Tooltip>
    );

    await fireEvent(screen.getByTestId('trigger'), 'longPress');
    expect(screen.getByText('Dica')).toBeTruthy();

    await rerender(
      <Tooltip content="Dica" openDelay={0} disabled>
        <Pressable testID="trigger">
          <Text>Alvo</Text>
        </Pressable>
      </Tooltip>
    );
    expect(screen.queryByText('Dica')).toBeNull();

    await rerender(
      <Tooltip content="Dica" openDelay={0} disabled={false}>
        <Pressable testID="trigger">
          <Text>Alvo</Text>
        </Pressable>
      </Tooltip>
    );
    expect(screen.queryByText('Dica')).toBeNull();
  });
});
