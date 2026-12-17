import { fireEvent, render } from '@testing-library/react-native';

import { TrajectoryMap } from '../TrajectoryMap';
import { buildTrajectoryModel } from '../TrajectoryMap/geometry';
import type { Coordinate, GeoMarker } from '../types';

const POINTS: Coordinate[] = [
  { latitude: -23.55, longitude: -46.63 },
  { latitude: -23.56, longitude: -46.64 },
  { latitude: -23.57, longitude: -46.62 },
];

const BASE = { width: 600, height: 320, padding: 24, tileMaxZoom: 19, showScale: true };

describe('buildTrajectoryModel', () => {
  it('returns null when there is nothing to plot', () => {
    expect(buildTrajectoryModel({ ...BASE, points: [] })).toBeNull();
  });

  it('keeps every projected point inside the padded viewport', () => {
    const model = buildTrajectoryModel({ ...BASE, points: POINTS });
    expect(model).not.toBeNull();
    const pairs = model!.polyline.split(' ').map((pair) => pair.split(',').map(Number));
    expect(pairs).toHaveLength(3);
    for (const [x, y] of pairs) {
      expect(x).toBeGreaterThanOrEqual(24);
      expect(x).toBeLessThanOrEqual(576);
      expect(y).toBeGreaterThanOrEqual(24);
      expect(y).toBeLessThanOrEqual(296);
    }
    expect(model!.start!.x).toBeCloseTo(pairs[0][0], 1);
    expect(model!.start!.y).toBeCloseTo(pairs[0][1], 1);
  });

  it('fits markers and the current position too', () => {
    const far: GeoMarker = { id: 'far', latitude: -22.9, longitude: -43.2 };
    const near = buildTrajectoryModel({ ...BASE, points: POINTS })!;
    const wide = buildTrajectoryModel({ ...BASE, points: POINTS, markers: [far] })!;
    expect(wide.markers[0].point.x).toBeLessThanOrEqual(576);
    expect(wide.scale!.km).toBeGreaterThan(near.scale!.km);
  });

  it('places tiles only with a tile URL and hides the scale on request', () => {
    expect(buildTrajectoryModel({ ...BASE, points: POINTS })!.tiles).toEqual([]);
    const tiled = buildTrajectoryModel({
      ...BASE,
      points: POINTS,
      tileUrl: 'https://tiles.local/{z}/{x}/{y}.png',
      showScale: false,
    })!;
    expect(tiled.tiles.length).toBeGreaterThan(0);
    expect(tiled.tiles[0].url).toMatch(/^https:\/\/tiles\.local\/\d+\/\d+\/\d+\.png$/);
    expect(tiled.scale).toBeNull();
  });
});

describe('TrajectoryMap', () => {
  it('shows the empty state without points', async () => {
    const { getByText } = await render(<TrajectoryMap points={[]} />);
    expect(getByText('Sem pontos de trajetória ainda.')).toBeTruthy();
  });

  it('is an image named by label with the path, current dot and scale', async () => {
    const { getByRole, getByTestId } = await render(
      <TrajectoryMap points={POINTS} current={POINTS[2]} label="Rota do dia" />
    );
    expect(getByRole('image').props.accessibilityLabel).toBe('Rota do dia');
    expect(getByTestId('trajectory-path')).toBeTruthy();
    expect(getByTestId('trajectory-current')).toBeTruthy();
    expect(getByTestId('trajectory-scale')).toBeTruthy();
  });

  it('turns markers into buttons when onMarkerClick is set', async () => {
    const onMarkerClick = jest.fn();
    const marker: GeoMarker = { id: 'stop', label: 'Parada', latitude: -23.56, longitude: -46.63 };
    const { getByRole } = await render(
      <TrajectoryMap points={POINTS} markers={[marker]} onMarkerClick={onMarkerClick} />
    );
    fireEvent.press(getByRole('button', { name: 'Parada' }));
    expect(onMarkerClick).toHaveBeenCalledWith(marker, 0);
  });

  it('shows the tile attribution only with tiles', async () => {
    const { queryByText, rerender } = await render(
      <TrajectoryMap points={POINTS} tileAttribution="© OSM" />
    );
    expect(queryByText('© OSM')).toBeNull();
    await rerender(
      <TrajectoryMap points={POINTS} tileUrl="https://t/{z}/{x}/{y}.png" tileAttribution="© OSM" />
    );
    expect(queryByText('© OSM')).toBeTruthy();
  });
});
