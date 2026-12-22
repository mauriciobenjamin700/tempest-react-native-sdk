import type { MessageTable } from '../tempestLocale';

/** `TrajectoryMap` defaults. */
export const TRAJECTORY_MAP_MESSAGES = {
  'pt-BR': {
    'tempest.trajectoryMap.label': 'Trajetória',
    'tempest.trajectoryMap.empty': 'Sem pontos de trajetória ainda.',
  },
  en: {
    'tempest.trajectoryMap.label': 'Trajectory',
    'tempest.trajectoryMap.empty': 'No trajectory points yet.',
  },
} as const satisfies MessageTable<string>;

/**
 * `LiveRouteMap` and `LiveRouteMapLegend` defaults. The `kind.*` names are
 * spoken after a marker's label ("Terminal Norte, origem"), so they start in
 * lower case; the `legend.*` entries are visible text.
 */
export const LIVE_ROUTE_MAP_MESSAGES = {
  'pt-BR': {
    'tempest.liveRouteMap.label': 'Mapa da viagem',
    'tempest.liveRouteMap.empty': 'Sem rota para mostrar ainda.',
    'tempest.liveRouteMap.recenter': 'Recentralizar',
    'tempest.liveRouteMap.visited': 'visita concluída',
    'tempest.liveRouteMap.kind.origin': 'origem',
    'tempest.liveRouteMap.kind.stop': 'parada',
    'tempest.liveRouteMap.kind.destination': 'destino',
    'tempest.liveRouteMap.vehicle': 'Veículo',
    'tempest.liveRouteMap.stale': 'posição desatualizada',
    'tempest.liveRouteMap.legend.label': 'Legenda do mapa',
    'tempest.liveRouteMap.legend.origin': 'Origem',
    'tempest.liveRouteMap.legend.stop': 'Parada',
    'tempest.liveRouteMap.legend.destination': 'Destino',
    'tempest.liveRouteMap.legend.vehicle': 'Veículo',
    'tempest.liveRouteMap.legend.route': 'Rota planejada',
    'tempest.liveRouteMap.legend.trail': 'Trajeto percorrido',
  },
  en: {
    'tempest.liveRouteMap.label': 'Trip map',
    'tempest.liveRouteMap.empty': 'No route to show yet.',
    'tempest.liveRouteMap.recenter': 'Recenter',
    'tempest.liveRouteMap.visited': 'visited',
    'tempest.liveRouteMap.kind.origin': 'origin',
    'tempest.liveRouteMap.kind.stop': 'stop',
    'tempest.liveRouteMap.kind.destination': 'destination',
    'tempest.liveRouteMap.vehicle': 'Vehicle',
    'tempest.liveRouteMap.stale': 'position out of date',
    'tempest.liveRouteMap.legend.label': 'Map legend',
    'tempest.liveRouteMap.legend.origin': 'Origin',
    'tempest.liveRouteMap.legend.stop': 'Stop',
    'tempest.liveRouteMap.legend.destination': 'Destination',
    'tempest.liveRouteMap.legend.vehicle': 'Vehicle',
    'tempest.liveRouteMap.legend.route': 'Planned route',
    'tempest.liveRouteMap.legend.trail': 'Route travelled',
  },
} as const satisfies MessageTable<string>;
