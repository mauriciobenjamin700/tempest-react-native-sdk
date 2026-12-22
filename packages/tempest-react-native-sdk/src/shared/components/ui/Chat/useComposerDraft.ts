import {
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type Dispatch,
  type Ref,
  type RefObject,
  type SetStateAction,
} from 'react';
import type { TextInput, TextInputKeyPressEvent } from 'react-native';

/** Imperative handle shared by the chat composers. */
export interface ComposerDraftHandle {
  focus: () => void;
  setValue: (text: string) => void;
  getValue: () => string;
}

type WebKeyEvent = {
  shiftKey?: boolean;
  preventDefault?: () => void;
  nativeEvent: { key: string; isComposing?: boolean; keyCode?: number };
};

/** State and handlers `useComposerDraft` hands to the composer. */
export interface ComposerDraft {
  input: RefObject<ComponentRef<typeof TextInput> | null>;
  value: string;
  setValue: Dispatch<SetStateAction<string>>;
  busy: boolean;
  submit: () => Promise<void>;
  onWebKeyPress: (event: TextInputKeyPressEvent) => void;
}

/**
 * Sends `text` through `onSend` and routes a rejection (or a synchronous
 * throw) to `onError` instead of re-throwing, so a fire-and-forget caller never
 * leaves an unhandled rejection behind. The single send path shared by the
 * composer field and the one-tap entry points (suggestions).
 *
 * @param onSend - The app's send handler.
 * @param text - The text to send.
 * @param onError - Receives the failure; when absent the failure is dropped.
 * @returns `true` when `onSend` resolved, `false` when it failed.
 */
export async function sendDraft(
  onSend: (text: string) => void | Promise<void>,
  text: string,
  onError?: (error: unknown) => void
): Promise<boolean> {
  try {
    await onSend(text);
    return true;
  } catch (error) {
    onError?.(error);
    return false;
  }
}

/**
 * Draft state, imperative handle and submit logic of a chat composer.
 *
 * The draft clears only when `onSend` resolves; a rejection keeps it and goes
 * to `onError` (never re-thrown). `onWebKeyPress` implements the web contract
 * (`Enter` sends, `Shift+Enter` breaks the line, IME composition ignored); it
 * is wired only on web because native keyboards have no `Shift+Enter`.
 */
export function useComposerDraft({
  ref,
  onSend,
  onError,
  blocked,
  onEscape,
}: {
  ref?: Ref<ComposerDraftHandle>;
  onSend: (text: string) => void | Promise<void>;
  onError?: (error: unknown) => void;
  blocked: boolean;
  onEscape?: () => void;
}): ComposerDraft {
  const input = useRef<ComponentRef<typeof TextInput> | null>(null);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);

  useImperativeHandle(ref, () => ({
    focus: () => input.current?.focus(),
    setValue: (text: string) => {
      setValue(text);
      input.current?.focus();
    },
    getValue: () => value,
  }));

  const submit = async (): Promise<void> => {
    const text = value.trim();
    if (!text || busy || blocked) return;
    setBusy(true);
    try {
      if (await sendDraft(onSend, text, onError)) setValue('');
    } finally {
      setBusy(false);
    }
  };

  const onWebKeyPress = (event: TextInputKeyPressEvent): void => {
    const keyEvent = event as unknown as WebKeyEvent;
    const { key, isComposing, keyCode } = keyEvent.nativeEvent;
    if (key === 'Escape' && onEscape) {
      keyEvent.preventDefault?.();
      onEscape();
      return;
    }
    if (key !== 'Enter' || keyEvent.shiftKey || isComposing || keyCode === 229) return;
    keyEvent.preventDefault?.();
    void submit();
  };

  return { input, value, setValue, busy, submit, onWebKeyPress };
}
