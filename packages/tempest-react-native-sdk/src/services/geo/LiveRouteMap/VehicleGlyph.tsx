import { G } from 'react-native-svg';

import { type LiveMapView, type LiveMapViewport, projectLive } from '../live-route-view';
import { type LiveRouteColors, VehicleShape } from './glyphs';
import type { LiveVehicle } from './types';
import { useVehicleGlide } from './useVehicleGlide';

/** Props for {@link VehicleGlyph}. */
export type VehicleGlyphProps = {
  vehicle: LiveVehicle;
  view: LiveMapView;
  viewport: LiveMapViewport;
  colors: LiveRouteColors;
  animationMs: number;
  roadMatch?: 'snapped' | 'raw';
  /** Fallback names when the vehicle has no `label` / `staleLabel`. */
  names: { vehicle: string; stale: string };
};

/**
 * The live vehicle placed on the map, gliding between fixes for `animationMs`.
 *
 * A stale vehicle reads its `staleLabel` (default `names.stale`) after
 * the label, so an old position is not announced as live.
 */
export function VehicleGlyph({ vehicle, view, viewport, colors, animationMs, roadMatch, names }: VehicleGlyphProps) {
  const shown = useVehicleGlide({ position: vehicle.position, heading: vehicle.heading ?? null }, animationMs);
  const point = projectLive(view, viewport, shown.position);
  const base = vehicle.label ?? names.vehicle;
  const name = vehicle.stale ? `${base}, ${vehicle.staleLabel ?? names.stale}` : base;
  return (
    <G testID="live-route-vehicle" accessibilityLabel={name} transform={`translate(${point.x}, ${point.y})`}>
      <VehicleShape
        heading={shown.heading}
        color={vehicle.stale ? colors.stale : colors.vehicle}
        surface={colors.surface}
        stale={vehicle.stale}
        unmatched={roadMatch === 'raw'}
      />
    </G>
  );
}
