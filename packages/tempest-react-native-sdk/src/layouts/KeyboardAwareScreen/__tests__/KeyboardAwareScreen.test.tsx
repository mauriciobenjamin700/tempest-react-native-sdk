import { render } from '@testing-library/react-native';
import { Platform, StyleSheet, Text } from 'react-native';

import { KeyboardAwareScreen } from '..';

jest.mock('react-native', () => {
  const actual = jest.requireActual<typeof import('react-native')>('react-native');
  const { View } = actual;
  function MockAvoiding({
    behavior,
    keyboardVerticalOffset,
    ...props
  }: import('react-native').KeyboardAvoidingViewProps) {
    return (
      <View
        testID="keyboard-avoiding"
        accessibilityHint={`${behavior}:${keyboardVerticalOffset ?? 0}`}
        {...props}
      />
    );
  }
  return Object.create(actual, { KeyboardAvoidingView: { value: MockAvoiding } });
});

describe('KeyboardAwareScreen', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test.each(['ios', 'android'] as const)(
    '%s: wraps the children in a flex KeyboardAvoidingView with padding',
    async (os) => {
      Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
      const view = await render(
        <KeyboardAwareScreen keyboardVerticalOffset={64} testID="screen">
          <Text>Formulário</Text>
        </KeyboardAwareScreen>
      );
      const avoiding = view.getByTestId('screen');
      expect(avoiding.props.accessibilityHint).toBe('padding:64');
      expect(StyleSheet.flatten(avoiding.props.style).flex).toBe(1);
      expect(view.getByText('Formulário')).toBeTruthy();
    }
  );

  test('takes a behavior override', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const view = await render(
      <KeyboardAwareScreen behavior="height">
        <Text>Formulário</Text>
      </KeyboardAwareScreen>
    );
    expect(view.getByTestId('keyboard-avoiding').props.accessibilityHint).toBe('height:0');
  });

  test('web: renders a plain flex view, since the browser resizes on its own', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const view = await render(
      <KeyboardAwareScreen testID="screen" style={{ padding: 8 }}>
        <Text>Formulário</Text>
      </KeyboardAwareScreen>
    );
    const screen = view.getByTestId('screen');
    expect(screen.props.accessibilityHint).toBeUndefined();
    expect(StyleSheet.flatten(screen.props.style)).toEqual({ flex: 1, padding: 8 });
  });
});
