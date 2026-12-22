import { fireEvent, render } from '@testing-library/react-native';

import { DemoRenderer } from '../components/DemoRenderer';

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) => fn(...args),
}));

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { bezier: () => (value: number) => value },
    ReduceMotion: { System: 'system' },
    interpolate: (value: number) => value,
    useReducedMotion: () => false,
    useSharedValue: (initial: number) => ({ get: () => initial, set: () => undefined }),
    useAnimatedStyle: (updater: () => Record<string, unknown>) => updater(),
    withTiming: (toValue: number) => toValue,
    withSpring: (toValue: number) => toValue,
  };
});

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: unknown) => config,
  GestureDetector: ({ children }: { children: unknown }) => children,
}));

describe('data visualization demos', () => {
  test('ChartsDemo switches the chart kind and opens a tooltip', async () => {
    const { getByTestId, getByRole, getAllByRole, getAllByTestId } = await render(<DemoRenderer slug="charts" />);
    expect(getByTestId('playground-charts')).toBeTruthy();
    await fireEvent(getAllByTestId('chart-frame')[0], 'layout', { nativeEvent: { layout: { width: 320, height: 300 } } });
    await fireEvent.press(getAllByRole('button', { name: /^\d{2}:\d{2}: Receita R\$/ })[0]);
    expect(getByTestId('chart-tooltip')).toBeTruthy();
    await fireEvent.press(getByRole('tab', { name: 'Linhas' }));
    expect(getByRole('tab', { name: 'Linhas' })).toBeSelected();
  });

  test('ContentDemo renders the QR for the typed payload', async () => {
    const { getByLabelText, getByDisplayValue } = await render(<DemoRenderer slug="content-display" />);
    await fireEvent.changeText(getByDisplayValue('https://tempest.dev/convite/abc123'), 'oi');
    expect(getByLabelText('QR code: oi')).toBeTruthy();
  });

  test('PlanningDemo moves a card with an accessibility action', async () => {
    const { getByTestId, getByText } = await render(<DemoRenderer slug="planning" />);
    await fireEvent(getByTestId('kanban-card-1'), 'accessibilityAction', { nativeEvent: { actionName: 'next' } });
    expect(getByTestId('kanban-column-doing')).toHaveTextContent(/Corrigir login/);
    expect(getByText(/Toque em um evento/)).toBeTruthy();
  });
});
