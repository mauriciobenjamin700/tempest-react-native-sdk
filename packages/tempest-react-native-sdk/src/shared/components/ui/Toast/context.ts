import { createContext, type ReactNode, useContext } from 'react';

import { MissingProviderError } from '../../../utils/missingProviderError';

/**
 * Tone of a toast. `'error'` is the canonical name (the web SDK
 * `ToastVariant`); `'danger'` is accepted as an alias so the tone name used
 * by `Alert`, `Banner`, `Tag`, `Badge` and `Progress` also works here. Both
 * paint the same; a `'danger'` toast is stored as `'error'`.
 */
export type ToastVariant = 'success' | 'warning' | 'error' | 'danger' | 'info';

/**
 * Horizontal alignment of a toast's title and description. `"start"` is the
 * default; `"center"` is for the short celebratory toast.
 */
export type ToastAlign = 'start' | 'center';

export type ToastPosition =
  | 'top-right'
  | 'top-left'
  | 'top-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-center';

/**
 * Options of one toast. Same API as the web SDK `ToastOptions`.
 *
 * Platform divergence: showing a toast with the `id` of one already on
 * screen replaces it in place instead of stacking a duplicate.
 */
export type ToastOptions = {
  id?: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
  /** Auto-dismiss timeout in ms. Pass `0` to keep the toast until dismissed manually. */
  duration?: number;
  /**
   * Leading icon slot (an app asset). Decorative and not interactive: it
   * ignores touches and is hidden from screen readers unless `iconLabel` is
   * given. Clipped to 32×32. A node that renders nothing counts as no icon.
   */
  icon?: ReactNode;
  /** Accessible name of `icon` when it carries meaning the text does not; makes it `role="img"`. */
  iconLabel?: string;
  /** Text alignment of title and description. Default `"start"`. */
  align?: ToastAlign;
  /**
   * Whether this toast draws the 4px colored left accent of its variant.
   * Overrides the provider's `showAccentBorder`; when off, the left border
   * matches the other sides (1px, `colors.border`).
   */
  showAccentBorder?: boolean;
};

/** A toast as stored by the provider, with defaults resolved. */
export type ToastEntry = Omit<ToastOptions, 'id' | 'variant' | 'duration' | 'align'> & {
  id: string;
  variant: ToastVariant;
  duration: number;
  align: ToastAlign;
  /** Bumped on every `show`, so a toast replaced by id restarts its timer. */
  revision: number;
};

type ShortcutOptions = Omit<ToastOptions, 'variant' | 'description'>;

/**
 * The imperative toast API. Same shape as the web SDK `ToastApi`.
 *
 * A toast with no text and no icon is not shown: `show` returns its id and
 * nothing is rendered, so `toast.error('')` for an aborted request does not
 * paint an empty box.
 */
export type ToastApi = {
  show: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
  success: (description: string, options?: ShortcutOptions) => string;
  error: (description: string, options?: ShortcutOptions) => string;
  warning: (description: string, options?: ShortcutOptions) => string;
  info: (description: string, options?: ShortcutOptions) => string;
};

/** Context carrying the {@link ToastApi}; `null` outside a `ToastProvider`. */
export const ToastContext = createContext<ToastApi | null>(null);

/**
 * Access the toast API. Must be used inside a `ToastProvider`.
 *
 * @returns Methods to show and dismiss toasts.
 * @throws {MissingProviderError} When called outside a `ToastProvider`.
 */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new MissingProviderError('useToast', 'ToastProvider');
  }
  return ctx;
}
