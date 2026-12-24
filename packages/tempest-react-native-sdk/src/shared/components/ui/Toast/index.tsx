import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';

import { renderTextChildren } from '../../../utils/renderTextChildren';

import {
  type ToastApi,
  ToastContext,
  type ToastEntry,
  type ToastOptions,
  type ToastPosition,
} from './context';
import { ToastStack } from './ToastStack';

export {
  type ToastAlign,
  type ToastApi,
  type ToastOptions,
  type ToastPosition,
  type ToastVariant,
  useToast,
} from './context';

/** Props of {@link ToastProvider}. Same API as the web SDK `ToastProviderProps`. */
export type ToastProviderProps = {
  children: ReactNode;
  /** Default auto-dismiss duration (ms). Default 4000. */
  defaultDuration?: number;
  /** Stack position on screen. Default `"top-right"`. */
  position?: ToastPosition;
  /**
   * Whether toasts draw the 4px colored left accent of their variant.
   * Default `true`. Pass `false` for a plain card whose left border matches
   * the other sides (1px, `colors.border`); a toast's own
   * `showAccentBorder` option still wins. Native-only: the web SDK always
   * draws the accent.
   */
  showAccentBorder?: boolean;
};

/**
 * Whether a slot renders anything: `null`, booleans, `""`, `[]` and empty
 * fragments do not, so an "icon" made of them leaves the toast textless.
 */
function rendersSomething(node: ReactNode): boolean {
  return renderTextChildren(node) !== null;
}

/**
 * Renders the toast stack and exposes the imperative `useToast` API
 * (`show`, `dismiss`, `success`, `error`, `warning`, `info`).
 *
 * On web, the stack is portalled to `document.body` (`PickerPortal`) with
 * `position: fixed` above `Modal`/`Drawer`, mounted after hydration. On
 * Android and iOS, the stack is an absolutely positioned sibling of
 * `children` that lets touches through (`pointerEvents: 'box-none'`), so
 * mount the provider near the app root. It is a polite live region
 * (`aria-live`), so Android and web announce new toasts.
 *
 * Caveat (Android and iOS only): a React Native `Modal` is a separate
 * native window drawn above the app, so toasts shown while a Modal/Drawer
 * is open appear behind it. Show the toast after closing the dialog, or
 * mount a second `ToastProvider` inside the dialog content.
 *
 * @example
 * <ToastProvider position="bottom-center">
 *   <App />
 * </ToastProvider>
 * const toast = useToast();
 * toast.success('Salvo!');
 */
export function ToastProvider({
  children,
  defaultDuration = 4000,
  position = 'top-right',
  showAccentBorder = true,
}: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const counter = useRef(0);
  const revision = useRef(0);

  const dismiss = useCallback((id: string): void => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (options: ToastOptions): string => {
      const id = options.id ?? `toast-${++counter.current}`;
      if (!options.title && !options.description && !rendersSomething(options.icon)) {
        return id;
      }
      const entry: ToastEntry = {
        ...options,
        id,
        variant: options.variant === 'danger' ? 'error' : (options.variant ?? 'info'),
        duration: options.duration ?? defaultDuration,
        align: options.align ?? 'start',
        revision: ++revision.current,
      };
      setToasts((current) =>
        current.some((toast) => toast.id === id)
          ? current.map((toast) => (toast.id === id ? entry : toast))
          : [...current, entry]
      );
      return id;
    },
    [defaultDuration]
  );

  const api = useMemo<ToastApi>(
    () => ({
      show,
      dismiss,
      success: (description, options) => show({ ...options, description, variant: 'success' }),
      error: (description, options) => show({ ...options, description, variant: 'error' }),
      warning: (description, options) => show({ ...options, description, variant: 'warning' }),
      info: (description, options) => show({ ...options, description, variant: 'info' }),
    }),
    [show, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastStack
        toasts={toasts}
        position={position}
        showAccentBorder={showAccentBorder}
        onDismiss={dismiss}
      />
    </ToastContext.Provider>
  );
}
