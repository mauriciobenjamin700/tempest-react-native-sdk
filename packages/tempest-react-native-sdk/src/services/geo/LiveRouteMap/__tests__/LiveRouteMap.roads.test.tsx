import 'react-native-gesture-handler/jestSetup';
import { screen, waitFor } from '@testing-library/react-native';
import { StrictMode } from 'react';

import { renderWithTempestProviders } from '../../../testing';
import type { MatchedFix, RoadFix } from '../../map-matching';
import { createRoadGraph, type RoadEdge } from '../../road-graph';
import type { Coordinate } from '../../types';
import { LiveRouteMap } from '../index';

const LAT0 = -5.09;
const LON0 = -42.8;
const M_LAT = 1 / 111_320;
const M_LON = 1 / (111_320 * Math.cos((LAT0 * Math.PI) / 180));

function at(east: number, north: number): Coordinate {
  return { latitude: LAT0 + north * M_LAT, longitude: LON0 + east * M_LON };
}

interface Street extends RoadEdge {
  name: string;
}

const GRAPH = createRoadGraph<Street>({
  nodes: [at(0, 0), at(300, 0), at(600, 0), at(0, 15), at(300, 15), at(600, 15)],
  edges: [
    { from: 0, to: 1, name: 'Rua Sul' },
    { from: 1, to: 2, name: 'Rua Sul' },
    { from: 3, to: 4, name: 'Rua Norte' },
    { from: 4, to: 5, name: 'Rua Norte' },
    { from: 0, to: 3, name: 'Travessa Oeste' },
    { from: 2, to: 5, name: 'Travessa Leste' },
  ],
  twoWay: true,
});

const ROUTE: Coordinate[] = [at(0, 0), at(600, 0)];
const DRIVE: Coordinate[] = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180].map((east, i) =>
  at(east + 10, [3, -4, 8, -2, 10, 9, -6, 10, 4, 9][i]),
);

describe('LiveRouteMap — roads and HMM snapping', () => {
  it('renders without roads layer when roads prop is omitted', async () => {
    await renderWithTempestProviders(
      <LiveRouteMap route={ROUTE} trail={DRIVE.slice(0, 3)} vehicle={{ position: DRIVE[4] }} />,
    );

    expect(screen.queryByTestId('live-route-roads')).toBeNull();
    expect(screen.getByTestId('live-route-trail')).toBeOnTheScreen();
  });

  it('draws the roads vector layer and reports matched edge metadata via onMatch', async () => {
    const matches: (MatchedFix<Street> | null)[] = [];
    const onMatch = jest.fn((match: MatchedFix<Street> | null) => {
      matches.push(match);
    });

    await renderWithTempestProviders(
      <LiveRouteMap
        route={ROUTE}
        roads={GRAPH}
        trail={DRIVE}
        vehicle={{ position: DRIVE[1] }}
        onMatch={onMatch}
      />,
    );

    await waitFor(() => expect(onMatch).toHaveBeenCalled());
    expect(screen.getByTestId('live-route-roads')).toBeOnTheScreen();
    expect(matches[0]?.edge.name).toBe('Rua Sul');
    expect(matches[0]?.distanceM).toBeCloseTo(4, 0);
  });

  it('reports null in onMatch when vehicle is off every road', async () => {
    const onMatch = jest.fn();
    await renderWithTempestProviders(
      <LiveRouteMap route={ROUTE} roads={GRAPH} vehicle={{ position: at(300, 800) }} onMatch={onMatch} />,
    );

    await waitFor(() => expect(onMatch).toHaveBeenCalledWith(null));
    expect(screen.getByTestId('live-route-vehicle')).toBeOnTheScreen();
  });

  it('accepts timestamped fixes and survives StrictMode double render', async () => {
    const t0 = 1_700_000_000_000;
    const timed: RoadFix[] = DRIVE.map((fix, i) => ({ ...fix, timestamp: t0 + i * 5000 }));
    const onMatch = jest.fn();

    await renderWithTempestProviders(
      <StrictMode>
        <LiveRouteMap route={ROUTE} roads={GRAPH} trail={timed} vehicle={{ position: timed[0] }} onMatch={onMatch} />
      </StrictMode>,
    );

    await waitFor(() => expect(onMatch).toHaveBeenCalled());
    expect(screen.getByTestId('live-route-trail')).toBeOnTheScreen();
  });
});
