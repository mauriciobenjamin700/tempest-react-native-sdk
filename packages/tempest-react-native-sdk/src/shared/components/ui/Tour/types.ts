import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/useTempestText';

import type { TourPlacement } from './tourPosition';
import type { TourLabels } from './tourStrings';

/** One stop of the tour. Same shape as the web SDK `TourStep`. */
export type TourStep = {
  /**
   * `TourTarget` name to point at. Web selectors are accepted too:
   * `"#novo-pedido"` and `"[data-tour='novo-pedido']"` both find
   * `<TourTarget name="novo-pedido">`.
   */
  target?: string;
  /** Heading of the card. */
  title?: ReactNode;
  /** The explanation. */
  body: ReactNode;
  /** Preferred side. Default `"bottom"`, flipped when it does not fit. */
  placement?: TourPlacement;
};

/**
 * Props of `Tour`. Mirrors the web SDK `TourProps`.
 *
 * Platform divergences: `target` names a mounted `TourTarget` instead
 * of resolving a CSS selector; the tour lives in a full-screen `Modal`, so the
 * highlighted element is not pressable while the tour is open and the target
 * is not scrolled into view (a missing or off-screen target centers the
 * card); `labels` is a native addition; `className` becomes `style` on the
 * card.
 */
export type TourProps = {
  steps: readonly TourStep[];
  /** Whether the tour is showing. Controlled. */
  open: boolean;
  /** Closed by Escape/back, by the close button or by "skip". */
  onClose: () => void;
  /** Called after the last step is confirmed. `onClose` follows it. */
  onFinish?: () => void;
  /** Current step index, when the app wants to drive it. */
  index?: number;
  /** Step changed — required only when `index` is given. */
  onIndexChange?: (index: number) => void;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Per-label overrides; each wins over its `tempest.tour.<name>` catalog key. */
  labels?: Partial<TourLabels>;
  /** Space kept clear around the highlighted element, in px. Default `4`. */
  spotlightPadding?: number;
  style?: StyleProp<ViewStyle>;
};
