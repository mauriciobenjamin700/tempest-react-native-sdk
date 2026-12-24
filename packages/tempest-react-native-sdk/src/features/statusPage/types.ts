import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/** Color tone of the icon bubble in {@link StatusPage}. */
export type StatusPageTone = 'neutral' | 'danger' | 'warning';

/**
 * Props for {@link StatusPage}, the shared full-screen layout of status pages
 * (`NotFoundPage`, `ErrorPage`, `ForceUpdatePage`, `MaintenancePage`).
 */
export interface StatusPageProps {
  /** Icon or illustration rendered inside the bubble above the title. Omit for no bubble. */
  icon?: ReactNode;
  /** Color tone of the icon bubble. Defaults to `"neutral"`. */
  tone?: StatusPageTone;
  /** The page title, rendered with `accessibilityRole="header"`. */
  title: ReactNode;
  /** Sentence rendered beneath the title. */
  description?: ReactNode;
  /** Optional pill beneath the description (path, HTTP status, version pair, return ETA). */
  meta?: ReactNode;
  /** Action buttons rendered centered in a wrapping row. */
  actions?: ReactNode;
  /**
   * Announce the content column as an alert (`accessibilityRole="alert"` and
   * `accessibilityLiveRegion="assertive"`). Use for failure screens that replace
   * the current view.
   */
  alert?: boolean;
  /** Extra content below the actions, such as technical details on `ErrorPage`. */
  children?: ReactNode;
  /** Optional style override applied to the root screen layout. */
  style?: StyleProp<ViewStyle>;
  /** Optional `testID` applied to the content column (where `alert` role lives). */
  testID?: string;
}
