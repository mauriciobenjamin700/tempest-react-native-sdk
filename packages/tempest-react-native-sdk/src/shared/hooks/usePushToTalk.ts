import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState, Platform } from 'react-native';

/** A key offered for push-to-talk, with the label a settings screen shows. */
export interface PushToTalkKey {
  /** `KeyboardEvent.code`, layout-independent. */
  code: string;
  /** What to show a person. */
  label: string;
}

/** The keys worth offering for push-to-talk (web / hardware keyboards). */
export const PUSH_TO_TALK_KEYS: readonly PushToTalkKey[] = [
  { code: 'Space', label: 'Espaço' },
  { code: 'ControlLeft', label: 'Ctrl esquerdo' },
  { code: 'AltLeft', label: 'Alt esquerdo' },
  { code: 'ShiftLeft', label: 'Shift esquerdo' },
  { code: 'Backquote', label: 'Crase (`)' },
];

/** The key used when the caller does not choose one. */
export const DEFAULT_PUSH_TO_TALK_KEY = 'Space';

/**
 * The label to show for a `KeyboardEvent.code`.
 *
 * @param code The bound key's code.
 * @returns Its label, or the code itself for a key the list does not name.
 */
export function pushToTalkKeyLabel(code: string): string {
  return PUSH_TO_TALK_KEYS.find((key) => key.code === code)?.label ?? code;
}

/** Options for {@link usePushToTalk}. Same shape as the web SDK's. */
export interface UsePushToTalkOptions {
  /** `KeyboardEvent.code` to hold (web). {@link DEFAULT_PUSH_TO_TALK_KEY} by default. */
  code?: string;
  /** Called once when the key (or the talk button) goes down. */
  onDown: () => void;
  /** Called on release, when the app loses focus/goes to background, or on unmount. */
  onUp: () => void;
  /** Whether the binding is live. Turning it off releases first. `true` by default. */
  enabled?: boolean;
}

/** Press props returned by {@link usePushToTalk} for a talk button. */
export interface PushToTalkPressHandlers {
  onPressIn: () => void;
  onPressOut: () => void;
}

function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element || typeof element.tagName !== 'string') return false;
  if (element.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName);
}

/**
 * Hold to transmit; release to go silent again.
 *
 * On the web it is the web SDK's keyboard binding: `keydown`/`keyup` on the
 * bound `code`, auto-repeat ignored, text fields left alone on the way down,
 * and `blur` releasing. Android and iOS have no global keyboard events, so
 * the hook **returns press handlers** for a talk button
 * (`<Pressable {...usePushToTalk(options)}>`), which also work on the web;
 * the app going to the background releases, the native counterpart of
 * `blur`. Unmounting and disabling release too, so `onUp` never goes
 * missing. The callbacks are read through a commit-time ref, so inline
 * arrows do not re-subscribe.
 *
 * The return value is an addition over the web SDK, which returns `void`.
 *
 * @param options See {@link UsePushToTalkOptions}.
 * @returns `onPressIn` / `onPressOut` for a talk button.
 */
export function usePushToTalk({
  code = DEFAULT_PUSH_TO_TALK_KEY,
  onDown,
  onUp,
  enabled = true,
}: UsePushToTalkOptions): PushToTalkPressHandlers {
  const callbacks = useRef({ onDown, onUp });
  const heldRef = useRef(false);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    callbacks.current = { onDown, onUp };
    enabledRef.current = enabled;
  });

  const press = useCallback(() => {
    if (!enabledRef.current || heldRef.current) return;
    heldRef.current = true;
    callbacks.current.onDown();
  }, []);

  const release = useCallback(() => {
    if (!heldRef.current) return;
    heldRef.current = false;
    callbacks.current.onUp();
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') release();
    });
    const web = Platform.OS === 'web' && typeof window !== 'undefined' ? window : null;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== code || event.repeat) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      press();
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== code || !heldRef.current) return;
      event.preventDefault();
      release();
    };

    web?.addEventListener('keydown', handleKeyDown);
    web?.addEventListener('keyup', handleKeyUp);
    web?.addEventListener('blur', release);
    return () => {
      appState.remove();
      web?.removeEventListener('keydown', handleKeyDown);
      web?.removeEventListener('keyup', handleKeyUp);
      web?.removeEventListener('blur', release);
      release();
    };
  }, [code, enabled, press, release]);

  return useMemo(() => ({ onPressIn: press, onPressOut: release }), [press, release]);
}
