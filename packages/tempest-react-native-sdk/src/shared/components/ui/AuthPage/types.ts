import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';

/** How the page is laid out: brand panel beside the form, or one centered card. */
export type AuthPageVariant = 'split' | 'card';

/** Heading level of the page title (exposed as `aria-level` on web). */
export type AuthPageHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The brand panel. Divergence: `background` must be a color (a gradient or an
 * image is not a React Native `backgroundColor`; put one in `content`).
 * Defaults to the theme accent / accent text.
 */
export interface AuthPageAside {
  background?: string;
  color?: string;
  content?: ReactNode;
}

/** The back action, as an object when the label or the behavior is not the default. */
export interface AuthPageBackAction {
  /** Expo Router route (or `http(s)` URL), vetted before use. */
  to?: string;
  /** Visible label and accessible name. Default: `tempest.auth.back` ("Voltar" / "Back"). */
  label?: string;
  /** Press handler — alone or together with `to` (name kept from the web API). */
  onClick?: () => void;
}

/** Props for `AuthPage`. Same API as the web SDK, plus `locale`. */
export type AuthPageProps = Omit<ViewProps, 'children'> & {
  brand?: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  aside?: AuthPageAside;
  /** `split` (default): colored top + rounded sheet below `breakpoint`, 50/50 at or above it. */
  variant?: AuthPageVariant;
  /** Window width, in dp, at which `split` turns into two columns. Default `768`. */
  breakpoint?: number;
  back?: string | AuthPageBackAction;
  footer?: ReactNode;
  headingLevel?: AuthPageHeadingLevel;
  /** `"main"` (default) sets `role="main"`; `"div"` sets no landmark role. */
  as?: 'main' | 'div';
  /** Language of the back label (`tempest.auth.back`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** The form. Bare text is wrapped in a `Text` so it renders on native. */
  children?: ReactNode;
};
