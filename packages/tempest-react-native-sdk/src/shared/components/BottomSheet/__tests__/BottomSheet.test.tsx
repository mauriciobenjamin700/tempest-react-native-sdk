import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';

import { withLocale } from '../../ui/__testUtils__/i18n';
import { BottomSheet, type BottomSheetProps } from '../index';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) =>
    fn(...args),
}));

jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    __esModule: true,
    default: { View },
    Easing: { bezier: () => (value: number) => value },
    ReduceMotion: { System: 'system' },
    interpolate: (value: number) => value,
    useReducedMotion: () => false,
    useSharedValue: (initial: number) => {
      const ref = React.useRef(null);
      if (ref.current === null) {
        let current = initial;
        ref.current = {
          get: () => current,
          set: (next: number) => {
            current = next;
          },
        };
      }
      return ref.current;
    },
    useAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    withTiming: (
      toValue: number,
      _config?: unknown,
      callback?: (finished?: boolean) => void
    ) => {
      callback?.(true);
      return toValue;
    },
    withSpring: (
      toValue: number,
      _config?: unknown,
      callback?: (finished?: boolean) => void
    ) => {
      callback?.(true);
      return toValue;
    },
  };
});

type PanEndEvent = { translationY: number; velocityY: number };

const mockPanHandlers: { onEnd?: (event: PanEndEvent) => void } = {};
const mockCreatePan = jest.fn();

jest.mock('react-native-gesture-handler', () => {
  const { View } = require('react-native');
  const createPan = () => {
    mockCreatePan();
    const pan = {
      onUpdate: () => pan,
      onEnd: (handler: (event: PanEndEvent) => void) => {
        mockPanHandlers.onEnd = handler;
        return pan;
      },
    };
    return pan;
  };

  return {
    Gesture: { Pan: createPan },
    GestureDetector: ({ children }: { children: unknown }) => (
      <View testID="bottom-sheet-gesture-detector">{children}</View>
    ),
    GestureHandlerRootView: View,
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 16, left: 0 }),
}));

