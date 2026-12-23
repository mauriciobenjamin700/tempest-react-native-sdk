import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { useViewportBreakpoint } from '../internal/breakpoints';
import { themedTextWrap } from '../internal/themedTextWrap';
import { BottomNavSlotContext, MainLandmarkContext } from './landmark';
import { createStyles } from './styles.module';

/**
 * Props of {@link AppShell}. Same slots as the web SDK.
 *
 * Platform divergences: the web publishes the bottom bar height as the CSS
 * variable `--tempest-bottom-nav-height`; React Native has no document root,
 * so the shell instead pads the `sidebar` (`left`, plus `top` without
 * `navbar` and `bottom` without `footer`), `footer` (`left` and `right`,
 * plus `bottom` when `bottomNav` is hidden) and `bottomNav` (`bottom`,
 * `left`, `right`) by the safe-area insets itself. `className` and the HTML
 * attributes become `ViewProps`. The shell is a visual frame only: it does
 * not read or drive Expo Router, so pass the active key and handlers to the
 * navigation you put in the slots. `bottomNav` is a horizontal bar: put a
 * `BottomNavigation` there (it skips its own inset padding inside the slot),
 * never the vertical `NavigationRail`.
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
 * role, so a `Page` inside it drops its own. Every slot and the children are
 * wrapped in the theme's body text.
 *
 * @example
 * <AppShell
 *   navbar={<AppBar title="Painel" />}
 *   sidebar={<Sidebar items={items} value={tab} onChange={setTab} />}
 *   bottomNav={<BottomNavigation items={items} value={tab} onChange={setTab} />}>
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
  const sidebarEdges: Edge[] = ['left'];
  if (!navbar) sidebarEdges.push('top');
  if (!footer) sidebarEdges.push('bottom');

  return (
    <View style={[styles.shell, style]} {...props}>
      {renderTextChildren(navbar, themedTextWrap)}
      <View style={styles.row}>
        {sidebar && showSidebar ? (
          <SafeAreaView edges={sidebarEdges} style={styles.sidebar}>
            {renderTextChildren(sidebar, themedTextWrap)}
          </SafeAreaView>
        ) : null}
        <View role="main" style={styles.main}>
          <MainLandmarkContext.Provider value={true}>
            {renderTextChildren(children, themedTextWrap)}
          </MainLandmarkContext.Provider>
        </View>
      </View>
      {footer ? (
        <SafeAreaView
          role="contentinfo"
          edges={hasBottomNav ? ['left', 'right'] : ['left', 'right', 'bottom']}
          style={styles.footer}>
          {renderTextChildren(footer, themedTextWrap)}
        </SafeAreaView>
      ) : null}
      {hasBottomNav ? (
        <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.bottomNav}>
          <BottomNavSlotContext.Provider value={true}>
            {renderTextChildren(bottomNav, themedTextWrap)}
          </BottomNavSlotContext.Provider>
        </SafeAreaView>
      ) : null}
    </View>
  );
}
