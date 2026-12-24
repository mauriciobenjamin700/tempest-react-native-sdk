import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

export type TimelineMarker = 'primary' | 'success' | 'warning' | 'danger' | 'neutral';

/** One entry of a {@link Timeline}. Mirrors the web SDK `TimelineItem`. */
export type TimelineItem = {
  /** Stable identifier (used as React key). */
  id: string;
  /** Entry headline. Text is wrapped in a themed `Text`. */
  title: ReactNode;
  /** Optional subtitle / description below the title. */
  description?: ReactNode;
  /** Right-aligned meta column (timestamps, durations). */
  meta?: ReactNode;
  /** Optional custom icon rendered inside the marker. */
  icon?: ReactNode;
  /** Marker color. Default `"primary"`. */
  marker?: TimelineMarker;
};

/**
 * Props of {@link Timeline}. Mirrors the web SDK `TimelineProps`;
 * `className` and the `<ol>` attributes become `style` plus `ViewProps`.
 */
export type TimelineProps = Omit<ViewProps, 'style' | 'children'> & {
  items: TimelineItem[];
  /** Show the connecting line between markers. Default `true`. */
  connector?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Vertical event timeline — activity feeds, order trackers, audit logs. Each
 * entry has a marker (color or custom icon), title, optional description and
 * a right-aligned meta column. Markers and the connector are hidden from
 * assistive technology; the list reads as `role="list"` of `listitem`s.
 *
 * @example
 * <Timeline items={[
 *   { id: '1', title: 'Pedido criado', meta: '10:24' },
 *   { id: '2', title: 'Aprovação', meta: '10:25', marker: 'success' },
 * ]} />
 */
export function Timeline({ items, connector = true, style, ...rest }: TimelineProps) {
  const styles = useStyles(createStyles);

  return (
    <View role="list" style={[styles.timeline, style]} {...rest}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const marker = item.marker ?? 'primary';
        return (
          <View key={item.id} role="listitem" style={styles.item}>
            <View style={styles.markerColumn} aria-hidden>
              <View
                testID={`timeline-marker-${item.id}`}
                style={[styles.marker, styles[`marker_${marker}`]]}>
                {renderTextChildren(item.icon, [styles.markerIcon, styles[`markerIcon_${marker}`]])}
              </View>
              {connector && !isLast ? (
                <View testID={`timeline-line-${item.id}`} style={styles.line} />
              ) : null}
            </View>
            <View style={[styles.body, !isLast && styles.bodySpaced]}>
              <View style={styles.row}>
                <View style={styles.titleCell}>{renderTextChildren(item.title, styles.title)}</View>
                {item.meta != null ? renderTextChildren(item.meta, styles.meta) : null}
              </View>
              {item.description != null
                ? renderTextChildren(item.description, styles.description)
                : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
