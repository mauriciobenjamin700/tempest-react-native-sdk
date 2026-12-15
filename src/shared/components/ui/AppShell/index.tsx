import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStyles } from '@/shared/hooks';

import { useViewportBreakpoint } from '../internal/breakpoints';
import { MainLandmarkContext } from './landmark';
import { createStyles } from './styles.module';

/**
 * Props of {@link AppShell}. Same slots as the web SDK.
 *
 * Platform divergences: the web publishes the bottom bar height as the CSS
 * variable `--tempest-bottom-nav-height`; React Native has no document root,
 * so the shell instead pads the bottom bar by the safe-area inset itself.
 * `className` and the HTML attributes become `ViewProps`. The shell is a
 * visual frame only: it does not read or drive Expo Router, so pass the
 * active key and handlers to the navigation you put in the slots.
 */
export type AppShellProps = Omit<ViewProps, 'children'> & {
  /** Top bar (`AppBar` or custom). Renders on every breakpoint. */
  navbar?: ReactNode;
  /** Side navigation (`Sidebar`, `NavigationRail`). Shown from `sidebarBreakpoint` up. */
  sidebar?: ReactNode;
  /** Bottom navigation. Shown below `sidebarBreakpoint` only. */
  bottomNav?: ReactNode;
  /** Footer after the content, with the `contentinfo` role. */
  footer?: ReactNode;
  /** Breakpoint at which the sidebar replaces the bottom bar. Default `'md'` (768dp). */
  sidebarBreakpoint?: 'sm' | 'md' | 'lg' | 'xl';
  children?: ReactNode;
};

/**
 * Full app frame: navbar + (sidebar | bottom nav) + content + footer,
 * switching on the window width with the web SDK breakpoints. On a phone the
 * sidebar is hidden and the bottom nav is shown; on a tablet or desktop
 * window it is the other way round. The content area carries the `main`
 * role, so a `Page` inside it drops its own.
 *
 * @example
 * <AppShell
 *   navbar={<AppBar title="Painel" />}
 *   sidebar={<Sidebar items={items} value={tab} onChange={setTab} />}
 *   bottomNav={<NavigationRail items={items} value={tab} onChange={setTab} />}>
 *   <Page title="Painel">{content}</Page>
 * </AppShell>
 */
export function AppShell({
  navbar,
  sidebar,
  bottomNav,
  footer,
  sidebarBreakpoint = 'md',
  style,
  children,
  ...props
}: AppShellProps) {
  const styles = useStyles(createStyles);
  const showSidebar = useViewportBreakpoint().above(sidebarBreakpoint);
  const hasBottomNav = Boolean(bottomNav) && !showSidebar;

  return (
    <View style={[styles.shell, style]} {...props}>
      {navbar ?? null}
      <View style={styles.row}>
        {sidebar && showSidebar ? <View style={styles.sidebar}>{sidebar}</View> : null}
        <View role="main" style={styles.main}>
          <MainLandmarkContext.Provider value={true}>{children}</MainLandmarkContext.Provider>
        </View>
      </View>
      {footer ? (
        <View role="contentinfo" style={styles.footer}>
          {footer}
        </View>
      ) : null}
      {hasBottomNav ? (
        <SafeAreaView edges={['bottom']} style={styles.bottomNav}>
          {bottomNav}
        </SafeAreaView>
      ) : null}
    </View>
  );
}
