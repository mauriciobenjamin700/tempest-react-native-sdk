import { Pressable, Text, View } from 'react-native';
import Svg, { G, Image as SvgImage, Line, Path, Polyline, Text as SvgText } from 'react-native-svg';

import { useStyles } from '../../../shared/hooks/useStyles';
import {
  type LiveMapView,
  type LiveMapViewport,
  placePopover,
  projectLive,
  type PlacedTile,
} from '../live-route-view';
import { formatScale } from '../scale';
import { BadgeShape, type LiveRouteColors, MarkerShape, VehicleShape } from './glyphs';
import { createStyles } from './styles.module';
import { formatBadge, hasInnerMark, MARKER_HIT_RADIUS, markerGeometry } from './symbols';
import type { LiveRouteMarker, LiveRouteMarkerKind, LiveVehicle } from './types';

const PANEL_MAX_WIDTH = 240;

/** Props for {@link MapOverlays}. */
export type MapOverlaysProps = {
  view: LiveMapView;
  viewport: LiveMapViewport;
  colors: LiveRouteColors;
  tiles: PlacedTile[];
  roadPath: string;
  routePoints: string;
  trailPoints: string;
  snappedTrailPath: string;
  markers: readonly LiveRouteMarker[];
  vehicle: LiveVehicle | null;
  vehicleRoadMatch?: 'snapped' | 'raw';
  scale: { km: number; pixels: number } | null;
  openId: string | null;
  closeLabel: string;
  kindLabels: Record<LiveRouteMarkerKind, string>;
  visitedLabel: string;
  scaleFactor: number;
  onToggleMarker: (marker: LiveRouteMarker) => void;
  onClosePanel: () => void;
};

/**
 * SVG plot layers, accessible 44px marker targets and floating detail panel
 * rendered inside `LiveRouteMap`.
 */
