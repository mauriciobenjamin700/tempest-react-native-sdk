import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';

import { OverlayLayerContext } from '../internal/overlayLayer';
import { type ModalsApi, ModalsContext } from './context';
import { type ModalsPresenter, ModalsPresenterContext } from './presenter';
import { StackedConfirmModal, StackedContentModal, type StackEntry } from './StackedModals';

export {
  type ConfirmModalOptions,
  type ModalsApi,
  type OpenModalOptions,
  useModals,
} from './context';

/** Props for {@link ModalsProvider}. */
export type ModalsProviderProps = {
  children: ReactNode;
};

/**
 * Provides imperative modal control via `useModals` and renders the open
 * modal stack. Mount once near the app root. Same API as the web SDK
 * `ModalsProvider` (`open`, `confirm`, `close`, `closeAll`).
 *
 * Each entry is a React Native `Modal`, so the stack needs no portal host.
 * Every newer entry is rendered inside the native window of the entry below
 * it, never beside it: on iOS a `Modal` presents from the view controller
 * of the tree it is mounted in, and UIKit refuses a second presentation
 * from a controller that is already presenting. Nested, the newest entry
 * presents from its parent modal and sits on top on Android, iOS and web;
 * the Android back button and `Escape` on web close the top one first.
 * Closing an entry that has newer entries above it remounts those entries
 * under the next one down, so local state inside their content restarts,
 * while a confirm's loading lock lives in the provider stack and survives.
 *
 * Caveat: the provider's stack lives at the root, so on iOS it cannot
 * present over a component `Modal`/`Drawer` that is already open. Inside
 * such a dialog, render the secondary dialog in its children (a nested
 * `ConfirmDialog`), or mount another `ModalsProvider` inside the dialog
 * content so that `useModals()` there stacks inside its native window.
 *
 * @example
 * <ModalsProvider>
 *   <App />
 * </ModalsProvider>
 */
export function ModalsProvider({ children }: ModalsProviderProps) {
  const [stack, setStack] = useState<StackEntry[]>([]);
  const counter = useRef(0);

  const nextId = useCallback((): string => {
    counter.current += 1;
    return `modal-${counter.current}`;
  }, []);

  const close = useCallback((id: string): void => {
    setStack((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const setLoading = useCallback((id: string, loading: boolean): void => {
    setStack((current) =>
      current.map((entry) =>
        entry.kind === 'confirm' && entry.id === id ? { ...entry, loading } : entry
      )
    );
  }, []);

  const closeAll = useCallback((): void => {
    setStack([]);
  }, []);

  const push = useCallback(
    (build: (id: string) => StackEntry): string => {
      const id = nextId();
      setStack((current) => [...current, build(id)]);
      return id;
    },
    [nextId]
  );

  const [shared] = useState(() => new Map<string, Promise<unknown>>());
  const presenter = useMemo<ModalsPresenter>(
    () => ({
      present: (render) => push((id) => ({ kind: 'custom', id, render })),
      close,
      shared,
    }),
    [push, close, shared]
  );

  const api = useMemo<ModalsApi>(
    () => ({
      open: (options) => push((id) => ({ kind: 'content', id, options })),
      confirm: (options) => push((id) => ({ kind: 'confirm', id, options, loading: false })),
      close,
      closeAll,
    }),
    [push, close, closeAll]
  );

  return (
    <ModalsContext.Provider value={api}>
      <ModalsPresenterContext.Provider value={presenter}>{children}</ModalsPresenterContext.Provider>
      {stack.reduceRight<ReactNode>(
        (above, entry) => (
          <OverlayLayerContext.Provider key={entry.id} value={above}>
            {entry.kind === 'content' ? (
              <StackedContentModal entry={entry} close={close} />
            ) : entry.kind === 'confirm' ? (
              <StackedConfirmModal entry={entry} close={close} setLoading={setLoading} />
            ) : (
              entry.render(() => close(entry.id))
            )}
          </OverlayLayerContext.Provider>
        ),
        null
      )}
    </ModalsContext.Provider>
  );
}
