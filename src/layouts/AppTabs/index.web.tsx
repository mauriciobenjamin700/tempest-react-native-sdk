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

import { APP_NAME } from '@/core/constants/app';
import { ThemedText, ThemedView } from '@/shared/components/ui';
import { useStyles } from '@/shared/hooks';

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

export function AppTabs({ tabs, brandName = APP_NAME, webHeaderRight }: AppTabsProps) {
  const styles = useStyles(createStyles);

  return (
    <Tabs>
      <TabList asChild>
        <CustomTabList brandName={brandName} webHeaderRight={webHeaderRight}>
          {tabs.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton>{tab.label}</TabButton>
            </TabTrigger>
          ))}
        </CustomTabList>
      </TabList>
      <TabSlot style={styles.slot} />
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  const styles = useStyles(createStyles);

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: Boolean(isFocused) }}
      style={({ pressed }) => pressed && styles.pressed}>
      <ThemedView
        type={isFocused ? 'surface' : 'surfaceSubtle'}
        style={[styles.webTabButtonView, isFocused && styles.webTabButtonActive]}>
        <ThemedText type="small" themeColor={isFocused ? 'text' : 'textSecondary'}>
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

type CustomTabListProps = TabListProps & {
  brandName: string;
  webHeaderRight?: ReactNode;
};

function CustomTabList({ brandName, webHeaderRight, children, ...props }: CustomTabListProps) {
  const styles = useStyles(createStyles);

  return (
    <View {...props} style={styles.webListContainer}>
      <ThemedView type="surfaceSubtle" style={styles.webInnerContainer}>
        <ThemedText type="smallBold" style={styles.brandText}>
          {brandName}
        </ThemedText>

        {children}

        {webHeaderRight ? <View style={styles.webHeaderRight}>{webHeaderRight}</View> : null}
      </ThemedView>
    </View>
  );
}
