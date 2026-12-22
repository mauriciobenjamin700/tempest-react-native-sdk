import 'react-native-gesture-handler/jestSetup';
import { act, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { renderWithTempestProviders } from '../../../testing';
import { LiveRouteMap } from '../index';

const ROUTE = [
  { latitude: -23.5505, longitude: -46.6333 },
  { latitude: -23.552, longitude: -46.636 },
  { latitude: -23.5535, longitude: -46.638 },
  { latitude: -23.555, longitude: -46.64 },
];

type FrameCallback = (now: number) => void;

let pending: FrameCallback[] = [];
const originalRaf = global.requestAnimationFrame;
const originalCaf = global.cancelAnimationFrame;

function stubFrames(): void {
  pending = [];
  global.requestAnimationFrame = ((callback: FrameCallback): number => {
    pending.push(callback);
    return pending.length;
  }) as typeof requestAnimationFrame;
  global.cancelAnimationFrame = ((handle: number): void => {
    pending[handle - 1] = () => undefined;
  }) as typeof cancelAnimationFrame;
}

async function frame(now: number): Promise<void> {
  const queued = pending;
  pending = [];
  await act(async () => {
    queued.forEach((callback) => callback(now));
  });
}

function vehicleX(): number {
  const { matrix } = screen.getByTestId('live-route-vehicle').props as { matrix: number[] };
  return matrix[4];
}

describe('LiveRouteMap — animationMs vehicle glide (#95)', () => {
  beforeEach(() => {
    stubFrames();
  });

  afterEach(() => {
    global.requestAnimationFrame = originalRaf;
    global.cancelAnimationFrame = originalCaf;
    jest.restoreAllMocks();
  });

  it('glides between two positions instead of jumping', async () => {
    const view = await renderWithTempestProviders(
      <LiveRouteMap route={ROUTE} vehicle={{ position: ROUTE[1] }} animationMs={600} />,
    );
    const start = vehicleX();
    await view.rerender(<LiveRouteMap route={ROUTE} vehicle={{ position: ROUTE[3] }} animationMs={600} />);
    expect(vehicleX()).toBe(start);

    await frame(1000);
    await frame(1300);
    const middle = vehicleX();
    await frame(1600);
    const end = vehicleX();
    expect(middle).not.toBe(start);
    expect(middle).not.toBe(end);
    expect(Math.abs(middle - start)).toBeLessThan(Math.abs(end - start));
  });

  it('jumps straight to the new position with animationMs={0}', async () => {
    const view = await renderWithTempestProviders(
      <LiveRouteMap route={ROUTE} vehicle={{ position: ROUTE[1] }} animationMs={0} />,
    );
    const start = vehicleX();
    await view.rerender(<LiveRouteMap route={ROUTE} vehicle={{ position: ROUTE[3] }} animationMs={0} />);
    const settled = vehicleX();
    expect(settled).not.toBe(start);
    await frame(5000);
    expect(vehicleX()).toBe(settled);
  });

  it('does not forward animationMs to the root View', async () => {
    await renderWithTempestProviders(
      <LiveRouteMap route={ROUTE} vehicle={{ position: ROUTE[1] }} animationMs={300} testID="map-root" />,
    );
    expect(screen.getByTestId('map-root').props.animationMs).toBeUndefined();
  });

  it('jumps when the system asks for reduced motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const view = await renderWithTempestProviders(
      <LiveRouteMap route={ROUTE} vehicle={{ position: ROUTE[1] }} animationMs={600} />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const start = vehicleX();
    await view.rerender(<LiveRouteMap route={ROUTE} vehicle={{ position: ROUTE[3] }} animationMs={600} />);
    const settled = vehicleX();
    expect(settled).not.toBe(start);
    await frame(5000);
    expect(vehicleX()).toBe(settled);
  });
});
