import 'react-native-gesture-handler/jestSetup';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Path } from 'react-native-svg';

import { renderWithTempestProviders } from '../../../testing';
import { LiveRouteMap, LiveRouteMapLegend, type LiveRouteMarker } from '../index';
import {
  badgeHalfWidth,
  EMPHASIS_FACTOR,
  formatBadge,
  hasInnerMark,
  MARKER_HIT_RADIUS,
  markerGeometry,
  resolveMarkerScale,
} from '../symbols';

const STOP: LiveRouteMarker = {
  id: 's',
  label: 'Praça',
  kind: 'stop',
  latitude: -23.56,
  longitude: -46.63,
};

describe('LiveRouteMap — symbols and geometry', () => {
  it('grows emphasized markers by EMPHASIS_FACTOR and adds a halo radius', () => {
    const plain = markerGeometry('stop', false, false);
    const emphasized = markerGeometry('stop', true, false);
    expect(emphasized.half).toBeCloseTo(plain.half * EMPHASIS_FACTOR);
    expect(emphasized.outer).toBeGreaterThan(emphasized.half);
    expect(emphasized.focus).toBeGreaterThan(emphasized.outer);
  });

  it('grows a stop with glyphText or icon to fit inner content', () => {
    expect(hasInnerMark('1', undefined)).toBe(true);
    expect(hasInnerMark('', undefined)).toBe(false);
    expect(markerGeometry('stop', false, true).half).toBe(10);
  });

  it('keeps badge text capped at 99+ and widens the pill accordingly', () => {
    expect(formatBadge(3)).toBe('3');
    expect(formatBadge(99)).toBe('99');
    expect(formatBadge(100)).toBe('99+');
    expect(badgeHalfWidth(3)).toBe(9);
    expect(badgeHalfWidth(100)).toBeGreaterThan(badgeHalfWidth(3));
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, undefined])(
    'falls back to scale 1 for markerScale %s',
    (value) => {
      expect(resolveMarkerScale(value)).toBe(1);
    },
  );
});

describe('LiveRouteMap — touch target and inner marks', () => {
  it('keeps the marker touch target at 44 px across scales', async () => {
    await renderWithTempestProviders(<LiveRouteMap markers={[STOP]} markerScale={0.5} />);
    const hit = screen.getByTestId('live-route-marker-s');
    expect(MARKER_HIT_RADIUS * 2).toBe(44);
    expect(JSON.stringify(hit.props.style)).toContain('"width":44');
    expect(JSON.stringify(hit.props.style)).toContain('"height":44');
  });

  it('renders custom icon and opens detail panel on press', async () => {
    const icon = <Path d="M4 22V4" />;
    await renderWithTempestProviders(
      <LiveRouteMap
        markers={[{ ...STOP, kind: 'destination', icon, content: <Text>Detalhes</Text> }]}
      />,
    );

    await fireEvent.press(screen.getByTestId('live-route-marker-s'));
    expect(screen.getByText('Detalhes')).toBeOnTheScreen();
  });
});

describe('LiveRouteMapLegend — default items', () => {
  it('lists all six default symbols in PT-BR', async () => {
    await renderWithTempestProviders(<LiveRouteMapLegend />);
    expect(screen.getByLabelText('Legenda do mapa')).toBeOnTheScreen();
    for (const text of [
      'Origem',
      'Parada',
      'Destino',
      'Veículo',
      'Rota planejada',
      'Trajeto percorrido',
    ]) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
  });
});
