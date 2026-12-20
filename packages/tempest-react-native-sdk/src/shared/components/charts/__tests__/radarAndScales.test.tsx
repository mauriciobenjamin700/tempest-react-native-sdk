import { render, screen } from '@testing-library/react-native';

import { renderWithTempestProviders } from '../../../../services/testing';
import { darkTheme, lightTheme } from '../../../../styles/theme';
import { RadarChart } from '../RadarChart';
import {
  polarPoint,
  radarAxisAngle,
  radarGridRings,
  radarMaxValue,
  radarPolygonPoints,
} from '../radarGeometry';
import {
  DIVERGING_SCALE_PALETTES,
  DIVERGING_STEP_COUNT,
  ORDINAL_START_STEP,
  SEQUENTIAL_SCALE_PALETTES,
  SEQUENTIAL_STEP_COUNT,
  divergingScale,
  scaleSteps,
  sequentialScale,
} from '../scales';

const SAMPLE_DATA = [
  { metric: 'Speed', a: 80, b: 60 },
  { metric: 'Power', a: 65, b: 90 },
  { metric: 'Defense', a: 90, b: 50 },
  { metric: 'Range', a: 70, b: 75 },
];

describe('radarGeometry', () => {
  it('places axis 0 at 12 o clock and advances clockwise', () => {
    const angle0 = radarAxisAngle(0, 4);
    const angle1 = radarAxisAngle(1, 4);
    expect(angle0).toBeCloseTo(-Math.PI / 2);
    expect(angle1).toBeCloseTo(0);

    const top = polarPoint(100, 100, 50, angle0);
    expect(top.x).toBeCloseTo(100);
    expect(top.y).toBeCloseTo(50);
  });

  it('clamps invalid values to zero and computes polygon vertices', () => {
    const pts = radarPolygonPoints([100, 50, null, -10], 100, 100, 100, 50);
    expect(pts[0].x).toBeCloseTo(100);
    expect(pts[0].y).toBeCloseTo(50);
    expect(pts[1].x).toBeCloseTo(125);
    expect(pts[1].y).toBeCloseTo(100);
    expect(pts[2].x).toBeCloseTo(100);
    expect(pts[2].y).toBeCloseTo(100);
    expect(pts[3].x).toBeCloseTo(100);
    expect(pts[3].y).toBeCloseTo(100);
  });

  it('builds concentric grid rings and ignores fewer than 3 axes', () => {
    expect(radarGridRings(2, 4, 50, 50, 40)).toEqual([]);
    const rings = radarGridRings(4, 3, 50, 50, 30);
    expect(rings).toHaveLength(3);
    expect(rings[0]).toHaveLength(4);
    expect(radarMaxValue([0, null, -5])).toBe(1);
    expect(radarMaxValue([10, 42, 7])).toBe(42);
  });
});

describe('chart scales', () => {
  it('maps sequentialScale extremes and midpoint in light and dark themes', () => {
    const light = sequentialScale({ min: 0, max: 100, theme: lightTheme });
    expect(light(0)).toBe(SEQUENTIAL_SCALE_PALETTES.light[0]);
    expect(light(50)).toBe(SEQUENTIAL_SCALE_PALETTES.light[3]);
    expect(light(100)).toBe(SEQUENTIAL_SCALE_PALETTES.light[SEQUENTIAL_STEP_COUNT - 1]);

    const dark = sequentialScale({ min: 0, max: 100, theme: darkTheme });
    expect(dark(0)).toBe(SEQUENTIAL_SCALE_PALETTES.dark[0]);
    expect(dark(100)).toBe(SEQUENTIAL_SCALE_PALETTES.dark[SEQUENTIAL_STEP_COUNT - 1]);

    const ordinal = sequentialScale({ min: 0, max: 100, ordinal: true });
    expect(ordinal(0)).toBe(SEQUENTIAL_SCALE_PALETTES.light[ORDINAL_START_STEP - 1]);
  });

  it('handles degenerate sequential domains without NaN', () => {
    const flat = sequentialScale({ min: 5, max: 5 });
    expect(flat(5)).toBe(SEQUENTIAL_SCALE_PALETTES.light[3]);
  });

  it('maps divergingScale cool, neutral and warm arms independently', () => {
    const light = divergingScale({ min: -5, max: 80, center: 0, theme: 'light' });
    expect(light(0)).toBe(DIVERGING_SCALE_PALETTES.light[4]);
    expect(light(-5)).toBe(DIVERGING_SCALE_PALETTES.light[0]);
    expect(light(80)).toBe(DIVERGING_SCALE_PALETTES.light[DIVERGING_STEP_COUNT - 1]);

    const dark = divergingScale({ min: -10, max: 10, theme: 'dark' });
    expect(dark(0)).toBe(DIVERGING_SCALE_PALETTES.dark[4]);
    expect(dark(-10)).toBe(DIVERGING_SCALE_PALETTES.dark[0]);
    expect(dark(10)).toBe(DIVERGING_SCALE_PALETTES.dark[8]);
  });

  it('returns full ramps from scaleSteps', () => {
    expect(scaleSteps('sequential', 'light')).toHaveLength(SEQUENTIAL_STEP_COUNT);
    expect(scaleSteps('diverging', 'dark')).toEqual(DIVERGING_SCALE_PALETTES.dark);
  });
});

describe('RadarChart', () => {
  it('renders grid rings, series polygons and legend labels', async () => {
    await renderWithTempestProviders(
      <RadarChart
        width={320}
        height={260}
        data={SAMPLE_DATA}
        index="metric"
        categories={['a', 'b']}
        labels={{ a: 'Alpha', b: 'Beta' }}
      />,
    );

    expect(screen.getByTestId('radar-grid-0')).toBeOnTheScreen();
    expect(screen.getByTestId('radar-series-a')).toBeOnTheScreen();
    expect(screen.getByTestId('radar-series-b')).toBeOnTheScreen();
    expect(screen.getByText('Alpha')).toBeOnTheScreen();
    expect(screen.getByText('Beta')).toBeOnTheScreen();
  });

  it('hides grid and legend when disabled', async () => {
    await renderWithTempestProviders(
      <RadarChart
        width={320}
        height={260}
        data={SAMPLE_DATA}
        index="metric"
        categories={['a']}
        showGrid={false}
        showLegend={false}
      />,
    );

    expect(screen.queryByTestId('radar-grid-0')).toBeNull();
    expect(screen.queryByText('a')).toBeNull();
    expect(render(<RadarChart width={100} height={100} data={[]} index="metric" categories={[]} />)).toBeTruthy();
  });
});
