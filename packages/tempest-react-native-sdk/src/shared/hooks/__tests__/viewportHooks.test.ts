import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo, Dimensions } from 'react-native';

import { BREAKPOINTS, useBreakpoint } from '../useBreakpoint';
import { useMediaQuery } from '../useMediaQuery';
import { useWindowSize } from '../useWindowSize';
import { matchNativeMediaQuery } from '../mediaQuery';

async function resize(width: number, height = 800): Promise<void> {
  await act(() => {
    Dimensions.set({
      window: { width, height, scale: 2, fontScale: 1 },
      screen: { width, height, scale: 2, fontScale: 1 },
    });
  });
}

const env = { width: 400, height: 800, colorScheme: 'light' as const, reducedMotion: false };

afterEach(async () => {
  await resize(750, 1334);
});

describe('useWindowSize', () => {
  it('returns the window dimensions and follows changes', async () => {
    await resize(1024, 768);
    const { result } = await renderHook(() => useWindowSize());
    expect(result.current).toEqual({ width: 1024, height: 768 });
    await resize(400, 900);
    expect(result.current).toEqual({ width: 400, height: 900 });
  });
});

describe('useBreakpoint', () => {
  it('exposes the BREAKPOINTS map of the web SDK', () => {
    expect(BREAKPOINTS).toEqual({ xs: 480, sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 });
  });

  it('returns the largest matching breakpoint and updates on resize', async () => {
    await resize(900);
    const { result } = await renderHook(() => useBreakpoint());
    expect(result.current.current).toBe('md');
    expect(result.current.width).toBe(900);
    await resize(1300);
    expect(result.current.current).toBe('xl');
    await resize(300);
    expect(result.current.current).toBe('xs');
  });

  it('derives isMobile / isTablet / isDesktop and the helpers', async () => {
    await resize(500);
    const { result } = await renderHook(() => useBreakpoint());
    expect(result.current.isMobile).toBe(true);
    await resize(800);
    expect(result.current.isTablet).toBe(true);
    await resize(1200);
    expect(result.current.isDesktop).toBe(true);
    expect(result.current.above('lg')).toBe(true);
    expect(result.current.below('xl')).toBe(true);
    expect(result.current.below('lg')).toBe(false);
  });
});

describe('matchNativeMediaQuery', () => {
  it('evaluates width, height and orientation features', () => {
    expect(matchNativeMediaQuery('(max-width: 768px)', env)).toBe(true);
    expect(matchNativeMediaQuery('(min-width: 768px)', env)).toBe(false);
    expect(matchNativeMediaQuery('(min-height: 700px) and (orientation: portrait)', env)).toBe(true);
    expect(matchNativeMediaQuery('screen and (orientation: landscape)', env)).toBe(false);
  });

  it('supports alternatives, not, and the preference features', () => {
    expect(matchNativeMediaQuery('(min-width: 1000px), (max-height: 900px)', env)).toBe(true);
    expect(matchNativeMediaQuery('not (min-width: 1000px)', env)).toBe(true);
    expect(matchNativeMediaQuery('(prefers-color-scheme: dark)', env)).toBe(false);
    expect(matchNativeMediaQuery('(prefers-color-scheme: dark)', { ...env, colorScheme: 'dark' })).toBe(
      true
    );
    expect(
      matchNativeMediaQuery('(prefers-reduced-motion: reduce)', { ...env, reducedMotion: true })
    ).toBe(true);
    expect(matchNativeMediaQuery('(prefers-reduced-motion: no-preference)', env)).toBe(true);
  });

  it('reports unknown features as not matching', () => {
    expect(matchNativeMediaQuery('(hover: hover)', env)).toBe(false);
    expect(matchNativeMediaQuery('garbage', env)).toBe(false);
  });
});

describe('useMediaQuery', () => {
  it('re-renders when the query starts matching', async () => {
    await resize(1200);
    const { result } = await renderHook(() => useMediaQuery('(max-width: 768px)'));
    expect(result.current).toBe(false);
    await resize(600);
    expect(result.current).toBe(true);
  });

  it('follows the reduced-motion setting', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const motion = await renderHook(() => useMediaQuery('(prefers-reduced-motion: reduce)'));
    expect(motion.result.current).toBe(true);
    jest.restoreAllMocks();
  });
});
