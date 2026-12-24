import { useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  Text,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import Svg from 'react-native-svg';

import { TRAJECTORY_MAP_MESSAGES } from '../../i18n/messages/geo';
import { type TempestLocale, useTempestText } from '../../i18n/useTempestText';
import { useStyles } from '../../../shared/hooks/useStyles';
import { useTheme } from '../../../shared/hooks/useTheme';

import type { Coordinate, GeoMarker } from '../types';
import { buildTrajectoryModel } from './geometry';
import { TrajectoryLayers } from './layers';
import { createStyles } from './styles.module';

/**
 * Props of {@link TrajectoryMap}. Same as the web SDK's `TrajectoryMapProps`.
 *
 * Platform divergences: `className`/HTML attributes become `style` and
 * `ViewProps`; the width comes from `onLayout` (600 until the first layout)
 * instead of a `ResizeObserver`; `emptyLabel` and `locale` are native additions.
 */
export type TrajectoryMapProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Ordered coordinates forming the trajectory. */
  points: readonly Coordinate[];
  /** Optional "current position" marker, drawn on top of the path. */
  current?: Coordinate | null;
  /** Viewport height in pixels. Default: `320`. */
  height?: number;
  /** Inner padding in pixels kept clear on every edge. Default: `24`. */
  padding?: number;
  /** Draw a light reference grid behind the path when no tiles are active. Default: `true`. */
  showGrid?: boolean;
  /** Draw a distance scale bar. Default: `true`. */
  showScale?: boolean;
  /** Path stroke color. Default: the primary token. */
  strokeColor?: string;
  /** Tile URL template (`{z}/{x}/{y}`) of a map server **you host**. Omit for the zero-network plot. */
  tileUrl?: string;
  /** Attribution text shown over the tile layer. */
  tileAttribution?: string;
  /** Highest zoom level your tile server serves. Default: `19`. */
  tileMaxZoom?: number;
  /** Accessible label for the map region. Default: `tempest.trajectoryMap.label` ("Trajetória"). */
  label?: string;
  /** Text shown while there are no points. Default: `tempest.trajectoryMap.empty`. */
  emptyLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Point markers to overlay (e.g. stops, POIs). Included in the auto-fit. */
  markers?: readonly GeoMarker[];
  /** Fired when a marker is pressed. Each marker then gets a 44 px button target. */
  onMarkerClick?: (marker: GeoMarker, index: number) => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Plot a GPS trajectory as a **tile-free SVG** map (Web Mercator, auto-fit to
 * the points and markers, optional grid and scale bar), drawn with
 * `react-native-svg` — no map library, no paid API. Pass `tileUrl` pointing at
 * a map server you host to draw `{z}/{x}/{y}` tiles under the same projection.
 *
 * It is an `image` named by `label`; with `onMarkerClick` it becomes a region
 * and every marker a button named by its `label`.
 *
 * @example
 * <TrajectoryMap points={points} current={lastPoint} height={360} />
 */
export function TrajectoryMap({
  points,
  current,
  height = 320,
  padding = 24,
  showGrid = true,
  showScale = true,
  strokeColor,
  tileUrl,
  tileAttribution,
  tileMaxZoom = 19,
  label,
  emptyLabel,
  locale,
  markers,
  onMarkerClick,
  style,
  ...rest
}: TrajectoryMapProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const text = useTempestText(TRAJECTORY_MAP_MESSAGES, locale);
  const [width, setWidth] = useState(600);
  const model = useMemo(
    () =>
      buildTrajectoryModel({
        points,
        current,
        markers,
        width,
        height,
        padding,
        tileUrl,
        tileMaxZoom,
        showScale,
      }),
    [points, current, markers, width, height, padding, tileUrl, tileMaxZoom, showScale]
  );
  const onLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.width;
    if (measured > 0 && measured !== width) setWidth(measured);
  };

  return (
    <View
      accessible={!onMarkerClick}
      accessibilityRole={onMarkerClick ? undefined : 'image'}
      role={onMarkerClick ? 'region' : undefined}
      accessibilityLabel={label ?? text.t('tempest.trajectoryMap.label')}
      onLayout={onLayout}
      style={[styles.map, { height }, style]}
      {...rest}>
      {!model ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{emptyLabel ?? text.t('tempest.trajectoryMap.empty')}</Text>
        </View>
      ) : (
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <TrajectoryLayers
            model={model}
            theme={theme}
            width={width}
            height={height}
            padding={padding}
            showGrid={showGrid}
            hasTiles={Boolean(tileUrl)}
            hasCurrent={Boolean(current)}
            strokeColor={strokeColor}
          />
        </Svg>
      )}
      {model && onMarkerClick
        ? model.markers.map(({ marker, index, point }) => (
            <Pressable
              key={marker.id ?? index}
              accessibilityRole="button"
              accessibilityLabel={marker.label}
              onPress={() => onMarkerClick(marker, index)}
              style={[styles.marker, { left: point.x, top: point.y }]}
            />
          ))
        : null}
      {model && tileUrl && tileAttribution ? (
        <View style={styles.attribution}>
          <Text style={styles.attributionText}>{tileAttribution}</Text>
        </View>
      ) : null}
    </View>
  );
}
