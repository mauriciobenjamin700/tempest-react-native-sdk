import { useMemo, useState } from 'react';
import { type LayoutChangeEvent, Pressable, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { COMMON_MESSAGES } from '../../i18n/messages/common';
import { LIVE_ROUTE_MAP_MESSAGES } from '../../i18n/messages/geo';
import { useTempestText } from '../../i18n/useTempestText';
import { useStyles } from '../../../shared/hooks/useStyles';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useAnnounceOnIos } from '../../../shared/components/ui/internal/useAnnounceOnIos';
import { kmPerPixel, recenterLiveView } from '../live-route-view';
import type { RoadEdge } from '../road-graph';
import { pickScaleKm } from '../scale';
import { resolveLiveRouteColors } from './glyphs';
import { LiveRouteMapLegend } from './LiveRouteMapLegend';
import { MapOverlays } from './MapOverlays';
import { resolveMarkerScale } from './symbols';
import type {
  LiveRouteLegendItem,
  LiveRouteLegendSymbol,
  LiveRouteMapLegendProps,
  LiveRouteMapProps,
  LiveRouteMarker,
  LiveRouteMarkerKind,
  LiveVehicle,
} from './types';
import { useCloseOnAndroidBack } from './useCloseOnAndroidBack';
import { useLiveRouteController } from './useLiveRouteController';
import { createStyles } from './styles.module';

export { LiveRouteMapLegend };
export type {
  LiveRouteLegendItem,
  LiveRouteLegendSymbol,
  LiveRouteMapLegendProps,
  LiveRouteMapProps,
  LiveRouteMarker,
  LiveRouteMarkerKind,
  LiveVehicle,
};

/**
 * Live trip map drawn with `react-native-svg` and `react-native-gesture-handler`.
 * On Android, hardware/gesture back closes an open marker panel before navigating away.
 */
export function LiveRouteMap<E extends RoadEdge = RoadEdge>({
  route,
  trail,
  vehicle,
  markers = [],
  follow = false,
  panEnabled = true,
  etaLabel,
  height = 360,
  padding = 32,
  label,
  recenterLabel,
  closeLabel,
  kindLabels,
  visitedLabel,
  emptyLabel,
  locale,
  markerScale,
  animationMs = 600,
  showScale = true,
  tileUrl,
  tileAttribution,
  tileMaxZoom = 19,
  onMarkerOpenChange,
  roads,
  onMatch,
  style,
  ...rest
}: LiveRouteMapProps<E>) {
  const styles = useStyles(createStyles);
  const text = useTempestText(LIVE_ROUTE_MAP_MESSAGES, locale);
  const common = useTempestText(COMMON_MESSAGES, locale);
  const theme = useTheme();
  const colors = resolveLiveRouteColors(theme);
  const [width, setWidth] = useState(600);
  const [openId, setOpenId] = useState<string | null>(null);
  const viewport = useMemo(() => ({ width, height }), [width, height]);
  const ctrl = useLiveRouteController({ route, trail, vehicle, markers, follow, panEnabled, viewport, padding, tileUrl, tileMaxZoom, roads, onMatch });
  const setOpen = (id: string | null) => {
    setOpenId(id);
    onMarkerOpenChange?.(id);
  };
  const hasOpenPanel = markers.some((marker) => marker.id === openId && marker.content != null);
  useCloseOnAndroidBack(hasOpenPanel, () => setOpen(null));
  const onLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.width;
    if (measured > 0 && measured !== width) setWidth(measured);
  };
  const scale = showScale && ctrl.view ? pickScaleKm(kmPerPixel(ctrl.view), Math.min(120, width * 0.35)) : null;
  useAnnounceOnIos(etaLabel);

  return (
    <View role="region" accessibilityLabel={label ?? text.t('tempest.liveRouteMap.label')} onLayout={onLayout} style={[styles.map, { height }, style]} {...rest}>
      {!ctrl.view ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{emptyLabel ?? text.t('tempest.liveRouteMap.empty')}</Text>
        </View>
      ) : (
        <GestureDetector gesture={ctrl.pan}>
          <View style={{ width, height }}>
            <MapOverlays
              view={ctrl.view}
              viewport={viewport}
              colors={colors}
              tiles={ctrl.tiles}
              roadPath={ctrl.roadPath}
              routePoints={ctrl.routePoints}
              trailPoints={ctrl.trailPoints}
              snappedTrailPath={ctrl.snappedTrailPath}
              markers={markers}
              vehicle={ctrl.shownVehicle}
              vehicleRoadMatch={ctrl.vehicleRoadMatch}
              animationMs={animationMs}
              scale={scale}
              openId={openId}
              closeLabel={closeLabel ?? common.t('tempest.common.close')}
              kindLabels={{
                origin: kindLabels?.origin ?? text.t('tempest.liveRouteMap.kind.origin'),
                stop: kindLabels?.stop ?? text.t('tempest.liveRouteMap.kind.stop'),
                destination: kindLabels?.destination ?? text.t('tempest.liveRouteMap.kind.destination'),
              }}
              visitedLabel={visitedLabel ?? text.t('tempest.liveRouteMap.visited')}
              vehicleNames={{ vehicle: text.t('tempest.liveRouteMap.vehicle'), stale: text.t('tempest.liveRouteMap.stale') }}
              scaleFactor={resolveMarkerScale(markerScale)}
              onToggleMarker={(marker) => setOpen(openId === marker.id ? null : marker.id)}
              onClosePanel={() => setOpen(null)}
            />
          </View>
        </GestureDetector>
      )}
      {ctrl.view && ctrl.detached ? (
        <Pressable testID="live-route-recenter" accessibilityRole="button" style={styles.recenterButton} onPress={() => ctrl.setViewState((prev) => recenterLiveView(prev, ctrl.target))}>
          <Text style={styles.recenterText}>{recenterLabel ?? text.t('tempest.liveRouteMap.recenter')}</Text>
        </Pressable>
      ) : null}
      {tileUrl && tileAttribution ? (
        <View style={styles.attribution}>
          <Text style={styles.attributionText}>{tileAttribution}</Text>
        </View>
      ) : null}
      {etaLabel ? (
        <Text accessibilityLiveRegion="polite" style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}>
          {etaLabel}
        </Text>
      ) : null}
    </View>
  );
}
