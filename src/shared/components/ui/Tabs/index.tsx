import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles, useTheme } from '@/shared/hooks';
import { renderTextChildren, textOf } from '@/shared/utils';

import { useControllableState } from '../internal/useControllableState';
import { createStyles } from './styles.module';
import { useRevealActiveTab } from './useRevealActiveTab';

/** One tab of {@link Tabs}. Same shape as the web SDK. */
export type TabItem = {
  id: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
};

/**
 * Props of {@link Tabs}. Same as the web SDK; controlled via `activeId` +
 * `onChange` or uncontrolled via `defaultId`.
 *
 * Platform divergences: `className` becomes `style` (plus `testID`).
 * `activation` drives the web SDK's arrow-key navigation, which touch
 * platforms do not have; it is accepted for parity and has no effect here,
 * since a press always activates. This is a content-tabs component: it does
 * not touch Expo Router (use `AppTabs` for router tabs).
 */
export type TabsProps = {
  items: TabItem[];
  defaultId?: string;
  activeId?: string;
  onChange?: (id: string) => void;
  variant?: 'underline' | 'pill';
  activation?: 'automatic' | 'manual';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Accessible content tabs with an underline (default) or pill look. Only the
 * active panel is mounted. When the tabs do not fit, the list scrolls
 * horizontally inside itself and the active tab is scrolled into view on
 * mount and whenever it changes, including a controlled `activeId` set from
 * elsewhere. Tabs expose `role="tab"` with the selected/disabled state, the
 * panel `role="tabpanel"` labelled by its tab.
 *
 * @example
 * <Tabs
 *   items={[
 *     { id: 'info', label: 'Dados', content: <Info /> },
 *     { id: 'docs', label: 'Docs', content: <Docs /> },
 *   ]}
 * />
 */
export function Tabs({
  items,
  defaultId,
  activeId,
  onChange,
  variant = 'underline',
  activation: _activation,
  style,
  testID,
}: TabsProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const firstEnabled = items.find((item) => !item.disabled);
  const [current, setCurrent] = useControllableState<string | undefined>(
    activeId,
    defaultId ?? firstEnabled?.id,
    (id) => {
      if (id !== undefined) onChange?.(id);
    }
  );
  const active = items.find((item) => item.id === current) ?? firstEnabled;
  const { scrollRef, onListLayout, onScroll, onTabLayout } = useRevealActiveTab(
    active?.id,
    theme.spacing.lg
  );
  const pill = variant === 'pill';

  return (
    <View testID={testID} style={[styles.root, style]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        role="tablist"
        style={[styles.tablist, !pill && styles.underline]}
        contentContainerStyle={[styles.tablistContent, pill && styles.pill]}
        onLayout={onListLayout}
        onScroll={onScroll}
        scrollEventThrottle={32}>
        {items.map((item) => {
          const selected = item.id === active?.id;
          const disabled = Boolean(item.disabled);
          return (
            <Pressable
              key={item.id}
              nativeID={`tab-${item.id}`}
              accessibilityRole="tab"
              accessibilityLabel={textOf(item.label)}
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onLayout={onTabLayout(item.id)}
              onPress={() => setCurrent(item.id)}
              style={({ pressed }) => [
                styles.tab,
                pill && styles.tabPill,
                selected && (pill ? styles.tabPillActive : styles.tabActive),
                pressed && !selected && styles.tabPressed,
                disabled && styles.tabDisabled,
              ]}>
              {renderTextChildren(item.label, (text) => (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    selected && (pill ? styles.labelPillActive : styles.labelActive),
                  ]}>
                  {text}
                </Text>
              ))}
            </Pressable>
          );
        })}
      </ScrollView>
      {active ? (
        <View
          role="tabpanel"
          nativeID={`panel-${active.id}`}
          aria-labelledby={`tab-${active.id}`}>
          {renderTextChildren(active.content, (text) => <Text style={styles.label}>{text}</Text>)}
        </View>
      ) : null}
    </View>
  );
}