describe('BottomSheet', () => {
  beforeEach(() => {
    mockCreatePan.mockClear();
    mockPanHandlers.onEnd = undefined;
  });

  it('renders nothing when visible is false', async () => {
    await render(
      <BottomSheet visible={false} title="Configurações" onClose={jest.fn()}>
        <Text>Conteúdo oculto</Text>
      </BottomSheet>
    );

    expect(screen.queryByText('Configurações')).toBeNull();
    expect(screen.queryByText('Conteúdo oculto')).toBeNull();
  });

  it('renders title, subtitle, children, headerRight, and footer when visible is true', async () => {
    await render(
      <BottomSheet
        visible
        title="Editar perfil"
        subtitle="Atualize suas informações"
        headerRight={<Text>Ação</Text>}
        footer={<Text>Rodapé</Text>}
        onClose={jest.fn()}>
        <Text>Corpo do modal</Text>
      </BottomSheet>
    );

    expect(screen.getByText('Editar perfil')).toBeTruthy();
    expect(screen.getByText('Atualize suas informações')).toBeTruthy();
    expect(screen.getByText('Ação')).toBeTruthy();
    expect(screen.getByText('Corpo do modal')).toBeTruthy();
    expect(screen.getByText('Rodapé')).toBeTruthy();
  });

  it('unmounts content when visible transitions from true to false', async () => {
    const { rerender } = await render(
      <BottomSheet visible title="Detalhes" onClose={jest.fn()}>
        <Text>Conteúdo ativo</Text>
      </BottomSheet>
    );

    expect(screen.getByText('Conteúdo ativo')).toBeTruthy();

    await rerender(
      <BottomSheet visible={false} title="Detalhes" onClose={jest.fn()}>
        <Text>Conteúdo ativo</Text>
      </BottomSheet>
    );

    expect(screen.queryByText('Conteúdo ativo')).toBeNull();
  });

  it('calls onClose when the close button is pressed', async () => {
    const onClose = jest.fn();

    await render(
      <BottomSheet visible title="Filtros" onClose={onClose}>
        <Text>Opções</Text>
      </BottomSheet>
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when the backdrop is pressed', async () => {
    const onClose = jest.fn();

    await render(
      <BottomSheet visible title="Filtros" onClose={onClose}>
        <Text>Opções</Text>
      </BottomSheet>
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar modal' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('supports custom closeIcon and scrollable body', async () => {
    await render(
      <BottomSheet
        visible
        scrollable
        maxHeight="75%"
        closeIcon={<Text>X</Text>}
        onClose={jest.fn()}>
        <Text>Conteúdo rolável</Text>
      </BottomSheet>
    );

    expect(screen.getByText('X')).toBeTruthy();
    expect(screen.getByText('Conteúdo rolável')).toBeTruthy();
  });

  it('attaches the drag gesture to the grabber and header only, not to the scrollable body', async () => {
    await render(
      <BottomSheet visible scrollable title="Lista longa" onClose={jest.fn()}>
        <Text>Item rolável</Text>
      </BottomSheet>
    );

    const detector = screen.getByTestId('bottom-sheet-gesture-detector');
    expect(within(detector).getByText('Lista longa')).toBeTruthy();
    expect(within(detector).queryByText('Item rolável')).toBeNull();
    expect(screen.getByText('Item rolável')).toBeTruthy();
  });

  it('calls onClose when the sheet is dragged down past the dismiss threshold', async () => {
    const onClose = jest.fn();

    await render(
      <BottomSheet visible title="Filtros" onClose={onClose}>
        <Text>Opções</Text>
      </BottomSheet>
    );

    mockPanHandlers.onEnd?.({ translationY: 120, velocityY: 0 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('snaps back without closing when the drag stays below the dismiss threshold', async () => {
    const onClose = jest.fn();

    await render(
      <BottomSheet visible title="Filtros" onClose={onClose}>
        <Text>Opções</Text>
      </BottomSheet>
    );

    mockPanHandlers.onEnd?.({ translationY: 20, velocityY: 100 });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the pan gesture stable and calls the latest onClose after a rerender', async () => {
    const firstOnClose = jest.fn();
    const latestOnClose = jest.fn();

    const { rerender } = await render(
      <BottomSheet visible title="Filtros" onClose={firstOnClose}>
        <Text>Opções</Text>
      </BottomSheet>
    );
    const createdBeforeRerender = mockCreatePan.mock.calls.length;

    await rerender(
      <BottomSheet visible title="Filtros" onClose={latestOnClose}>
        <Text>Opções</Text>
      </BottomSheet>
    );

    expect(mockCreatePan.mock.calls.length).toBe(createdBeforeRerender);
    mockPanHandlers.onEnd?.({ translationY: 0, velocityY: 900 });
    expect(firstOnClose).not.toHaveBeenCalled();
    expect(latestOnClose).toHaveBeenCalledTimes(1);
  });
});

describe('BottomSheet i18n', () => {
  const sheet = (props: Partial<BottomSheetProps> = {}) => (
    <BottomSheet visible title="T" onClose={jest.fn()} {...props}>
      <Text>Corpo</Text>
    </BottomSheet>
  );
  const button = (name: string) => screen.getByRole('button', { name });

  it('speaks pt-BR with no provider', async () => {
    await render(sheet());
    expect(button('Fechar')).toBeTruthy();
    expect(button('Fechar modal')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', sheet()));
    expect(button('Close')).toBeTruthy();
    expect(button('Close sheet')).toBeTruthy();
  });

  it('lets the app catalog override the tempest keys', async () => {
    const es = { 'tempest.common.close': 'Cerrar', 'tempest.bottomSheet.backdrop': 'Cerrar hoja' };
    await render(withLocale('es', sheet(), { es }));
    expect(button('Cerrar')).toBeTruthy();
    expect(button('Cerrar hoja')).toBeTruthy();
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', sheet({ locale: 'en' })));
    expect(button('Close')).toBeTruthy();
    await render(withLocale('en', sheet({ closeLabel: 'Sair', backdropLabel: 'Dispensar' })));
    expect(button('Sair')).toBeTruthy();
    expect(button('Dispensar')).toBeTruthy();
  });
});

describe('BottomSheet open and dialog semantics', () => {
  it('opens with open, like Modal and Drawer', async () => {
    await render(
      <BottomSheet open title="Filtros" onClose={jest.fn()}>
        <Text>Corpo</Text>
      </BottomSheet>
    );
    expect(screen.getByText('Corpo')).toBeTruthy();
  });

  it('lets open win over the deprecated visible', async () => {
    await render(
      <BottomSheet open={false} visible title="Filtros" onClose={jest.fn()}>
        <Text>Corpo</Text>
      </BottomSheet>
    );
    expect(screen.queryByText('Corpo')).toBeNull();
  });

  it('marks the sheet as a modal dialog named by the title or aria-label', async () => {
    await render(
      <BottomSheet open title="Filtros" onClose={jest.fn()} testID="sheet">
        <Text>Corpo</Text>
      </BottomSheet>
    );
    const sheet = screen.getByTestId('sheet');
    expect(sheet.props.role).toBe('dialog');
    expect(sheet.props['aria-modal']).toBe(true);
    expect(sheet.props['aria-label']).toBe('Filtros');
    await render(
      <BottomSheet open aria-label="Opções" onClose={jest.fn()} testID="sheet">
        <Text>Corpo</Text>
      </BottomSheet>
    );
    expect(screen.getByTestId('sheet').props['aria-label']).toBe('Opções');
  });
});
