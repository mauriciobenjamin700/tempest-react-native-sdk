import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, StyleSheet, Text } from 'react-native';

import { type AppTheme, darkTheme, lightTheme } from '../../../../styles/theme';

import { getAlertToneStyles } from '../Alert/styles.module';

import { Alert } from '../Alert';
import { Banner } from '../Banner';
import { Button } from '../Button';
import { ErrorState } from '../ErrorState';
import { Progress } from '../Progress';
import { Skeleton } from '../Skeleton';
import { Spinner } from '../Spinner';

const loopSpy = jest.spyOn(Animated, 'loop');
const reduceMotionSpy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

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
        lightTheme.colors.successSolid
      );

      await rerender(
        <Alert testID="alert" variant="warning" appearance="outline" title="!" />
      );
      const outline = flat(getByTestId('alert'));
      expect(outline.backgroundColor).toBe('transparent');
      expect(outline.borderColor).toBe(lightTheme.colors.warning);
    });

    test.each([
      ['light', lightTheme],
      ['dark', darkTheme],
    ] as [string, AppTheme][])(
      'solid appearance keeps readable text on every tone in the %s theme',
      (_mode, theme) => {
        for (const variant of ['neutral', 'info', 'success', 'warning', 'danger'] as const) {
          const tone = getAlertToneStyles(theme, variant, 'solid');
          const bg = tone.container.backgroundColor as string;
          expect(tone.text.color).toBe(tone.foreground);
          expect(contrast(bg, tone.foreground)).toBeGreaterThanOrEqual(4.1);
        }
      }
    );

    test('solid appearance uses the on-solid ink of the light dark-theme tones', () => {
      const tone = getAlertToneStyles(darkTheme, 'warning', 'solid');
      expect(tone.foreground).toBe(darkTheme.colors.warningOnSolid);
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

    test('wraps interpolated title, description and children in Text', async () => {
      const n = 3;
      const { getByText } = await render(
        <Alert title={<>Pedido {n}</>} description={['Você tem ', n, ' itens']}>
          Restam {n} dias
        </Alert>
      );
      expect(getByText('Pedido 3')).toBeTruthy();
      expect(getByText('Você tem 3 itens')).toBeTruthy();
      expect(getByText('Restam 3 dias')).toBeTruthy();
    });

    test('uses the default PT-BR close label', async () => {
      const { getByRole } = await render(<Alert title="X" onClose={() => {}} />);
      expect(getByRole('button', { name: 'Fechar' })).toBeTruthy();
    });

    test('is an assertive live region so Android announces it', async () => {
      const { getByTestId } = await render(<Alert testID="alert" title="Falha" />);
      expect(getByTestId('alert').props['aria-live']).toBe('assertive');
    });

    test('wraps a text icon in a toned Text', async () => {
      const { getByText } = await render(<Alert variant="danger" title="Falha" icon="⚠️" />);
      expect(flat(getByText('⚠️')).color).toBe(lightTheme.colors.dangerFg);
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

    test('wraps interpolated title and children in Text', async () => {
      const n = 2;
      const { getByText } = await render(
        <Banner title={['Ambiente ', n]}>Você tem {n} avisos</Banner>
      );
      expect(getByText('Ambiente 2')).toBeTruthy();
      expect(getByText('Você tem 2 avisos')).toBeTruthy();
    });

    test('has no dismiss button unless dismissible', async () => {
      const { queryByRole } = await render(<Banner>Info</Banner>);
      expect(queryByRole('button')).toBeNull();
    });

    test('wraps a text icon and a text action in Text', async () => {
      const { getByText } = await render(
        <Banner icon="⚠️" action="Ver">
          Aviso
        </Banner>
      );
      expect(getByText('⚠️')).toBeTruthy();
      expect(getByText('Ver')).toBeTruthy();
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

    test('wraps a text icon in Text', async () => {
      const { getByText } = await render(<ErrorState icon="⚠️" />);
      expect(flat(getByText('⚠️')).color).toBe(lightTheme.colors.danger);
    });
  });

  describe('Progress', () => {
    test('exposes progressbar role, value range and label-derived name', async () => {
      const { getByRole, getByText } = await render(
        <Progress value={30} max={60} label="Enviando arquivo" showLabel />
      );

      const bar = getByRole('progressbar', { name: 'Enviando arquivo' });
      expect(bar.props['aria-valuemin']).toBe(0);
      expect(bar.props['aria-valuemax']).toBe(60);
      expect(bar.props['aria-valuenow']).toBe(30);
      expect(getByText('50%')).toBeTruthy();
    });

    test('clamps the fill width and falls back to the default name', async () => {
      const { getByRole } = await render(<Progress value={250} variant="success" />);
      const bar = getByRole('progressbar', { name: 'Progresso' });
      const fill = flat(bar.children[0] as never);
      expect(fill.width).toBe('100%');
      expect(fill.backgroundColor).toBe(lightTheme.colors.success);
    });

    test.each([0, -10, Number.NaN])(
      'renders an empty fill instead of NaN%% when max is %p',
      async (max) => {
        const { getByRole, getByText } = await render(
          <Progress value={5} max={max} showLabel />
        );
        const fill = flat(getByRole('progressbar').children[0] as never);
        expect(fill.width).toBe('0%');
        expect(getByText('0%')).toBeTruthy();
      }
    );

    test('prefers aria-labelledby over a name', async () => {
      const { getByTestId } = await render(
        <Progress testID="p" aria-labelledby="title-id" aria-label="Ignorado" />
      );
      expect(getByTestId('p').props.accessibilityLabel).toBeUndefined();
      expect(getByTestId('p').props['aria-labelledby']).toBe('title-id');
    });

    test('indeterminate mode drops aria-valuenow, hides the percentage and loops', async () => {
      const { getByRole, queryByText } = await render(
        <Progress indeterminate showLabel value={40} />
      );
      const bar = getByRole('progressbar');
      expect(bar.props['aria-valuenow']).toBeUndefined();
      expect(bar.props['aria-busy']).toBe(true);
      expect(queryByText('40%')).toBeNull();
      expect(loopSpy).toHaveBeenCalled();
    });

    test('indeterminate with reduced motion renders a static bar without looping', async () => {
      reduceMotionSpy.mockResolvedValue(true);
      const start = jest.fn();
      const stop = jest.fn();
      loopSpy.mockReturnValue({ start, stop, reset: jest.fn() });
      const { getByRole } = await render(<Progress indeterminate />);
      await waitFor(() => {
        const fill = flat(getByRole('progressbar').children[0] as never);
        expect(fill.width).toBe('100%');
        expect(fill.opacity).toBe(0.5);
      });
      expect(stop).toHaveBeenCalledTimes(start.mock.calls.length);
    });

    test.each([
      [0.5, 1, 50, 100],
      [250, 100, 100, 100],
      [-5, 100, 0, 100],
      [1.5, 1, 100, 100],
      [-0.5, 1, 0, 100],
      [Number.NaN, 100, 0, 100],
      [5, 0, 0, 100],
    ])('exposes a valid integer range for value %p of %p', async (value, max, now, rangeMax) => {
      const { getByRole } = await render(<Progress value={value} max={max} />);
      const bar = getByRole('progressbar');
      expect(bar.props['aria-valuenow']).toBe(now);
      expect(bar.props['aria-valuemax']).toBe(rangeMax);
    });
  });

  describe('Spinner', () => {
    test('renders a status with default and custom labels and preset sizes', async () => {
      const { getByRole, rerender } = await render(<Spinner />);
      const md = getByRole('status', { name: 'Carregando' });
      expect(flat(md).width).toBe(20);

      await rerender(<Spinner size="xl" label="Buscando dados" />);
      expect(flat(getByRole('status', { name: 'Buscando dados' })).width).toBe(48);
      expect(loopSpy).toHaveBeenCalled();
    });

    test('wraps the ring with a caption and overlay as a polite live region', async () => {
      const { getByRole, getByText } = await render(
        <Spinner caption="Carregando pedidos…" overlay />
      );
      const status = getByRole('status');
      expect(status.props['aria-live']).toBe('polite');
      expect(flat(status).position).toBe('absolute');
      expect(getByText('Carregando pedidos…')).toBeTruthy();
    });
  });

  describe('Spinner motion and captions', () => {
    const timingSpy = jest.spyOn(Animated, 'timing');

    afterEach(() => timingSpy.mockClear());

    test('turns every 700 ms normally and slows to 2 s under reduced motion', async () => {
      await render(<Spinner />);
      expect(timingSpy).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ duration: 700 })
      );

      reduceMotionSpy.mockResolvedValue(true);
      await render(<Spinner />);
      await waitFor(() =>
        expect(timingSpy).toHaveBeenLastCalledWith(
          expect.anything(),
          expect.objectContaining({ duration: 2000 })
        )
      );
    });

    test('folds a text caption into the status name so it is announced', async () => {
      const { getByRole } = await render(
        <Spinner label="Carregando" caption="Buscando pedidos" />
      );
      expect(getByRole('status', { name: 'Carregando, Buscando pedidos' })).toBeTruthy();
    });

    test('wraps an interpolated caption in Text', async () => {
      const n = 3;
      const { getByText } = await render(<Spinner caption={['Faltam ', n, ' itens']} />);
      expect(getByText('Faltam 3 itens')).toBeTruthy();
    });

    test('announces an interpolated caption and ignores an empty one', async () => {
      const n = 3;
      const { getByRole, rerender } = await render(<Spinner caption={<>Faltam {n} itens</>} />);
      expect(getByRole('status', { name: 'Carregando, Faltam 3 itens' })).toBeTruthy();

      await rerender(<Spinner caption="" />);
      expect(getByRole('status').props.accessibilityLabel).toBe('Carregando');
    });
  });

  describe('Skeleton', () => {
    test('is hidden from assistive technology and pulses', async () => {
      const { getByTestId } = await render(<Skeleton testID="sk" />);
      const node = getByTestId('sk', { includeHiddenElements: true });
      expect(node.props['aria-hidden']).toBe(true);
      expect(node.props.importantForAccessibility).toBe('no-hide-descendants');
      expect(loopSpy).toHaveBeenCalled();
    });

    test('applies variant shapes and explicit sizes', async () => {
      const { getByTestId, rerender } = await render(
        <Skeleton testID="sk" variant="circle" width={40} height={40} />
      );
      const circle = flat(getByTestId('sk', { includeHiddenElements: true }));
      expect(circle.width).toBe(40);
      expect(circle.borderRadius).toBe(lightTheme.radius.full);

      await rerender(<Skeleton testID="sk" variant="text" width="60%" />);
      const text = flat(getByTestId('sk', { includeHiddenElements: true }));
      expect(text.width).toBe('60%');
      expect(text.height).toBe(lightTheme.typography.default.fontSize);
    });

    test('keeps a circle round when only one side is given', async () => {
      const { getByTestId, rerender } = await render(
        <Skeleton testID="sk" variant="circle" width={40} />
      );
      const byWidth = flat(getByTestId('sk', { includeHiddenElements: true }));
      expect(byWidth).toMatchObject({ width: 40, height: 'auto', aspectRatio: 1 });

      await rerender(<Skeleton testID="sk" variant="circle" height={24} />);
      const byHeight = flat(getByTestId('sk', { includeHiddenElements: true }));
      expect(byHeight).toMatchObject({ width: 'auto', height: 24, aspectRatio: 1 });
    });

    test('later mounts start static once reduced motion is known', async () => {
      reduceMotionSpy.mockResolvedValue(true);
      const first = await render(<Skeleton testID="sk" />);
      await waitFor(() => expect(reduceMotionSpy).toHaveBeenCalled());
      await first.unmount();

      loopSpy.mockClear();
      await render(<Progress indeterminate />);
      await render(<Skeleton testID="sk2" />);
      expect(loopSpy).not.toHaveBeenCalled();
    });

    test('respects reduced motion by not starting the pulse', async () => {
      reduceMotionSpy.mockResolvedValue(true);
      const start = jest.fn();
      const stop = jest.fn();
      loopSpy.mockReturnValue({ start, stop, reset: jest.fn() });
      const { getByTestId } = await render(<Skeleton testID="sk" />);
      await waitFor(() => expect(reduceMotionSpy).toHaveBeenCalled());
      expect(stop).toHaveBeenCalledTimes(start.mock.calls.length);
      expect(flat(getByTestId('sk', { includeHiddenElements: true })).opacity).toBe(1);
    });
  });
});
