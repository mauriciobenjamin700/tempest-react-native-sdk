import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { PUSH_TO_TALK_MESSAGES } from '../../services/i18n/messages/pushToTalk';
import { DEFAULT_TEMPEST_LOCALE, type TempestLocale, tableLocaleOf } from '../../services/i18n/tempestLocale';

/** A key offered for push-to-talk, with the label a settings screen shows. */
export interface PushToTalkKey {
  /** `KeyboardEvent.code`, layout-independent. */
  code: string;
  /** What to show a person. */
  label: string;
}

const PUSH_TO_TALK_CODES = ['Space', 'ControlLeft', 'AltLeft', 'ShiftLeft', 'Backquote'] as const;

type PushToTalkMessageKey = keyof (typeof PUSH_TO_TALK_MESSAGES)['en'];

/**
 * The keys worth offering for push-to-talk, labelled in one language from the
 * SDK's built-in `tempest.pushToTalk.*` sentences (English for `en`/`en-*`,
 * pt-BR otherwise). Native addition: the web SDK only ships the pt-BR list.
 *
 * @param locale Any BCP 47 tag. Default `'pt-BR'`.
 * @returns The keys with their labels.
 */
export function pushToTalkKeys(locale: TempestLocale = DEFAULT_TEMPEST_LOCALE): readonly PushToTalkKey[] {
  const table = PUSH_TO_TALK_MESSAGES[tableLocaleOf(locale)];
  return PUSH_TO_TALK_CODES.map((code) => ({
    code,
    label: table[`tempest.pushToTalk.${code[0].toLowerCase()}${code.slice(1)}` as PushToTalkMessageKey],
  }));
}

/** The keys worth offering for push-to-talk (web / hardware keyboards), labelled in pt-BR. */
export const PUSH_TO_TALK_KEYS: readonly PushToTalkKey[] = pushToTalkKeys();

/** The key used when the caller does not choose one. */
export const DEFAULT_PUSH_TO_TALK_KEY = 'Space';

/**
 * The label to show for a `KeyboardEvent.code`.
 *
 * @param code The bound key's code.
 * @param locale Language of the label (see {@link pushToTalkKeys}). Default `'pt-BR'`.
 * @returns Its label, or the code itself for a key the list does not name.
 */
export function pushToTalkKeyLabel(code: string, locale?: TempestLocale): string {
  const keys = locale === undefined ? PUSH_TO_TALK_KEYS : pushToTalkKeys(locale);
  return keys.find((key) => key.code === code)?.label ?? code;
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
