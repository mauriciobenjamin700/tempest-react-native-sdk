import { renderHook } from '@testing-library/react-native';

import {
  PICKER_DROPDOWN_GAP,
  PICKER_DROPDOWN_MAX_HEIGHT,
  PICKER_DROPDOWN_MIN_WIDTH,
  placeWebDropdown,
  useWebDropdownPlacement,
} from '../webDropdownPlacement';
import { revealDelta } from '../useRevealActiveOption';

describe('placeWebDropdown', () => {
  test('places the list under the field with its width', () => {
    expect(placeWebDropdown({ x: 16, y: 100, width: 300, height: 46 }, 800, 1024)).toEqual({
      position: 'fixed',
      left: 16,
      width: 300,
      top: 100 + 46 + PICKER_DROPDOWN_GAP,
      maxHeight: PICKER_DROPDOWN_MAX_HEIGHT,
    });
  });

  test('flips above the field when there is more room there', () => {
    const style = placeWebDropdown({ x: 0, y: 700, width: 200, height: 46 }, 800, 1024);
    expect(style.top).toBeUndefined();
    expect(style.bottom).toBe(800 - 700 + PICKER_DROPDOWN_GAP);
  });

  test('shrinks the list to the room left in the viewport', () => {
    const style = placeWebDropdown({ x: 0, y: 150, width: 200, height: 46 }, 400, 1024);
    expect(style.top).toBe(150 + 46 + PICKER_DROPDOWN_GAP);
    expect(style.maxHeight).toBeLessThan(PICKER_DROPDOWN_MAX_HEIGHT);
  });

  test('widens a narrow trigger to the minimum width and clamps left inside the viewport', () => {
    const style = placeWebDropdown({ x: 300, y: 100, width: 80, height: 32 }, 800, 390);
    expect(style.width).toBe(PICKER_DROPDOWN_MIN_WIDTH);
    expect(style.left).toBe(182);
  });

  test('keeps full-width triggers at their own width and x position', () => {
    const style = placeWebDropdown({ x: 0, y: 100, width: 390, height: 46 }, 800, 390);
    expect(style.width).toBe(390);
    expect(style.left).toBe(0);
  });
});

describe('revealDelta', () => {
  const box = { top: 100, bottom: 380 };

  test('returns 0 when the item is fully visible, negative when above, positive when below', () => {
    expect(revealDelta({ top: 120, bottom: 160 }, box)).toBe(0);
    expect(revealDelta({ top: 80, bottom: 120 }, box)).toBe(-20);
    expect(revealDelta({ top: 360, bottom: 410 }, box)).toBe(30);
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