export function MapOverlays({
  view,
  viewport,
  colors,
  tiles,
  roadPath,
  routePoints,
  trailPoints,
  snappedTrailPath,
  markers,
  vehicle,
  vehicleRoadMatch,
  scale,
  openId,
  closeLabel,
  kindLabels,
  visitedLabel,
  scaleFactor,
  onToggleMarker,
  onClosePanel,
}: MapOverlaysProps) {
  const styles = useStyles(createStyles);
  const openMarker = markers.find((marker) => marker.id === openId && marker.content != null) ?? null;
  const placement = openMarker
    ? placePopover(projectLive(view, viewport, openMarker), viewport, PANEL_MAX_WIDTH)
    : null;

  const markerName = (marker: LiveRouteMarker): string => {
    const parts = [marker.label, kindLabels[marker.kind ?? 'stop']];
    if (marker.visited) parts.push(visitedLabel);
    if (marker.badge !== undefined && marker.badge > 0) parts.push(formatBadge(marker.badge));
    return parts.join(', ');
  };

  const vehicleName = (item: LiveVehicle): string => {
    const base = item.label ?? 'Veículo';
    return item.stale ? `${base}, ${item.staleLabel ?? 'posição desatualizada'}` : base;
  };

  return (
    <>
      <Svg width={viewport.width} height={viewport.height} viewBox={`0 0 ${viewport.width} ${viewport.height}`}>
        {tiles.length > 0 ? (
          <G>
            {tiles.map((tile) => (
              <SvgImage
                key={`${tile.url}@${tile.x.toFixed(0)}`}
                href={tile.url}
                x={tile.x}
                y={tile.y}
                width={tile.size + 0.5}
                height={tile.size + 0.5}
                preserveAspectRatio="none"
              />
            ))}
          </G>
        ) : null}
        {roadPath ? (
          <G testID="live-route-roads">
            <Path d={roadPath} fill="none" stroke={colors.roadCasing} strokeWidth={5} strokeLinecap="round" />
            <Path d={roadPath} fill="none" stroke={colors.road} strokeWidth={2.5} strokeLinecap="round" />
          </G>
        ) : null}
        {routePoints ? (
          <G>
            <Polyline points={routePoints} fill="none" stroke={colors.surface} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <Polyline
              testID="live-route-planned"
              points={routePoints}
              fill="none"
              stroke={colors.route}
              strokeWidth={3}
              strokeDasharray="6 5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        ) : null}
        {trailPoints ? (
          <G>
            <Polyline points={trailPoints} fill="none" stroke={colors.surface} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <Polyline
              testID="live-route-trail"
              points={trailPoints}
              fill="none"
              stroke={colors.trail}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        ) : null}
        {snappedTrailPath ? (
          <G>
            <Path d={snappedTrailPath} fill="none" stroke={colors.surface} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            <Path
              testID="live-route-trail"
              d={snappedTrailPath}
              fill="none"
              stroke={colors.trail}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        ) : null}
        {markers.map((marker) => {
          const p = projectLive(view, viewport, marker);
          const kind = marker.kind ?? 'stop';
          const color = marker.visited ? colors.visited : colors[kind];
          const inner = hasInnerMark(marker.glyphText, marker.icon);
          const { half } = markerGeometry(kind, marker.emphasis === true, inner);
          return (
            <G key={marker.id} transform={`translate(${p.x}, ${p.y}) scale(${scaleFactor})`}>
              <MarkerShape
                kind={kind}
                color={color}
                surface={colors.surface}
                onSolid={colors.onSolid}
                emphasis={marker.emphasis}
                glyphText={marker.glyphText}
                icon={marker.icon}
              />
              {marker.badge !== undefined && marker.badge > 0 ? (
                <BadgeShape
                  count={marker.badge}
                  fill={colors.badge}
                  stroke={colors.surface}
                  textColor={colors.onSolid}
                  offsetX={half * 0.85}
                  offsetY={-half * 0.85}
                />
              ) : null}
            </G>
          );
        })}
        {vehicle ? (() => {
          const vp = projectLive(view, viewport, vehicle.position);
          return (
            <G
              testID="live-route-vehicle"
              accessibilityLabel={vehicleName(vehicle)}
              transform={`translate(${vp.x}, ${vp.y})`}>
              <VehicleShape
                heading={vehicle.heading}
                color={vehicle.stale ? colors.stale : colors.vehicle}
                surface={colors.surface}
                stale={vehicle.stale}
                unmatched={vehicleRoadMatch === 'raw'}
              />
            </G>
          );
        })() : null}
        {scale ? (
          <G transform={`translate(16, ${viewport.height - 16})`}>
            <Line x1={0} y1={0} x2={scale.pixels} y2={0} stroke={colors.axis} strokeWidth={1.5} />
            <Line x1={0} y1={-4} x2={0} y2={4} stroke={colors.axis} strokeWidth={1.5} />
            <Line x1={scale.pixels} y1={-4} x2={scale.pixels} y2={4} stroke={colors.axis} strokeWidth={1.5} />
            <SvgText x={scale.pixels / 2} y={-8} fontSize={10} textAnchor="middle" fill={colors.axis}>
              {formatScale(scale.km)}
            </SvgText>
          </G>
        ) : null}
      </Svg>

      {markers.map((marker) => {
        const p = projectLive(view, viewport, marker);
        const radius = MARKER_HIT_RADIUS;
        return (
          <Pressable
            key={`hit-${marker.id}`}
            testID={`live-route-marker-${marker.id}`}
            accessibilityRole="button"
            accessibilityLabel={markerName(marker)}
            accessibilityState={{ expanded: openId === marker.id }}
            onPress={() => onToggleMarker(marker)}
            style={[
              styles.markerHit,
              {
                left: p.x - radius,
                top: p.y - radius,
                width: radius * 2,
                height: radius * 2,
              },
            ]}
          />
        );
      })}

      {openMarker && placement ? (
        <View
          testID="live-route-marker-panel"
          style={[styles.panel, { left: placement.left, top: placement.top }]}>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>{openMarker.label}</Text>
            <Pressable
              testID="live-route-panel-close"
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
              style={styles.closeButton}
              onPress={onClosePanel}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>
          <View>{openMarker.content}</View>
        </View>
      ) : null}
    </>
  );
}
