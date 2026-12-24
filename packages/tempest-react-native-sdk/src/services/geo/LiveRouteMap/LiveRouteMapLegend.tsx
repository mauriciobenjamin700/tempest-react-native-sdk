import { Text, View } from 'react-native';
import Svg, { G, Line } from 'react-native-svg';

import { LIVE_ROUTE_MAP_MESSAGES } from '../../i18n/messages/geo';
import { useTempestText } from '../../i18n/useTempestText';
import { useStyles } from '../../../shared/hooks/useStyles';
import { useTheme } from '../../../shared/hooks/useTheme';

import {
  BadgeShape,
  type LiveRouteInkFill,
  MarkerShape,
  resolveLiveRouteColors,
  VehicleShape,
} from './glyphs';
import { createStyles } from './styles.module';
import { badgeHalfWidth, hasInnerMark, markerGeometry, resolveMarkerScale } from './symbols';
import type { LiveRouteLegendItem, LiveRouteMapLegendProps } from './types';

const DEFAULT_SYMBOLS = ['origin', 'stop', 'destination', 'vehicle', 'route', 'trail'] as const;

const LINE_HALF_LENGTH = 14;
const VEHICLE_HALF_SIZE = 18;
const DEFAULT_BADGE_COUNT = 1;

function symbolHalfSize(item: LiveRouteLegendItem): number {
  if (item.symbol === 'vehicle') return VEHICLE_HALF_SIZE;
  if (item.symbol === 'route' || item.symbol === 'trail') return LINE_HALF_LENGTH;
  if (item.symbol === 'badge') return badgeHalfWidth(item.badge ?? DEFAULT_BADGE_COUNT) + 2;
  const inner = hasInnerMark(item.glyphText, item.icon);
  return markerGeometry(item.symbol, item.emphasis === true, inner).outer + 2;
}

/**
 * Legend for {@link LiveRouteMap}, rendered with the exact same SVG glyphs and
 * semantic theme colors as the map.
 */
export function LiveRouteMapLegend({
  items,
  markerScale,
  label,
  locale,
  style,
  ...rest
}: LiveRouteMapLegendProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(LIVE_ROUTE_MAP_MESSAGES, locale);
  const entries: readonly LiveRouteLegendItem[] =
    items ?? DEFAULT_SYMBOLS.map((symbol) => ({ symbol, label: text.t(`tempest.liveRouteMap.legend.${symbol}`) }));
  const theme = useTheme();
  const colors = resolveLiveRouteColors(theme);
  const scale = resolveMarkerScale(markerScale);

  return (
    <View
      role="list"
      accessibilityLabel={label ?? text.t('tempest.liveRouteMap.legend.label')}
      style={[styles.legend, style]}
      {...rest}>
      {entries.map((item, idx) => {
        const half = symbolHalfSize(item);
        const factor =
          item.symbol === 'route' || item.symbol === 'trail' || item.symbol === 'vehicle'
            ? 1
            : scale;
        const size = Math.ceil(half * 2 * factor);
        const markerFill: LiveRouteInkFill =
          item.symbol === 'origin' || item.symbol === 'stop' || item.symbol === 'destination'
            ? item.visited
              ? 'visited'
              : item.symbol
            : 'stop';

        return (
          <View
            key={`${item.symbol}-${idx}`}
            role="listitem"
            testID={`live-route-legend-${item.symbol}`}
            style={styles.legendItem}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants">
              <Svg
                width={size}
                height={size}
                viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}>
                <G>
                  {item.symbol === 'vehicle' ? (
                    <VehicleShape
                      heading={0}
                      color={item.stale ? colors.stale : colors.vehicle}
                      surface={colors.surface}
                      stale={item.stale}
                    />
                  ) : item.symbol === 'badge' ? (
                    <BadgeShape
                      count={item.badge ?? DEFAULT_BADGE_COUNT}
                      fill={colors.badge}
                      stroke={colors.surface}
                      textColor={colors.badgeInk}
                    />
                  ) : item.symbol === 'route' || item.symbol === 'trail' ? (
                    <>
                      <Line
                        x1={-LINE_HALF_LENGTH + 4}
                        x2={LINE_HALF_LENGTH - 4}
                        y1={0}
                        y2={0}
                        stroke={colors.surface}
                        strokeWidth={5}
                        strokeLinecap="round"
                      />
                      <Line
                        x1={-LINE_HALF_LENGTH + 4}
                        x2={LINE_HALF_LENGTH - 4}
                        y1={0}
                        y2={0}
                        stroke={item.symbol === 'route' ? colors.route : colors.trail}
                        strokeWidth={3}
                        strokeDasharray={item.symbol === 'route' ? '5 4' : undefined}
                        strokeLinecap="round"
                      />
                    </>
                  ) : (
                    <MarkerShape
                      kind={item.symbol}
                      color={colors[markerFill]}
                      surface={colors.surface}
                      ink={colors.ink[markerFill]}
                      emphasis={item.emphasis}
                      glyphText={item.glyphText}
                      icon={item.icon}
                    />
                  )}
                </G>
              </Svg>
            </View>
            <Text style={styles.legendText}>{item.label}</Text>
          </View>
        );
      })}
    </View>
  );
}
