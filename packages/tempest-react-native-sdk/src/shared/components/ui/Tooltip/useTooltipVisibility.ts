import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

/** How long a tooltip opened by a long press stays up after the finger lifts. */
export const TOOLTIP_TOUCH_HIDE_MS = 1500;

/**
 * Open/close timing of a {@link Tooltip}: a delayed `show` for hover and
 * focus, an immediate `showNow` for the long press (the hold is the delay),
 * `hide`, and `hideLater` for the finger lifting.
 *
 * One timer ref is shared by every path so a pending open can never fire after
 * a hide, the bug the web SDK fixed by moving the handle into a ref.
 *
 * @param disabled - Ignore every show while `true`.
 * @param openDelay - Delay, in ms, of the hover/focus show.
 */
export function useTooltipVisibility(disabled: boolean, openDelay: number) {
  const [open, setOpen] = useState(false);
  const [prevDisabled, setPrevDisabled] = useState(disabled);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (prevDisabled !== disabled) {
    setPrevDisabled(disabled);
    if (disabled) setOpen(false);
  }

  const clear = useCallback((): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  useEffect(() => {
    if (disabled) clear();
  }, [disabled, clear]);

  const show = (): void => {
    if (disabled) return;
    clear();
    timer.current = setTimeout(() => setOpen(true), openDelay);
  };

  const showNow = (): void => {
    if (disabled) return;
    clear();
    setOpen(true);
  };

  const hide = useCallback((): void => {
    clear();
    setOpen(false);
  }, [clear]);

  useEffect(() => {
    if (!open || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') hide();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, hide]);

  const hideLater = (): void => {
    clear();
    timer.current = setTimeout(() => setOpen(false), TOOLTIP_TOUCH_HIDE_MS);
  };

  return { open, show, showNow, hide, hideLater };
}
