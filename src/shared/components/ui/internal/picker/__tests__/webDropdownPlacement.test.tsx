import { renderHook } from '@testing-library/react-native';

import {
  PICKER_DROPDOWN_GAP,
  PICKER_DROPDOWN_MAX_HEIGHT,
  placeWebDropdown,
  useWebDropdownPlacement,
} from '../webDropdownPlacement';

describe('placeWebDropdown', () => {
  test('places the list under the field with its width', () => {
    expect(placeWebDropdown({ x: 16, y: 100, width: 300, height: 46 }, 800)).toEqual({
      position: 'fixed',
      left: 16,
      width: 300,
      top: 100 + 46 + PICKER_DROPDOWN_GAP,
      maxHeight: PICKER_DROPDOWN_MAX_HEIGHT,
    });
  });

  test('flips above the field when there is more room there', () => {
    const style = placeWebDropdown({ x: 0, y: 700, width: 200, height: 46 }, 800);
    expect(style.top).toBeUndefined();
    expect(style.bottom).toBe(800 - 700 + PICKER_DROPDOWN_GAP);
  });

  test('shrinks the list to the room left in the viewport', () => {
    const style = placeWebDropdown({ x: 0, y: 150, width: 200, height: 46 }, 400);
    expect(style.top).toBe(150 + 46 + PICKER_DROPDOWN_GAP);
    expect(style.maxHeight).toBeLessThan(PICKER_DROPDOWN_MAX_HEIGHT);
  });
});

describe('useWebDropdownPlacement', () => {
  function anchor() {
    return {
      current: {
        measureInWindow: jest.fn((callback: (x: number, y: number, w: number, h: number) => void) =>
          callback(10, 120, 240, 40)
        ),
      },
    };
  }

  test('measures the anchor when enabled and drops the rect when disabled', async () => {
    const ref = anchor();
    const { result, rerender } = await renderHook(
      ({ enabled }: { enabled: boolean }) => useWebDropdownPlacement(ref as never, enabled),
      { initialProps: { enabled: true } }
    );

    expect(ref.current.measureInWindow).toHaveBeenCalled();
    expect(result.current).toMatchObject({ position: 'fixed', left: 10, width: 240, top: 164 });
    await rerender({ enabled: false });
    expect(result.current).toBeNull();
  });

  test('does nothing while disabled', async () => {
    const ref = anchor();
    const { result } = await renderHook(() => useWebDropdownPlacement(ref as never, false));

    expect(ref.current.measureInWindow).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });
});
