import {
  TabList,
  type TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';

import { createStyles } from './styles.module';
import type { AppTabItem, AppTabsProps } from './types';

export type { AppTabItem, AppTabsProps } from './types';

/**
 * Native tab navigator rendered as a floating bottom pill bar with icon + label triggers.
 *
 * `brandName` and `webHeaderRight` are intentionally ignored here: they belong to the web
 * top header (see `index.web.tsx`) and have no slot in the compact bottom bar. Keeping them
 * as documented web-only props, instead of inventing a native header, keeps the native
 * layout untouched while letting one `(tabs)/_layout.tsx` serve all platforms.
 */
export function AppTabs({ tabs }: AppTabsProps) {
  const styles = useStyles(createStyles);

  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <PillTabBar>
          {tabs.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <PillTabButton label={tab.label} renderIcon={tab.renderIcon} />
            </TabTrigger>
          ))}
        </PillTabBar>
      </TabList>
    </Tabs>
  );
}

type PillTabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    label: string;
    renderIcon: AppTabItem['renderIcon'];
  };

function PillTabButton({ label, renderIcon, isFocused, ...props }: PillTabButtonProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const focused = Boolean(isFocused);
  const color = focused ? theme.colors.text : theme.colors.textSecondary;

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      style={({ pressed }) => [
        styles.nativeTabItem,
        focused && styles.nativeTabItemActive,
        pressed && styles.pressed,
      ]}>
      {renderIcon({ color, size: 21, focused })}
      <ThemedText
        type="caption"
        numberOfLines={1}
        themeColor={focused ? 'text' : 'textSecondary'}
        style={styles.nativeTabLabel}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function PillTabBar({ children, ...props }: TabListProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const styles = useStyles(createStyles);

  return (
    <View
      {...props}
      style={[
        styles.nativeBarWrapper,
        { paddingBottom: Math.max(insets.bottom, theme.spacing.md) },
      ]}>
      <View style={styles.nativePillBar}>{children}</View>
    </View>
  );
}
