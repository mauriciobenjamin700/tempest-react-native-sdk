let escapeListener: ((event: { key?: string; stopPropagation?: () => void }) => void) | null = null;

/**
 * Checks whether a keyboard event is part of an active IME composition
 * (`isComposing === true` or legacy `keyCode === 229`).
 *
 * @param event - Event with a `nativeEvent` payload.
 * @returns `true` while composing.
 */
export function isComposingKey(event: { nativeEvent: object }): boolean {
  const native = event.nativeEvent as { isComposing?: unknown; keyCode?: unknown };
  return native.isComposing === true || native.keyCode === 229;
}

/**
 * Registers a single capture-phase `keyup` listener on `window` that swallows
 * the next `Escape` keyup (so an enclosing `Modal` does not also close) and
 * removes itself right after. No-op when `window.addEventListener` is absent.
 */
export function swallowEscapeKeyUp(): void {
  const win = (globalThis as {
    window?: {
      addEventListener?: (
        type: string,
        listener: (event: { key?: string; stopPropagation?: () => void }) => void,
        capture?: boolean
      ) => void;
      removeEventListener?: (
        type: string,
        listener: (event: { key?: string; stopPropagation?: () => void }) => void,
        capture?: boolean
      ) => void;
    };
  }).window;

  if (!win?.addEventListener || escapeListener) {
    return;
  }

  const listener = (event: { key?: string; stopPropagation?: () => void }): void => {
    if (event.key !== 'Escape') {
      return;
    }
    event.stopPropagation?.();
    win.removeEventListener?.('keyup', listener, true);
    escapeListener = null;
  };

  escapeListener = listener;
  win.addEventListener('keyup', listener, true);
}
