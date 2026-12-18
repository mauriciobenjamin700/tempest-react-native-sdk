import {
  TabList,
  type TabListProps,
  Tabs,
  TabSlot,
  TabTrigger,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import { type ComponentProps, type ReactNode, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { APP_NAME } from '../../core/constants/app';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { ThemedView } from '../../shared/components/ui/ThemedView';
import { useStyles } from '../../shared/hooks/useStyles';

import { createStyles } from './styles.module';
import type { AppTabsProps } from './types';

export type { AppTabItem, AppTabsProps } from './types';

const COMPACT_HEADER_MAX_WIDTH = 640;

/**
 * Web tab navigator rendered as a top header with brand, tab triggers and optional actions.
 *
 * Below `COMPACT_HEADER_MAX_WIDTH` the brand is hidden and the tabs sit in a horizontal
 * `ScrollView` that shrinks to the space left by `webHeaderRight`, so the header never
 * pushes the document wider than the viewport on phones.
 */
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

function subscribeToNothing(): () => void {
  return () => undefined;
}

/**
 * useIsHydrated returns false while rendering on the server and during hydration, then true on the client.
 *
 * The web build uses `web.output: "server"`, where react-native-web reports a window width of 0. Deriving the compact header straight from the width would render the compact markup on the server and the full markup on a wide client, a hydration mismatch. Reading the width only after hydration keeps both passes identical.
 * @returns whether the component is past hydration on the client.
 */
function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  );
}

function CustomTabList({ brandName, webHeaderRight, children, ...props }: CustomTabListProps) {
  const styles = useStyles(createStyles);
  const { width } = useWindowDimensions();
  const isHydrated = useIsHydrated();
  const compact = isHydrated && width < COMPACT_HEADER_MAX_WIDTH;

  return (
    <View {...props} style={[styles.webListContainer, compact && styles.webListContainerCompact]}>
      <ThemedView
        type="surfaceSubtle"
        style={[styles.webInnerContainer, compact && styles.webInnerContainerCompact]}>
        {compact ? null : (
          <ThemedText type="smallBold" style={styles.brandText}>
            {brandName}
          </ThemedText>
        )}

        <ScrollView
          horizontal
          testID="app-tabs-web-scroll"
          showsHorizontalScrollIndicator={false}
          style={[styles.webTabsScroll, compact && styles.webTabsScrollCompact]}
          contentContainerStyle={styles.webTabsContent}>
          {children}
        </ScrollView>

        {webHeaderRight ? (
          <View style={[styles.webHeaderRight, compact && styles.webHeaderRightCompact]}>
            {webHeaderRight}
          </View>
        ) : null}
      </ThemedView>
    </View>
  );
}
