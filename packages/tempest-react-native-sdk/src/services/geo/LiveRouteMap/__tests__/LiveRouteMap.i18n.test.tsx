import 'react-native-gesture-handler/jestSetup';
import { screen } from '@testing-library/react-native';

import { renderWithTempestProviders as render } from '../../../testing';

import { withLocale } from '../../../../shared/components/ui/__testUtils__/i18n';
import { TrajectoryMap } from '../../TrajectoryMap';
import { LiveRouteMap, LiveRouteMapLegend, type LiveRouteMarker } from '../index';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const ORIGIN: LiveRouteMarker = { id: 'o', label: 'Terminal', kind: 'origin', latitude: -23.56, longitude: -46.63 };
const STOP: LiveRouteMarker = { id: 's', label: 'Praça', kind: 'stop', visited: true, latitude: -23.55, longitude: -46.64 };
const markerName = (id: string) => screen.getByTestId(`live-route-marker-${id}`).props.accessibilityLabel;

describe('LiveRouteMap i18n', () => {
  it('speaks pt-BR with no provider', async () => {
    await render(<LiveRouteMap />);
    expect(screen.getByText('Sem rota para mostrar ainda.')).toBeTruthy();
    expect(screen.getByLabelText('Mapa da viagem')).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', <LiveRouteMap markers={[ORIGIN, STOP]} />));
    expect(screen.getByLabelText('Trip map')).toBeTruthy();
    expect(markerName('o')).toBe('Terminal, origin');
    expect(markerName('s')).toBe('Praça, stop, visited');
  });

  it('lets the app catalog override the tempest keys', async () => {
    await render(withLocale('es', <LiveRouteMap markers={[ORIGIN]} />, { es: { 'tempest.liveRouteMap.kind.origin': 'origen' } }));
    expect(markerName('o')).toBe('Terminal, origen');
  });

  it('gives the locale prop and the label props precedence', async () => {
    await render(withLocale('pt-BR', <LiveRouteMap locale="en" />));
    expect(screen.getByText('No route to show yet.')).toBeTruthy();
    await render(withLocale('en', <LiveRouteMap markers={[ORIGIN]} kindLabels={{ origin: 'saída' }} />));
    expect(markerName('o')).toBe('Terminal, saída');
  });
});

describe('LiveRouteMapLegend i18n', () => {
  it('follows no provider, an en provider, the catalog, the locale prop and the items', async () => {
    await render(<LiveRouteMapLegend />);
    expect(screen.getByText('Rota planejada')).toBeTruthy();
    await render(withLocale('en', <LiveRouteMapLegend />));
    expect(screen.getByText('Planned route')).toBeTruthy();
    expect(screen.getByLabelText('Map legend')).toBeTruthy();
    await render(withLocale('es', <LiveRouteMapLegend />, { es: { 'tempest.liveRouteMap.legend.route': 'Ruta' } }));
    expect(screen.getByText('Ruta')).toBeTruthy();
    await render(withLocale('pt-BR', <LiveRouteMapLegend locale="en" />));
    expect(screen.getByText('Origin')).toBeTruthy();
    await render(withLocale('en', <LiveRouteMapLegend items={[{ symbol: 'stop', label: 'Ponto' }]} />));
    expect(screen.getByText('Ponto')).toBeTruthy();
  });
});

describe('TrajectoryMap i18n', () => {
  it('follows no provider, an en provider, the catalog, the locale prop and the labels', async () => {
    await render(<TrajectoryMap points={[]} />);
    expect(screen.getByText('Sem pontos de trajetória ainda.')).toBeTruthy();
    await render(withLocale('en', <TrajectoryMap points={[]} />));
    expect(screen.getByText('No trajectory points yet.')).toBeTruthy();
    expect(screen.getByLabelText('Trajectory')).toBeTruthy();
    await render(withLocale('es', <TrajectoryMap points={[]} />, { es: { 'tempest.trajectoryMap.label': 'Trayectoria' } }));
    expect(screen.getByLabelText('Trayectoria')).toBeTruthy();
    await render(withLocale('pt-BR', <TrajectoryMap points={[]} locale="en" />));
    expect(screen.getByLabelText('Trajectory')).toBeTruthy();
    await render(withLocale('en', <TrajectoryMap points={[]} label="Percurso" emptyLabel="Vazio" />));
    expect(screen.getByLabelText('Percurso')).toBeTruthy();
    expect(screen.getByText('Vazio')).toBeTruthy();
  });
});
