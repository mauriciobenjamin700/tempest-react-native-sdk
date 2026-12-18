import { type ComponentRef, useRef } from 'react';
import { View } from 'react-native';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';

import { useLongPress } from '../useLongPress';
import { useLongPressHandlers } from '../useLongPressHandlers';

function touch(pageX: number, pageY: number) {
  return { nativeEvent: { pageX, pageY } };
}

async function advance(ms: number): Promise<void> {
  await act(() => {
    jest.advanceTimersByTime(ms);
  });
}

function LongPressTarget({ fn, delay }: { fn: () => void; delay?: number }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const props = useLongPress(ref, fn, { delay, moveThreshold: 10 });
  return <View ref={ref} testID="target" {...props} />;
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('useLongPress', () => {
  it('fires after the delay while held', async () => {
    const fn = jest.fn();
    await render(<LongPressTarget fn={fn} delay={300} />);
    await fireEvent(screen.getByTestId('target'), 'touchStart', touch(0, 0));
    await advance(299);
    expect(fn).not.toHaveBeenCalled();
    await advance(1);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('cancels when released before the delay', async () => {
    const fn = jest.fn();
    await render(<LongPressTarget fn={fn} />);
    await fireEvent(screen.getByTestId('target'), 'touchStart', touch(0, 0));
    await advance(200);
    await fireEvent(screen.getByTestId('target'), 'touchEnd');
    await advance(1000);
    expect(fn).not.toHaveBeenCalled();
  });

  it('cancels when the finger moves beyond the threshold, not within it', async () => {
    const fn = jest.fn();
    await render(<LongPressTarget fn={fn} />);
    const target = screen.getByTestId('target');
    await fireEvent(target, 'touchStart', touch(0, 0));
    await fireEvent(target, 'touchMove', touch(3, 4));
    await advance(500);
    expect(fn).toHaveBeenCalledTimes(1);
    await fireEvent(target, 'touchStart', touch(0, 0));
    await fireEvent(target, 'touchMove', touch(30, 40));
    await advance(1000);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('useLongPressHandlers', () => {
  it('fires after the delay when held, not when released earlier', async () => {
    const onLongPress = jest.fn();
    const { result } = await renderHook(() => useLongPressHandlers(onLongPress, { delayMs: 400 }));
    await act(() => result.current.onTouchStart(touch(0, 0)));
    await act(() => result.current.onTouchEnd());
    await advance(1000);
    expect(onLongPress).not.toHaveBeenCalled();
    await act(() => result.current.onTouchStart(touch(0, 0)));
    await advance(400);
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it('wasLongPress guards the press that follows a hold', async () => {
    const { result } = await renderHook(() => useLongPressHandlers(jest.fn()));
    await act(() => result.current.onTouchStart());
    await advance(500);
    expect(result.current.wasLongPress()).toBe(true);
    await act(() => result.current.onTouchStart());
    await act(() => result.current.onTouchEnd());
    expect(result.current.wasLongPress()).toBe(false);
  });

  it('tolerates finger jitter but cancels a real move or an OS cancel', async () => {
    const onLongPress = jest.fn();
    const { result } = await renderHook(() => useLongPressHandlers(onLongPress));
    await act(() => result.current.onTouchStart(touch(10, 10)));
    await act(() => result.current.onTouchMove(touch(12, 12)));
    await advance(500);
    expect(onLongPress).toHaveBeenCalledTimes(1);
    await act(() => result.current.onTouchStart(touch(10, 10)));
    await act(() => result.current.onTouchMove(touch(60, 10)));
    await act(() => result.current.onTouchStart(touch(10, 10)));
    await act(() => result.current.onTouchCancel());
    await advance(1000);
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it('fires immediately on contextmenu and prevents default', async () => {
    const onLongPress = jest.fn();
    const preventDefault = jest.fn();
    const { result } = await renderHook(() => useLongPressHandlers(onLongPress));
    await act(() => result.current.onContextMenu({ preventDefault }));
    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalled();
    expect(result.current.wasLongPress()).toBe(true);
  });

  it('is inert when disabled', async () => {
    const onLongPress = jest.fn();
    const { result } = await renderHook(() => useLongPressHandlers(onLongPress, { disabled: true }));
    await act(() => result.current.onMouseDown());
    await act(() => result.current.onContextMenu({}));
    await advance(1000);
    expect(onLongPress).not.toHaveBeenCalled();
  });
});
