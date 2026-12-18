import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ThemeModeContext } from '../../shared/hooks/useTheme';
import { themes } from '../../styles/theme';

import { NativeSheet } from '../NativeSheet';
import {
  DEFAULT_NATIVE_SHEET_DETENTS,
  detentKey,
  normalizeDetents,
  resolveSelectedDetent,
} from '../NativeSheet/detents';

jest.mock('@expo/ui/swift-ui', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const host = (name: string) => {
    function SwiftHostMock({ children, ...props }: { children?: React.ReactNode }) {
      return createElement(View, { testID: `swift-${name}`, ...props }, children);
    }
    return SwiftHostMock;
  };
  return {
    Host: host('Host'),
    RNHostView: host('RNHostView'),
    BottomSheet: host('BottomSheet'),
    Group: host('Group'),
  };
});

jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  interactiveDismissDisabled: (value: boolean) => ({ $type: 'interactiveDismissDisabled', value }),
  preferredColorScheme: (value: string) => ({ $type: 'preferredColorScheme', value }),
  presentationDetents: (detents: unknown, options: unknown) => ({
    $type: 'presentationDetents',
    detents,
    options,
  }),
  presentationDragIndicator: (value: string) => ({ $type: 'presentationDragIndicator', value }),
}));

describe('NativeSheet detents', () => {
  test('keeps valid detents in order and drops invalid or duplicated ones', () => {
    expect(
      normalizeDetents([
        { fraction: 0.3 },
        'medium',
        { fraction: 0 },
        { fraction: 1.5 },
        { height: -10 },
        { height: Number.NaN },
        { fraction: 0.3 },
        { height: 200 },
        'large',
      ])
    ).toEqual([{ fraction: 0.3 }, 'medium', { height: 200 }, 'large']);
  });

  test('falls back to medium and large when nothing presentable is left', () => {
    expect(normalizeDetents()).toEqual(['medium', 'large']);
    expect(normalizeDetents([])).toEqual([...DEFAULT_NATIVE_SHEET_DETENTS]);
    expect(normalizeDetents([{ fraction: 2 }])).toEqual(['medium', 'large']);
  });

  test('resolves the selection by value, not by reference', () => {
    const detents = normalizeDetents(['medium', { height: 320 }]);

    expect(resolveSelectedDetent({ height: 320 }, detents)).toBe(detents[1]);
    expect(resolveSelectedDetent('large', detents)).toBeUndefined();
    expect(resolveSelectedDetent(undefined, detents)).toBeUndefined();
    expect(detentKey({ fraction: 0.5 })).toBe('fraction:0.5');
  });
});

describe('NativeSheet', () => {
  test('maps visibility, detents and drag indicator onto the SwiftUI sheet', async () => {
    const onDetentChange = jest.fn();
    const { getByTestId, getByText } = await render(
      <NativeSheet
        visible
        onClose={jest.fn()}
        title="Filtros"
        subtitle="Refine a busca"
        footer={<Text>Aplicar</Text>}
        detents={[{ fraction: 0.4 }, 'large']}
        selectedDetent={{ fraction: 0.4 }}
        onDetentChange={onDetentChange}
        dragIndicator="hidden">
        <Text>Conteúdo</Text>
      </NativeSheet>
    );
    const sheet = getByTestId('swift-BottomSheet');
    const modifiers = getByTestId('swift-Group').props.modifiers;

    expect(sheet.props.isPresented).toBe(true);
    expect(sheet.props.fitToContents).toBe(false);
    expect(modifiers).toContainEqual({ $type: 'presentationDragIndicator', value: 'hidden' });
    expect(modifiers).toContainEqual({ $type: 'interactiveDismissDisabled', value: false });
    expect(modifiers).toContainEqual({
      $type: 'presentationDetents',
      detents: [{ fraction: 0.4 }, 'large'],
      options: { selection: { fraction: 0.4 }, onSelectionChange: onDetentChange },
    });
    expect(getByText('Filtros')).toBeTruthy();
    expect(getByText('Refine a busca')).toBeTruthy();
    expect(getByText('Conteúdo')).toBeTruthy();
    expect(getByText('Aplicar')).toBeTruthy();
  });

  test('calls onClose once when the user dismisses a visible sheet', async () => {
    const onClose = jest.fn();
    const onDismissed = jest.fn();
    const { getByTestId, rerender } = await render(
      <NativeSheet visible onClose={onClose} onDismissed={onDismissed}>
        <Text>x</Text>
      </NativeSheet>
    );

    await fireEvent(getByTestId('swift-BottomSheet'), 'isPresentedChange', true);
    expect(onClose).not.toHaveBeenCalled();
    await fireEvent(getByTestId('swift-BottomSheet'), 'isPresentedChange', false);
    expect(onClose).toHaveBeenCalledTimes(1);

    await rerender(
      <NativeSheet visible={false} onClose={onClose} onDismissed={onDismissed}>
        <Text>x</Text>
      </NativeSheet>
    );
    await fireEvent(getByTestId('swift-BottomSheet'), 'isPresentedChange', false);
    await fireEvent(getByTestId('swift-BottomSheet'), 'dismiss');
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDismissed).toHaveBeenCalledTimes(1);
  });

  test('fitToContents sizes to the content and skips detents', async () => {
    const { getByTestId } = await render(
      <NativeSheet visible onClose={jest.fn()} fitToContents dismissible={false}>
        <Text>x</Text>
      </NativeSheet>
    );
    const modifiers = getByTestId('swift-Group').props.modifiers as { $type: string }[];

    expect(getByTestId('swift-BottomSheet').props.fitToContents).toBe(true);
    expect(getByTestId('swift-RNHostView').props.matchContents).toBe(true);
    expect(modifiers.map((modifier) => modifier.$type)).not.toContain('presentationDetents');
    expect(modifiers).toContainEqual({ $type: 'interactiveDismissDisabled', value: true });
  });

  test('follows the app theme instead of the system appearance', async () => {
    const { getByTestId } = await render(
      <ThemeModeContext.Provider
        value={{
          mode: 'dark',
          preference: 'dark',
          theme: themes.dark,
          setMode: jest.fn(),
          setPreference: jest.fn(),
          toggleMode: jest.fn(),
          toggleTheme: jest.fn(),
        }}>
        <NativeSheet visible onClose={jest.fn()}>
          <Text>x</Text>
        </NativeSheet>
      </ThemeModeContext.Provider>
    );

    expect(getByTestId('swift-Host').props.colorScheme).toBe('dark');
    expect(getByTestId('swift-Group').props.modifiers).toContainEqual({
      $type: 'preferredColorScheme',
      value: 'dark',
    });
  });
});
