import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { usePrefersReducedMotion } from '../usePrefersReducedMotion';

describe('usePrefersReducedMotion', () => {
  test('shares one OS listener, so unmounting one consumer keeps the others updated', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    // react-native-web returns no subscription when `matchMedia` is missing.
    const addListener = jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockReturnValue(undefined as never);

    const first = await renderHook(() => usePrefersReducedMotion());
    const second = await renderHook(() => usePrefersReducedMotion());
    expect(addListener).toHaveBeenCalledTimes(1);

    await first.unmount();
    const notify = addListener.mock.calls[0][1] as unknown as (value: boolean) => void;
    await act(async () => notify(true));

    expect(second.result.current).toBe(true);
  });
});
