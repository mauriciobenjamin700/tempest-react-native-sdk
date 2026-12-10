import type { Href } from 'expo-router';
import {
  TabList,
  type TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/ui';
import { useStyles, useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export type AppTabItem = {
  name: string;
  href: Href;
  label: string;
  renderIcon: (props: { color: string; size: number; focused: boolean }) => ReactNode;
};

export type AppTabsProps = {
  tabs: AppTabItem[];
  brandName?: string;
  webHeaderRight?: ReactNode;
};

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
      pointerEvents="box-none"
      style={[
        styles.nativeBarWrapper,
        { paddingBottom: Math.max(insets.bottom, theme.spacing.md) },
      ]}>
      <View style={styles.nativePillBar}>{children}</View>
    </View>
  );
}
