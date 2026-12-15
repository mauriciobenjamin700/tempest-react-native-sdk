import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles, useTheme } from '@/shared/hooks';
import { renderTextChildren } from '@/shared/utils';

import {
  type ToastApi,
  ToastContext,
  type ToastEntry,
  type ToastOptions,
  type ToastPosition,
} from './context';
import { toastStackPosition } from './position';
import { createStyles } from './styles.module';
import { ToastItem } from './ToastItem';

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
 * Portal-less: the stack is an absolutely positioned sibling of `children`
 * that lets touches through (`pointerEvents: 'box-none'`), so mount the
 * provider where it can cover the screen, near the app root. It is a
 * polite live region (`aria-live`), so Android and web announce new toasts.
 *
 * Caveat: on Android and iOS a React Native `Modal` is a separate native
 * window drawn above the app, so toasts shown while a Modal/Drawer is open
 * appear behind it. Show the toast after closing the dialog, or mount a
 * second `ToastProvider` inside the dialog content.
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
}: ToastProviderProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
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
        variant: options.variant ?? 'info',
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
      <View
        aria-live="polite"
        style={[styles.stack, toastStackPosition(position, insets, theme.spacing.lg)]}>
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            onDismiss={dismiss}
            fromTop={position.startsWith('top')}
          />
        ))}
      </View>
    </ToastContext.Provider>
  );
}
