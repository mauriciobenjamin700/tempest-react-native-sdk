import { fireEvent, render } from '@testing-library/react-native';

import { DemoRenderer } from '../components/DemoRenderer';

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SafeAreaView: View };
});

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) => fn(...args),
}));

jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const pan = { activeOffsetY: () => pan, onUpdate: () => pan, onEnd: () => pan };
  return {
    Gesture: { Pan: () => pan },
    GestureDetector: ({ children }: { children: unknown }) => children,
    GestureHandlerRootView: View,
  };
});

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  class Keyframe {
    duration() {
      return this;
    }
    delay() {
      return this;
    }
    reduceMotion() {
      return this;
    }
  }
  const easing = (value: number) => value;
  return {
    __esModule: true,
    default: { View },
    Keyframe,
    Easing: { out: () => easing, cubic: easing, bezier: () => easing },
    ReduceMotion: { System: 'system' },
    useReducedMotion: () => false,
  };
});

describe('Navigation showcase demos', () => {
  test('navigation-shell: rail drives the section, back button counts, tabs switch', async () => {
    const { getAllByRole, getByText, getByRole } = await render(
      <DemoRenderer slug="navigation-shell" />
    );
    expect(getByText('Seção ativa: home')).toBeTruthy();
    const pedidos = getAllByRole('button', { name: 'Pedidos' });
    await fireEvent.press(pedidos[pedidos.length - 1]);
    expect(getByText('Seção ativa: orders')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Voltar' }));
    expect(getByText('Voltar pressionado: 1')).toBeTruthy();
    await fireEvent.press(getByRole('tab', { name: 'Entrega' }));
    expect(getByText('Chega amanhã.')).toBeTruthy();
  });

  test('navigation-shell: a phone window shows the bottom nav in the shell', async () => {
    const { getByRole, getByText } = await render(<DemoRenderer slug="navigation-shell" />);
    await fireEvent.press(getByRole('tab', { name: 'Relatórios' }));
    expect(getByText('Seção ativa: reports')).toBeTruthy();
  });

  test('layout-helpers: the For inside Grid fills three columns per row', async () => {
    const { getByText } = await render(<DemoRenderer slug="layout-helpers" />);
    const rowOf = (text: string) => getByText(text).parent?.parent?.parent;
    expect(rowOf('Um')).toBe(rowOf('Três'));
    expect(rowOf('Um')?.children).toHaveLength(3);
    expect(rowOf('Quatro')).not.toBe(rowOf('Um'));
  });

  test('layout-helpers: renders the grid cells and the reveal list', async () => {
    const { getByText } = await render(<DemoRenderer slug="layout-helpers" />);
    expect(getByText('Cinco')).toBeTruthy();
    expect(getByText('Terceiro')).toBeTruthy();
    expect(getByText('Janela estreita: Stack vertical.')).toBeTruthy();
  });
});
