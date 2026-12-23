import { act, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Dimensions, Platform } from 'react-native';

import { useBreakpoint } from '../../../hooks/useBreakpoint';
import { useViewportBreakpoint } from '../internal/breakpoints';

const { renderToString } = jest.requireActual<{
  renderToString: (element: ReactNode) => string;
}>('react-dom/server');

function Probe({ onRender }: { onRender?: (width: number, current: string) => void }) {
  const bp = useViewportBreakpoint();
  onRender?.(bp.width, bp.current);
  return null;
}

async function setWindowWidth(width: number): Promise<void> {
  const metrics = { width, height: 800, scale: 1, fontScale: 1 };
  await act(async () => {
    Dimensions.set({ window: metrics, screen: metrics });
  });
}

describe('useViewportBreakpoint on web SSR', () => {
  const originalOS = Platform.OS;

  afterEach(async () => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    await setWindowWidth(390);
  });

  test('renderToString returns width 0 and xs even when window width is 1024; client render starts at 1024', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    await setWindowWidth(1024);

    const ssrRenders: [number, string][] = [];
    renderToString(<Probe onRender={(w, c) => ssrRenders.push([w, c])} />);
    expect(ssrRenders).toEqual([[0, 'xs']]);

    const renders: [number, string][] = [];
    await render(<Probe onRender={(w, c) => renders.push([w, c])} />);
    expect(renders[0]).toEqual([1024, 'lg']);
  });

  test('the public useBreakpoint is the same implementation, SSR-safe too', async () => {
    expect(useViewportBreakpoint).toBe(useBreakpoint);
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    await setWindowWidth(1024);

    const ssr: string[] = [];
    function PublicProbe() {
      ssr.push(useBreakpoint().current);
      return null;
    }
    renderToString(<PublicProbe />);
    expect(ssr).toEqual(['xs']);
  });
});
