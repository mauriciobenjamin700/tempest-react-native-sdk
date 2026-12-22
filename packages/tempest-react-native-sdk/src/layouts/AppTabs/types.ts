import type { Href } from 'expo-router';
import type { ReactNode } from 'react';

/** One entry of the app tab bar. */
export type AppTabItem = {
  /** Route name of the tab inside the `(tabs)` group, e.g. `index` or `settings`. */
  name: string;
  /** Destination of the tab trigger. */
  href: Href;
  /** Visible label of the tab. */
  label: string;
  /** Icon renderer used by the native pill tab bar; the web header shows labels only. */
  renderIcon: (props: { color: string; size: number; focused: boolean }) => ReactNode;
};

/**
 * Props shared by the native (`index.tsx`) and web (`index.web.tsx`) `AppTabs`.
 *
 * `brandName` and `webHeaderRight` are web-only: on web the tabs live in a top header that
 * has room for a brand and extra actions, while native renders a bottom pill tab bar with
 * icons only, where a brand label or arbitrary actions do not fit. Native accepts and
 * ignores both so a single `(tabs)/_layout.tsx` can serve every platform.
 */
export type AppTabsProps = {
  tabs: AppTabItem[];
  /** Web-only. Brand text shown at the start of the web header on wide viewports; none when omitted. */
  brandName?: string;
  /** Web-only. Extra actions (e.g. a theme toggle) rendered at the end of the web header. */
  webHeaderRight?: ReactNode;
};
