import type { StyleProp, ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/useTempestText';

/** One item of a {@link Lightbox} gallery. Same shape as the web SDK. */
export type LightboxItem = {
  /** Full-size image URL. */
  src: string;
  /** Alt text. Required: a gallery of unlabeled images is unusable with a screen reader. */
  alt: string;
  /** Caption rendered under the image. */
  caption?: string;
  /** Thumbnail URL for the strip. Falls back to `src`. */
  thumbnail?: string;
};

/**
 * Props of {@link Lightbox}. Mirrors the web SDK `LightboxProps`.
 *
 * Platform divergences: `className` becomes `style`; the label props and
 * `locale` are native additions; focus trap and scroll lock come from the
 * full-screen `Modal`, and Escape (web) / back (Android) call `onClose`.
 */
export type LightboxProps = {
  items: LightboxItem[];
  /** Whether the overlay is open. */
  open: boolean;
  /** Index shown while open. Default `0`. */
  index?: number;
  /** Makes the index controlled when passed. */
  onIndexChange?: (index: number) => void;
  onClose: () => void;
  /** Renders the thumbnail strip. Default `true` when there is more than one item. */
  showThumbnails?: boolean;
  /** Renders the `3 / 12` counter. Default `true`. */
  showCounter?: boolean;
  /** Wrap around at the ends. Default `true`. */
  loop?: boolean;
  /** Close button; wins over the catalog. Default: `tempest.common.close`. */
  closeLabel?: string;
  /** Previous-image button. Default: `tempest.lightbox.previous`. */
  previousLabel?: string;
  /** Next-image button. Default: `tempest.lightbox.next`. */
  nextLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};
