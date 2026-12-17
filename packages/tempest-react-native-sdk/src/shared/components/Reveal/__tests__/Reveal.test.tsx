import { render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { lightTheme } from '../../../../styles/theme';

import { Reveal } from '../index';
import { revealKeyframes } from '../keyframes';

const mockReduced = { value: false };

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  class Keyframe {
    definition: unknown;
    config: Record<string, unknown> = {};
    constructor(definition: unknown) {
      this.definition = definition;
    }
    duration(ms: number) {
      this.config.duration = ms;
      return this;
    }
    delay(ms: number) {
      this.config.delay = ms;
      return this;
    }
    reduceMotion(mode: string) {
      this.config.reduceMotion = mode;
      return this;
    }
  }
  const easing = (value: number) => value;
  return {
    __esModule: true,
    default: { View },
    Keyframe,
    Easing: { out: () => easing, cubic: easing },
    ReduceMotion: { System: 'system' },
    useReducedMotion: () => mockReduced.value,
  };
});

describe('Reveal', () => {
  afterEach(() => {
    mockReduced.value = false;
  });

  test('attaches an entering keyframe with the variant, duration and delay', async () => {
    const { getByTestId } = await render(
      <Reveal testID="r" variant="left" duration={300} delay={80}>
        <Text>oi</Text>
      </Reveal>
    );
    const entering = getByTestId('r').props.entering;
    expect(entering.definition[0]).toEqual({ opacity: 0, transform: [{ translateX: 24 }] });
    expect(entering.definition[100]).toMatchObject({ opacity: 1, transform: [{ translateX: 0 }] });
    expect(entering.config).toEqual({ duration: 300, delay: 80, reduceMotion: 'system' });
  });

  test('defaults to the web "up" travel and 420ms', async () => {
    const { getByTestId } = await render(<Reveal testID="r">texto solto</Reveal>);
    const entering = getByTestId('r').props.entering;
    expect(entering.definition[0].transform).toEqual([{ translateY: 24 }]);
    expect(entering.config.duration).toBe(420);
  });

  test('wraps plain text in themed body text', async () => {
    const { getByText } = await render(<Reveal>texto solto</Reveal>);
    expect(StyleSheet.flatten(getByText('texto solto').props.style).color).toBe(
      lightTheme.colors.text
    );
  });

  test('renders without animation under reduced motion', async () => {
    mockReduced.value = true;
    const { getByTestId, getByText } = await render(
      <Reveal testID="r">
        <Text>estático</Text>
      </Reveal>
    );
    expect(getByTestId('r').props.entering).toBeUndefined();
    expect(getByText('estático')).toBeTruthy();
  });

  test('keyframes for fade and scale match the web stylesheet', () => {
    expect(revealKeyframes('fade')[0]).toEqual({ opacity: 0 });
    expect(revealKeyframes('scale')[0]).toEqual({ opacity: 0, transform: [{ scale: 0.95 }] });
    expect(revealKeyframes('down')[0]).toEqual({ opacity: 0, transform: [{ translateY: -24 }] });
  });
});
