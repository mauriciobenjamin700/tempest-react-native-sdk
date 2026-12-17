import { type ReactNode, useId } from 'react';
import { ScrollView, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { themedTextWrap } from '../internal/themedTextWrap';
import { useControllableState } from '../internal/useControllableState';
import { createStyles } from './styles.module';
import { TabButton } from './TabButton';
import { useRevealActiveTab } from './useRevealActiveTab';
import { useTabKeyboard } from './useTabKeyboard';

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
 * `activation` drives arrow-key navigation on web (`'automatic'` activates
 * on focus, `'manual'` moves focus without activating) and has no effect on
 * touch platforms, where a press always activates. This is a content-tabs
 * component: it does not touch Expo Router (use `AppTabs` for router tabs).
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
  activation = 'automatic',
  style,
  testID,
}: TabsProps) {
  const instanceId = useId();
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
  const { scrollRef, reveal, onListLayout, onScroll, onTabLayout } = useRevealActiveTab(
    active?.id,
    theme.spacing.lg
  );
  const getKeyboardProps = useTabKeyboard({
    items,
    activeId: active?.id,
    activation,
    onActivate: (id) => setCurrent(id),
    reveal,
  });
  const pill = variant === 'pill';
  const tabId = (id: string) => `${instanceId}-tab-${id}`;
  const activePanelId = active ? `${instanceId}-panel-${active.id}` : undefined;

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
        {items.map((item, index) => (
          <TabButton
            key={item.id}
            tabId={tabId(item.id)}
            label={item.label}
            selected={item.id === active?.id}
            disabled={Boolean(item.disabled)}
            pill={pill}
            panelId={activePanelId}
            keyboardProps={getKeyboardProps(index, item.id)}
            onLayout={onTabLayout(item.id)}
            onPress={() => setCurrent(item.id)}
            styles={styles}
          />
        ))}
      </ScrollView>
      {active ? (
        <View
          key={active.id}
          role="tabpanel"
          nativeID={activePanelId}
          aria-labelledby={tabId(active.id)}>
          {renderTextChildren(active.content, themedTextWrap)}
        </View>
      ) : null}
    </View>
  );
}
