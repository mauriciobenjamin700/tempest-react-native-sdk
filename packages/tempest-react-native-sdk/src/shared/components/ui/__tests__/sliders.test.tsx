import { fireEvent, render } from '@testing-library/react-native';

import { RangeSlider } from '../RangeSlider';
import { Slider } from '../Slider';

type PointerEvent = { x: number };
type GestureConfig = {
  enabled?: boolean;
  onActivate?: (event: PointerEvent) => void;
  onUpdate?: (event: PointerEvent) => void;
};

const mockGestures: { pan?: GestureConfig; tap?: GestureConfig; touchAction?: string } = {};

jest.mock('react-native-gesture-handler', () => ({
  usePanGesture: (config: GestureConfig) => {
    mockGestures.pan = config;
    return config;
  },
  useTapGesture: (config: GestureConfig) => {
    mockGestures.tap = config;
    return config;
  },
  useExclusiveGestures: (...gestures: unknown[]) => gestures,
  GestureDetector: ({ children, touchAction }: { children: unknown; touchAction?: string }) => {
    mockGestures.touchAction = touchAction;
    return children;
  },
}));

const TRACK_WIDTH = 218;
const THUMB_INSET = 9;

/**
 * Converts a track ratio to the `x` the gesture reports for a 200px usable track.
 *
 * @param ratio - Ratio along the usable track.
 * @returns The x coordinate inside the field.
 */
function xAt(ratio: number): number {
  return THUMB_INSET + ratio * (TRACK_WIDTH - THUMB_INSET * 2);
}

/**
 * Builds a key event as react-native-web hands it to `onKeyDown`.
 *
 * @param key - DOM key name.
 * @returns The event and its `preventDefault` spy.
 */
function keyEvent(key: string) {
  const preventDefault = jest.fn();
  return { event: { nativeEvent: { key }, preventDefault }, preventDefault };
}

/**
 * Measures the slider field so gesture x coordinates can be converted.
 *
 * @param field - The element carrying `onLayout`.
 */
async function layout(field: Parameters<typeof fireEvent>[0]): Promise<void> {
  await fireEvent(field, 'layout', {
    nativeEvent: { layout: { width: TRACK_WIDTH, height: 28, x: 0, y: 0 } },
  });
}

describe('Slider', () => {
  test('exposes an adjustable with value, label and formatted text', async () => {
    const { getByRole, getByText } = await render(
      <Slider value={40} onChange={jest.fn()} label="Volume" formatValue={(v) => `${v}%`} />
    );
    const slider = getByRole('adjustable', { name: 'Volume' });

    expect(slider.props['aria-valuenow']).toBe(40);
    expect(slider.props['aria-valuemin']).toBe(0);
    expect(slider.props['aria-valuemax']).toBe(100);
    expect(slider.props['aria-valuetext']).toBe('40%');
    expect(getByText('40%')).toBeTruthy();
  });

  test('tap jumps and drag scrubs to snapped values', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Slider value={0} onChange={onChange} step={10} aria-label="Brilho" />
    );
    await layout(getByRole('adjustable', { name: 'Brilho' }));

    mockGestures.tap?.onActivate?.({ x: xAt(0.43) });
    mockGestures.pan?.onUpdate?.({ x: xAt(0.88) });
    mockGestures.pan?.onUpdate?.({ x: xAt(-1) });

    expect(onChange.mock.calls).toEqual([[40], [90]]);
  });

  test('accessibility actions and keys move by step and stay in bounds', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Slider value={95} onChange={onChange} step={5} label="Zoom" />
    );
    const slider = getByRole('adjustable', { name: 'Zoom' });

    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    const home = keyEvent('Home');
    await fireEvent(slider, 'keyDown', home.event);
    await fireEvent(slider, 'keyDown', keyEvent('PageDown').event);
    await fireEvent(slider, 'keyDown', keyEvent('Tab').event);

    expect(onChange.mock.calls).toEqual([[90], [100], [0], [85]]);
    expect(home.preventDefault).toHaveBeenCalled();
  });

  test('disabled ignores keys, actions and gestures', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <Slider value={50} onChange={onChange} disabled label="Off" />
    );
    const slider = getByRole('adjustable', { name: 'Off' });

    await fireEvent(slider, 'keyDown', keyEvent('ArrowRight').event);
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });

    expect(onChange).not.toHaveBeenCalled();
    expect(mockGestures.pan?.enabled).toBe(false);
    expect(slider.props.focusable).toBe(false);
  });

  test.each(['altKey', 'ctrlKey', 'metaKey'])('leaves %s shortcuts to the browser', async (modifier) => {
    const onChange = jest.fn();
    const { getByRole } = await render(<Slider value={50} onChange={onChange} label="Zoom" />);
    const { event, preventDefault } = keyEvent('ArrowLeft');

    await fireEvent(getByRole('adjustable', { name: 'Zoom' }), 'keyDown', {
      ...event,
      nativeEvent: { ...event.nativeEvent, [modifier]: true },
    });

    expect(onChange).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });
});

