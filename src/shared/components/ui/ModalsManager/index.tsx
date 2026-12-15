import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';

import { type ModalsApi, ModalsContext } from './context';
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
 * Each entry is a React Native `Modal`, so the stack needs no portal host
 * and the newest entry is presented on top on Android, iOS and web; the
 * Android back button and `Escape` on web close the top one first.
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

  const api = useMemo<ModalsApi>(
    () => ({
      open: (options) => push((id) => ({ kind: 'content', id, options })),
      confirm: (options) => push((id) => ({ kind: 'confirm', id, options })),
      close,
      closeAll,
    }),
    [push, close, closeAll]
  );

  return (
    <ModalsContext.Provider value={api}>
      {children}
      {stack.map((entry) =>
        entry.kind === 'content' ? (
          <StackedContentModal key={entry.id} entry={entry} close={close} />
        ) : (
          <StackedConfirmModal key={entry.id} entry={entry} close={close} />
        )
      )}
    </ModalsContext.Provider>
  );
}
