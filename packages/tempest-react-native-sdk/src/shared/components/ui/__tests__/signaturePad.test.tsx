import 'react-native-gesture-handler/jestSetup';
import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Gesture, GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { SignaturePad, type SignaturePadHandle } from '../SignaturePad';
import { signatureToSvg, strokeToPath } from '../SignaturePad/signatureSvg';
import { SIGNATURE_GESTURE_TEST_ID } from '../SignaturePad/useSignatureStrokes';

type Point = { x: number; y: number };

const wrapper = { wrapper: GestureHandlerRootView };

async function draw(points: Point[], last: State = State.END): Promise<void> {
  const [first, ...rest] = points;
  await act(async () => {
    fireGestureHandler(getByGestureTestId(SIGNATURE_GESTURE_TEST_ID), [
      { state: State.BEGAN, ...first },
      { state: State.ACTIVE, ...first },
      ...rest.map((point) => ({ ...point })),
      { state: last, ...(rest[rest.length - 1] ?? first) },
    ]);
  });
}

describe('SignaturePad', () => {
  test('draws strokes with the pan gesture, notifies the lifecycle and exports SVG', async () => {
    const ref = createRef<SignaturePadHandle>();
    const onBegin = jest.fn();
    const onEnd = jest.fn();
    const onEmptyChange = jest.fn();
    await render(
      <SignaturePad
        ref={ref}
        width={100}
        height={50}
        penColor="#123456"
        onBegin={onBegin}
        onEnd={onEnd}
        onEmptyChange={onEmptyChange}
      />,
      wrapper
    );
    expect(ref.current?.isEmpty()).toBe(true);
    expect(screen.getByRole('button', { name: 'Limpar' })).toBeDisabled();

    await draw([
      { x: 10, y: 10 },
      { x: 20, y: 15 },
      { x: 500, y: -5 },
    ]);

    expect(onBegin).toHaveBeenCalledTimes(1);
    expect(onEmptyChange).toHaveBeenCalledWith(false);
    expect(ref.current?.isEmpty()).toBe(false);
    const svg = ref.current?.toSVG() ?? '';
    expect(svg).toContain('d="M10 10 L20 15 L100 0"');
    expect(svg).toContain('stroke="#123456"');
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    expect(screen.getByRole('button', { name: 'Limpar' })).not.toBeDisabled();
    expect(ref.current?.toDataURL('image/png')).toBe('');
    await expect(ref.current?.toBlob('image/png')).resolves.toBeNull();
  });

  test('closes the stroke and fires onEnd when the gesture is cancelled mid-stroke', async () => {
    const ref = createRef<SignaturePadHandle>();
    const onEnd = jest.fn();
    await render(<SignaturePad ref={ref} width={100} height={50} onEnd={onEnd} />, wrapper);
    await draw(
      [
        { x: 5, y: 5 },
        { x: 5, y: 30 },
      ],
      State.CANCELLED
    );
    expect(onEnd).toHaveBeenCalledTimes(1);
    await draw([
      { x: 50, y: 5 },
      { x: 60, y: 5 },
    ]);
    const paths = ref.current?.toSVG().match(/d="[^"]+"/g);
    expect(paths).toEqual(['d="M5 5 L5 30"', 'd="M50 5 L60 5"']);
    expect(onEnd).toHaveBeenCalledTimes(2);
  });

  test('fills the measured width by default and exports at that size', async () => {
    const ref = createRef<SignaturePadHandle>();
    await render(<SignaturePad ref={ref} height={120} />, wrapper);
    const surface = screen.getByLabelText('Assinatura');
    expect(surface).toHaveStyle({ width: '100%', height: 120 });
    await fireEvent(surface, 'layout', {
      nativeEvent: { layout: { width: 320, height: 120 } },
    });
    await draw([
      { x: 300, y: 10 },
      { x: 999, y: 10 },
    ]);
    const svg = ref.current?.toSVG() ?? '';
    expect(svg).toContain('width="320" height="120" viewBox="0 0 320 120"');
    expect(svg).toContain('d="M300 10 L320 10"');
  });

  test('undo and clear drop strokes and report emptiness', async () => {
    const ref = createRef<SignaturePadHandle>();
    const onEmptyChange = jest.fn();
    await render(
      <SignaturePad ref={ref} width={100} onEmptyChange={onEmptyChange} clearLabel="Apagar" undoLabel="Voltar" />,
      wrapper
    );
    await draw([{ x: 1, y: 1 }]);
    await draw([{ x: 5, y: 5 }]);

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(ref.current?.toSVG().match(/<path/g)).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Apagar' }));
    expect(ref.current?.isEmpty()).toBe(true);
    expect(onEmptyChange.mock.calls).toEqual([[false], [true]]);
  });

  test('does not draw while disabled and hides actions on request', async () => {
    const ref = createRef<SignaturePadHandle>();
    const onBegin = jest.fn();
    await render(
      <SignaturePad ref={ref} width={100} disabled showActions={false} label="Cliente" onBegin={onBegin} />,
      wrapper
    );
    expect(screen.getByLabelText('Cliente')).toBeTruthy();
    await draw([
      { x: 1, y: 1 },
      { x: 9, y: 9 },
    ]);
    expect(onBegin).not.toHaveBeenCalled();
    expect(ref.current?.isEmpty()).toBe(true);
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('uses the hook gesture API, not the deprecated Gesture.Pan builder', async () => {
    const builder = jest.spyOn(Gesture, 'Pan');
    await render(<SignaturePad width={100} height={50} />, wrapper);
    expect(builder).not.toHaveBeenCalled();
    builder.mockRestore();
  });

  test('builds paths and SVG markup', () => {
    expect(strokeToPath([])).toBe('');
    expect(strokeToPath([{ x: 1, y: 2 }])).toBe('M1 2 L1.1 2');
    expect(
      signatureToSvg([], {
        width: 10,
        height: 5,
        penColor: '#000',
        penWidth: 2,
      })
    ).toBe('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="5" viewBox="0 0 10 5"></svg>');
  });
});
