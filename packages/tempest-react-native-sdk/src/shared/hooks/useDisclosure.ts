import { useCallback, useMemo, useState } from 'react';

/** Handlers returned by {@link useDisclosure}. */
export interface DisclosureHandlers {
  open: () => void;
  close: () => void;
  toggle: () => void;
}

/**
 * Open/closed state with referentially stable `open` / `close` / `toggle`
 * handlers, for modals, sheets, drawers and popovers.
 *
 * Same API as the web SDK's `useDisclosure`.
 *
 * @param initial Initial opened state, `false` by default.
 * @returns Tuple `[opened, handlers]`.
 */
export function useDisclosure(initial = false): [boolean, DisclosureHandlers] {
  const [opened, setOpened] = useState(initial);

  const open = useCallback(() => setOpened(true), []);
  const close = useCallback(() => setOpened(false), []);
  const toggle = useCallback(() => setOpened((current) => !current), []);

  const handlers = useMemo<DisclosureHandlers>(
    () => ({ open, close, toggle }),
    [open, close, toggle]
  );

  return [opened, handlers];
}