describe('RangeSlider', () => {
  test('names each thumb and shows the default range badge', async () => {
    const { getByRole, getByText, rerender } = await render(
      <RangeSlider value={[20, 80]} onChange={jest.fn()} label="Preço" />
    );

    expect(getByRole('adjustable', { name: 'Preço (mínimo)' }).props['aria-valuenow']).toBe(20);
    expect(getByRole('adjustable', { name: 'Preço (máximo)' }).props['aria-valuenow']).toBe(80);
    expect(getByText('20 – 80')).toBeTruthy();

    await rerender(<RangeSlider value={[20, 80]} onChange={jest.fn()} />);
    expect(getByRole('adjustable', { name: 'Mínimo' })).toBeTruthy();
    expect(getByRole('adjustable', { name: 'Máximo' })).toBeTruthy();
  });

  test('a drag moves the nearest thumb and stops at the other one', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <RangeSlider value={[20, 80]} onChange={onChange} aria-label="Faixa" />
    );
    const field = getByRole('adjustable', { name: 'Faixa (mínimo)' }).parent?.parent;
    if (!field) {
      throw new Error('field not found');
    }
    await layout(field);

    mockGestures.pan?.onActivate?.({ x: xAt(0.7) });
    mockGestures.pan?.onUpdate?.({ x: xAt(0.1) });

    expect(onChange.mock.calls).toEqual([[[20, 70]], [[20, 20]]]);
  });

  test('keys on a thumb are bounded by the other thumb', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <RangeSlider value={[30, 60]} onChange={onChange} label="Idade" />
    );

    await fireEvent(getByRole('adjustable', { name: 'Idade (mínimo)' }), 'keyDown', keyEvent('End').event);
    await fireEvent(
      getByRole('adjustable', { name: 'Idade (máximo)' }),
      'accessibilityAction',
      { nativeEvent: { actionName: 'decrement' } }
    );

    expect(onChange.mock.calls).toEqual([[[60, 60]], [[30, 59]]]);
  });

  test.each([
    ['right', 0.9, [50, 100]],
    ['left', 0.1, [0, 50]],
  ] as const)('overlapping thumbs split when dragged to the %s', async (_side, ratio, expected) => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <RangeSlider value={[50, 50]} onChange={onChange} step={50} aria-label="Faixa" />
    );
    const field = getByRole('adjustable', { name: 'Faixa (mínimo)' }).parent?.parent;
    if (!field) {
      throw new Error('field not found');
    }
    await layout(field);

    mockGestures.pan?.onActivate?.({ x: xAt(0.52) });
    expect(onChange).not.toHaveBeenCalled();
    mockGestures.pan?.onUpdate?.({ x: xAt(ratio) });

    expect(onChange.mock.calls).toEqual([[expected]]);
  });

  test('a new gesture picks its thumb again', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <RangeSlider value={[20, 80]} onChange={onChange} aria-label="Faixa" />
    );
    const field = getByRole('adjustable', { name: 'Faixa (mínimo)' }).parent?.parent;
    if (!field) {
      throw new Error('field not found');
    }
    await layout(field);

    mockGestures.pan?.onActivate?.({ x: xAt(0.1) });
    mockGestures.pan?.onActivate?.({ x: xAt(0.9) });

    expect(onChange.mock.calls).toEqual([[[10, 80]], [[20, 90]]]);
  });

  test('each thumb announces its own value instead of a percentage', async () => {
    const { getByRole } = await render(
      <RangeSlider value={[200, 800]} onChange={jest.fn()} max={1000} label="Preço" />
    );

    expect(getByRole('adjustable', { name: 'Preço (mínimo)' }).props['aria-valuetext']).toBe('200');
    expect(getByRole('adjustable', { name: 'Preço (máximo)' }).props['aria-valuetext']).toBe('800');
  });

  test('sliders keep the page scrollable on touch browsers', async () => {
    await render(<Slider value={1} onChange={jest.fn()} />);
    expect(mockGestures.touchAction).toBe('pan-y');

    mockGestures.touchAction = undefined;
    await render(<RangeSlider value={[1, 2]} onChange={jest.fn()} />);
    expect(mockGestures.touchAction).toBe('pan-y');
  });
});
