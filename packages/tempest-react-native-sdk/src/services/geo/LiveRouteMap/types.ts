import type { ReactNode } from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../i18n/tempestLocale';
import type { MatchedFix, RoadFix } from '../map-matching';
import type { RoadEdge, RoadGraph } from '../road-graph';
import type { Coordinate } from '../types';

/** Role of a point on the trip, which decides its glyph and color. */
export type LiveRouteMarkerKind = 'origin' | 'stop' | 'destination';

/** A point on the trip (pickup, stop, destination) that can open content. */
export interface LiveRouteMarker extends Coordinate {
  /** Stable identity used for open state and `onMarkerOpenChange`. */
  id: string;
  /** Accessible name, read before the kind ("Terminal Norte, origem"). */
  label: string;
  /** Glyph and color. Defaults to `"stop"`. */
  kind?: LiveRouteMarkerKind;
  /** Small count drawn on the marker, e.g. passengers boarding there. */
  badge?: number;
  /** Enlarges the shape 1.4x and adds a halo to set this marker apart. */
  emphasis?: boolean;
  /** Short text drawn inside the glyph (wins over `icon`). */
  glyphText?: string;
  /** SVG content drawn inside the glyph in a 24x24 box. */
  icon?: ReactNode;
  /** Content opened in a floating panel when the marker is tapped. */
  content?: ReactNode;
  /** Marks a stop already passed in muted color and appends `visitedLabel`. */
  visited?: boolean;
}

/** The live vehicle position. */
export interface LiveVehicle {
  /** Last known position (with optional `timestamp` for road snapping). */
  position: RoadFix;
  /** Compass heading in degrees (0 = north, clockwise). */
  heading?: number | null;
  /** Accessible name of the vehicle glyph. Default: `tempest.liveRouteMap.vehicle` ("Veículo"). */
  label?: string;
  /** Draws the vehicle muted with no halo when the position is outdated. */
  stale?: boolean;
  /** Appended to `label` while `stale`. Default: `tempest.liveRouteMap.stale` ("posição desatualizada"). */
  staleLabel?: string;
}

/** Props of {@link LiveRouteMap}. */
export interface LiveRouteMapProps<E extends RoadEdge = RoadEdge>
  extends Omit<ViewProps, 'style' | 'children'> {
  /** Planned route drawn dashed; defines the initial framing. */
  route?: readonly Coordinate[];
  /** Path already traveled, drawn solid on top of the route. */
  trail?: readonly RoadFix[];
  /** Live vehicle. `null`/absent hides it. */
  vehicle?: LiveVehicle | null;
  /** Pickup points, stops, origin and destination included in the framing. */
  markers?: readonly LiveRouteMarker[];
  /** Keep the vehicle in sight by panning only when it nears an edge. Default `false`. */
  follow?: boolean;
  /** Enable drag-to-pan on the map. Set `false` inside a vertical `ScrollView` when dragging conflicts with scrolling. Default `true`. */
  panEnabled?: boolean;
  /** Polite screen-reader announcement text (e.g. ETA). */
  etaLabel?: string;
  /** Viewport height in pixels. Default `360`. */
  height?: number;
  /** Margin in pixels around the initial framing. Default `32`. */
  padding?: number;
  /** Accessible name of the map region. Default: `tempest.liveRouteMap.label` ("Mapa da viagem"). */
  label?: string;
  /** Label of the button that resumes following after a drag. Default: `tempest.liveRouteMap.recenter` ("Recentralizar"). */
  recenterLabel?: string;
  /** Label of the close button in a marker panel. Default: `tempest.common.close` ("Fechar"). On Android, hardware/gesture back also closes the panel. */
  closeLabel?: string;
  /** Spoken name per marker kind. Default: `tempest.liveRouteMap.kind.*` (`origem`, `parada`, `destino`). */
  kindLabels?: Partial<Record<LiveRouteMarkerKind, string>>;
  /** Appended to the accessible name of a `visited` marker. Default: `tempest.liveRouteMap.visited` ("visita concluída"). */
  visitedLabel?: string;
  /** Text shown while there is nothing to frame. Default: `tempest.liveRouteMap.empty`. Native addition. */
  emptyLabel?: string;
  /** Language of the built-in texts (vehicle and stale names included). Native addition. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Size multiplier for marker glyphs (hit target stays at least 44 px). Default `1`. */
  markerScale?: number;
  /** Duration of the vehicle glide between positions in ms. `0` jumps, and so does the OS reduce-motion setting. Default `600`. */
  animationMs?: number;
  /** Draw a distance scale bar. Default `true`. */
  showScale?: boolean;
  /** Tile URL template (`{z}/{x}/{y}`) of a self-hosted map server. */
  tileUrl?: string;
  /** Attribution text shown over tiles. */
  tileAttribution?: string;
  /** Highest zoom served by the tile server. Default `19`. */
  tileMaxZoom?: number;
  /** Fired when a marker panel opens (`id`) or closes (`null`, including via Android back). */
  onMarkerOpenChange?: (id: string | null) => void;
  /** Road graph from `createRoadGraph` for vector streets and HMM snapping. */
  roads?: RoadGraph<E>;
  /** Fired for each new matched vehicle fix when `roads` is provided. */
  onMatch?: (match: MatchedFix<E> | null) => void;
  /** Optional style override on the root container. */
  style?: StyleProp<ViewStyle>;
}

/** Symbol drawn next to an entry in {@link LiveRouteMapLegend}. */
export type LiveRouteLegendSymbol = LiveRouteMarkerKind | 'vehicle' | 'route' | 'trail' | 'badge';

/** One entry of {@link LiveRouteMapLegend}. */
export interface LiveRouteLegendItem {
  /** Symbol to draw next to the text. */
  symbol: LiveRouteLegendSymbol;
  /** Entry text. */
  label: string;
  /** Emphasize a marker symbol. */
  emphasis?: boolean;
  /** Inner glyph text for a marker symbol. */
  glyphText?: string;
  /** Inner SVG icon for a marker symbol. */
  icon?: ReactNode;
  /** Mark a marker symbol as visited. */
  visited?: boolean;
  /** Mark a vehicle symbol as stale. */
  stale?: boolean;
  /** Number shown inside a `"badge"` symbol. Default `1`. */
  badge?: number;
}

/** Props of {@link LiveRouteMapLegend}. */
export interface LiveRouteMapLegendProps extends Omit<ViewProps, 'style' | 'children'> {
  /** Legend entries in order. Default: the 6 standard entries, `tempest.liveRouteMap.legend.*`. */
  items?: readonly LiveRouteLegendItem[];
  /** Matches the map's `markerScale`. Default `1`. */
  markerScale?: number;
  /** Accessible name of the legend. Default: `tempest.liveRouteMap.legend.label` ("Legenda do mapa"). */
  label?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Optional style override on the container. */
  style?: StyleProp<ViewStyle>;
}
