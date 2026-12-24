import 'react-native-gesture-handler/jestSetup';
import { screen } from '@testing-library/react-native';

import { renderWithTempestProviders } from '../../../testing';
import { LiveRouteMap, LiveRouteMapLegend, type LiveRouteMarker } from '../index';

const STOP: LiveRouteMarker = {
  id: 's',
  label: 'Parada 1, Praça',
  kind: 'stop',
  glyphText: '1',
  latitude: -23.56,
  longitude: -46.63,
};

const NEXT: LiveRouteMarker = {
  id: 'n',
  label: 'Parada 2, Terminal',
  kind: 'stop',
  glyphText: '2',
  latitude: -23.55,
  longitude: -46.64,
};

const POSITION = { latitude: -23.555, longitude: -46.635 };

describe('LiveRouteMap — visited markers', () => {
  it('announces a visited marker with visitedLabel and badge', async () => {
    await renderWithTempestProviders(
      <LiveRouteMap markers={[{ ...STOP, visited: true, badge: 2 }, NEXT]} />,
    );

    expect(screen.getByTestId('live-route-marker-s').props.accessibilityLabel).toBe(
      'Parada 1, Praça, parada, visita concluída, 2',
    );
    expect(screen.getByTestId('live-route-marker-n').props.accessibilityLabel).toBe(
      'Parada 2, Terminal, parada',
    );
  });

  it('speaks visitedLabel in the app language', async () => {
    await renderWithTempestProviders(
      <LiveRouteMap
        markers={[{ ...STOP, visited: true }]}
        kindLabels={{ stop: 'stop' }}
        visitedLabel="served"
      />,
    );

    expect(screen.getByTestId('live-route-marker-s').props.accessibilityLabel).toBe(
      'Parada 1, Praça, stop, served',
    );
  });
});

describe('LiveRouteMap — stale vehicle', () => {
  it('marks a stale vehicle in its accessible label', async () => {
    await renderWithTempestProviders(
      <LiveRouteMap
        markers={[STOP]}
        vehicle={{ position: POSITION, heading: 90, label: 'Van 12', stale: true }}
      />,
    );

    expect(screen.getByTestId('live-route-vehicle').props.accessibilityLabel).toBe(
      'Van 12, posição desatualizada',
    );
  });

  it('keeps a fresh vehicle label untouched', async () => {
    await renderWithTempestProviders(
      <LiveRouteMap markers={[STOP]} vehicle={{ position: POSITION, label: 'Van 12' }} />,
    );

    expect(screen.getByTestId('live-route-vehicle').props.accessibilityLabel).toBe('Van 12');
  });

  it('uses custom staleLabel when provided', async () => {
    await renderWithTempestProviders(
      <LiveRouteMap
        markers={[STOP]}
        vehicle={{ position: POSITION, stale: true, staleLabel: 'no signal for 4 min' }}
      />,
    );

    expect(screen.getByTestId('live-route-vehicle').props.accessibilityLabel).toBe(
      'Veículo, no signal for 4 min',
    );
  });
});

describe('LiveRouteMapLegend — states and badge', () => {
  it('renders badge, visited and stale legend entries', async () => {
    await renderWithTempestProviders(
      <LiveRouteMapLegend
        items={[
          { symbol: 'badge', label: 'Um' },
          { symbol: 'badge', label: 'Muitos', badge: 150 },
          { symbol: 'stop', label: 'Parada atendida', visited: true, glyphText: '1' },
          { symbol: 'vehicle', label: 'Sem sinal', stale: true },
        ]}
      />,
    );

    expect(screen.getByText('Um')).toBeOnTheScreen();
    expect(screen.getByText('Muitos')).toBeOnTheScreen();
    expect(screen.getByText('Parada atendida')).toBeOnTheScreen();
    expect(screen.getByText('Sem sinal')).toBeOnTheScreen();
  });
});
