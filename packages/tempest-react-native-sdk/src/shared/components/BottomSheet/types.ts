import type { ReactNode } from 'react';

import type { TempestLocale } from '../../../services/i18n/useTempestText';

type BottomSheetBaseProps = {
  /** Heading of the sheet; also its accessible name. */
  title?: string;
  /** Secondary line under the title. */
  subtitle?: string;
  /** Called by the close button, the backdrop, a downward drag and the Android back button. */
  onClose: () => void;
  /** Body of the sheet. */
  children: ReactNode;
  /** Actions row pinned under the body. */
  footer?: ReactNode;
  /** Extra header actions, before the close button. */
  headerRight?: ReactNode;
  /** Replaces the `×` glyph of the close button. */
  closeIcon?: ReactNode;
  /** Wrap the body in a `ScrollView` (the drag stays on the header). Default `false`. */
  scrollable?: boolean;
  /** Cap of the sheet height, in dp or a percentage of the screen. */
  maxHeight?: number | `${number}%`;
  /** Accessible name of the sheet when there is no `title`. */
  'aria-label'?: string;
  /** Accessible name of the close button; wins over the catalog. Default: `tempest.common.close`. */
  closeLabel?: string;
  /** Accessible name of the dimmed backdrop that dismisses the sheet. Default: `tempest.bottomSheet.backdrop`. */
  backdropLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  testID?: string;
};

/**
 * Props of {@link BottomSheet}. Pass `open` (the name used by `Modal` and
 * `Drawer`); `visible` is the original name, kept as a deprecated alias.
 * When both are set, `open` wins.
 */
export type BottomSheetProps = BottomSheetBaseProps &
  (
    | {
        /** Whether the sheet is shown. Closing animates out before unmounting. */
        open: boolean;
        /** @deprecated Use `open` (same name as `Modal` and `Drawer`). */
        visible?: boolean;
      }
    | {
        open?: boolean;
        /** @deprecated Use `open` (same name as `Modal` and `Drawer`). */
        visible: boolean;
      }
  );
