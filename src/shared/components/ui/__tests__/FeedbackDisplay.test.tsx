import { fireEvent, render } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, StyleSheet, Text } from 'react-native';

import { lightTheme } from '@/styles';

import {
  Alert,
  Banner,
  Button,
  ErrorState,
} from '../index';

const loopSpy = jest.spyOn(Animated, 'loop');
const reduceMotionSpy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');

function flat(node: { props: { style?: unknown } }) {
  return StyleSheet.flatten(node.props.style as never) as Record<string, unknown>;
}

beforeEach(() => {
  loopSpy.mockReset();
  loopSpy.mockReturnValue({ start: jest.fn(), stop: jest.fn(), reset: jest.fn() });
  reduceMotionSpy.mockReset();
  reduceMotionSpy.mockResolvedValue(false);
});

describe('Feedback display primitives', () => {
  describe('Alert', () => {
    test('renders title, description and children with role alert', async () => {
      const { getByTestId, getByText } = await render(
        <Alert testID="alert" title="Atenção" description="Algo mudou">
          Detalhe extra
        </Alert>
      );

      expect(getByTestId('alert').props.role).toBe('alert');
      expect(getByText('Atenção')).toBeTruthy();
      expect(getByText('Algo mudou')).toBeTruthy();
      expect(getByText('Detalhe extra')).toBeTruthy();
    });

    test('applies variant tokens for soft, solid and outline appearances', async () => {
      const { getByTestId, rerender } = await render(
        <Alert testID="alert" variant="danger" title="Erro" />
      );
      expect(flat(getByTestId('alert')).backgroundColor).toBe(
        lightTheme.colors.dangerTint
      );

      await rerender(
        <Alert testID="alert" variant="success" appearance="solid" title="Ok" />
      );
      expect(flat(getByTestId('alert')).backgroundColor).toBe(
        lightTheme.colors.success
      );

      await rerender(
        <Alert testID="alert" variant="warning" appearance="outline" title="!" />
      );
      const outline = flat(getByTestId('alert'));
      expect(outline.backgroundColor).toBe('transparent');
      expect(outline.borderColor).toBe(lightTheme.colors.warning);
    });

    test('shows a close button only with onClose and calls it on press', async () => {
      const onClose = jest.fn();
      const { queryByRole, getByRole, rerender } = await render(
        <Alert title="Sem fechar" />
      );
      expect(queryByRole('button')).toBeNull();

      await rerender(
        <Alert title="Com fechar" onClose={onClose} closeLabel="Dispensar" />
      );
      await fireEvent.press(getByRole('button', { name: 'Dispensar' }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    test('uses the default PT-BR close label', async () => {
      const { getByRole } = await render(<Alert title="X" onClose={() => {}} />);
      expect(getByRole('button', { name: 'Fechar' })).toBeTruthy();
    });
  });

  describe('Banner', () => {
    test('renders title, description, icon and action with role status', async () => {
      const { getByRole, getByTestId, getByText } = await render(
        <Banner
          testID="banner"
          variant="warning"
          title="Sandbox"
          icon={<Text>i</Text>}
          action={<Button label="Saiba mais" onPress={() => {}} />}>
          Você está em sandbox.
        </Banner>
      );

      expect(getByTestId('banner').props.role).toBe('status');
      expect(getByTestId('banner').props['aria-live']).toBe('polite');
      expect(getByText('Sandbox')).toBeTruthy();
      expect(getByText('Você está em sandbox.')).toBeTruthy();
      expect(getByText('i')).toBeTruthy();
      expect(getByRole('button', { name: 'Saiba mais' })).toBeTruthy();
    });

    test('hides itself (uncontrolled) and calls onDismiss when dismissed', async () => {
      const onDismiss = jest.fn();
      const { getByRole, queryByText } = await render(
        <Banner dismissible onDismiss={onDismiss}>
          Manutenção às 22h
        </Banner>
      );

      await fireEvent.press(getByRole('button', { name: 'Fechar' }));
      expect(onDismiss).toHaveBeenCalledTimes(1);
      expect(queryByText('Manutenção às 22h')).toBeNull();
    });

    test('has no dismiss button unless dismissible', async () => {
      const { queryByRole } = await render(<Banner>Info</Banner>);
      expect(queryByRole('button')).toBeNull();
    });
  });

  describe('ErrorState', () => {
    test('renders PT-BR defaults and a retry button that calls onRetry', async () => {
      const onRetry = jest.fn();
      const { getByText, getByRole } = await render(
        <ErrorState onRetry={onRetry} />
      );

      expect(getByText('Algo deu errado')).toBeTruthy();
      expect(getByText('Não foi possível carregar essas informações.')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: 'Tentar novamente' }));
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    test('honors custom copy, hides an empty description and omits retry', async () => {
      const { getByText, queryByText, queryByRole } = await render(
        <ErrorState title="Falhou" description="" icon={<Text>ícone</Text>} />
      );

      expect(getByText('Falhou')).toBeTruthy();
      expect(getByText('ícone')).toBeTruthy();
      expect(queryByText('Não foi possível carregar essas informações.')).toBeNull();
      expect(queryByRole('button')).toBeNull();
    });

    test('renders nothing for an abort-like error but renders for real errors', async () => {
      const abort = Object.assign(new Error('stop'), { name: 'AbortError' });
      const { queryByTestId, rerender } = await render(
        <ErrorState testID="err" error={abort} />
      );
      expect(queryByTestId('err')).toBeNull();

      await rerender(<ErrorState testID="err" error={new Error('boom')} />);
      expect(queryByTestId('err')).toBeTruthy();
    });
  });
});
