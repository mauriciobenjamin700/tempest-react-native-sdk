import 'react-native-gesture-handler/jestSetup';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { renderWithTempestProviders } from '../../../testing';
import { createRoadGraph } from '../../road-graph';
import { LiveRouteMap, LiveRouteMapLegend } from '../index';
import { badgeHalfWidth, formatBadge, markerGeometry, resolveMarkerScale } from '../symbols';

const ROUTE = [
  { latitude: -23.5505, longitude: -46.6333 },
  { latitude: -23.555, longitude: -46.64 },
];

const MARKERS = [
  {
    id: 'origin',
    latitude: -23.5505,
    longitude: -46.6333,
    label: 'Praça da Sé',
    kind: 'origin' as const,
    badge: 3,
    content: <Text>3 embarcam</Text>,
  },
  {
    id: 'dest',
    latitude: -23.555,
    longitude: -46.64,
    label: 'Estação Luz',
    kind: 'destination' as const,
    visited: true,
    glyphText: '2',
  },
];

describe('LiveRouteMap (#77)', () => {
  it('renders empty state when there is no route, marker, trail or vehicle', async () => {
    await renderWithTempestProviders(<LiveRouteMap />);
    expect(screen.getByText('Sem rota para mostrar ainda.')).toBeOnTheScreen();
  });

  it('renders planned route, trail, markers, vehicle and ETA announcement', async () => {
    const onMarkerOpenChange = jest.fn();
    await renderWithTempestProviders(
      <LiveRouteMap
        route={ROUTE}
        trail={ROUTE}
        markers={MARKERS}
        vehicle={{ position: ROUTE[0], heading: 90, stale: true }}
        etaLabel="Chegada em 6 min"
        onMarkerOpenChange={onMarkerOpenChange}
      />,
    );

    expect(screen.getByText('Chegada em 6 min')).toBeOnTheScreen();
    expect(screen.getByTestId('live-route-marker-origin').props.accessibilityLabel).toBe(
      'Praça da Sé, origem, 3',
    );
    expect(screen.getByTestId('live-route-marker-dest').props.accessibilityLabel).toBe(
      'Estação Luz, destino, visita concluída',
    );

    await fireEvent.press(screen.getByTestId('live-route-marker-origin'));
    expect(onMarkerOpenChange).toHaveBeenCalledWith('origin');
    expect(screen.getByText('3 embarcam')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('live-route-panel-close'));
    expect(onMarkerOpenChange).toHaveBeenCalledWith(null);
    expect(screen.queryByTestId('live-route-marker-panel')).toBeNull();
  });

  it('draws roads and triggers onMatch when roads graph is passed', async () => {
    const roads = createRoadGraph({
      nodes: [
        { latitude: -23.5505, longitude: -46.6333 },
        { latitude: -23.555, longitude: -46.64 },
      ],
      edges: [{ from: 0, to: 1, name: 'Av. Principal' }],
    });
    const onMatch = jest.fn();
    await renderWithTempestProviders(
      <LiveRouteMap
        route={ROUTE}
        trail={ROUTE}
        vehicle={{ position: ROUTE[0] }}
        roads={roads}
        onMatch={onMatch}
      />,
    );

    expect(onMatch).toHaveBeenCalled();
  });

  it('computes marker symbol geometry and badge text consistently with the web SDK', () => {
    expect(resolveMarkerScale(undefined)).toBe(1);
    expect(resolveMarkerScale(-2)).toBe(1);
    expect(resolveMarkerScale(1.5)).toBe(1.5);
    expect(formatBadge(5)).toBe('5');
    expect(formatBadge(120)).toBe('99+');
    expect(badgeHalfWidth(5)).toBe(9);
    expect(badgeHalfWidth(120)).toBeGreaterThan(9);
    expect(markerGeometry('stop', true, false).half).toBeCloseTo(11.2);
    expect(markerGeometry('stop', false, true).half).toBe(10);
  });

  it('renders LiveRouteMapLegend with default and custom items', async () => {
    await renderWithTempestProviders(<LiveRouteMapLegend />);
    expect(screen.getByText('Origem')).toBeOnTheScreen();
    expect(screen.getByText('Rota planejada')).toBeOnTheScreen();
    expect(screen.getByText('Trajeto percorrido')).toBeOnTheScreen();

    await renderWithTempestProviders(
      <LiveRouteMapLegend
        items={[
          { symbol: 'stop', label: 'Parada atendida', visited: true },
          { symbol: 'vehicle', label: 'Ônibus parado', stale: true },
          { symbol: 'badge', label: 'Embarques', badge: 3 },
        ]}
      />,
    );
    expect(screen.getByText('Parada atendida')).toBeOnTheScreen();
    expect(screen.getByText('Ônibus parado')).toBeOnTheScreen();
    expect(screen.getByText('Embarques')).toBeOnTheScreen();
  });
});
