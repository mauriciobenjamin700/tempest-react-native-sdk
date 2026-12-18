import { useState } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

import { isComposingKey } from '../internal/picker/webKeys';
import { appendChips, splitDraft } from './chipDraft';

/** Inputs of {@link useChipDraft}. */
export type UseChipDraftOptions = {
  value: string[];
  onChange: (next: string[]) => void;
  commitKeys: string[];
  normalize: boolean;
  web: boolean;
};

/** Draft state and keyboard handlers of {@link ChipInput}. */
export type ChipDraftState = {
  draft: string;
  focused: boolean;
  setFocused: (focused: boolean) => void;
  handleChangeText: (text: string) => void;
  handleKeyPress: (event: TextInputKeyPressEvent) => void;
  handleSubmitEditing: () => void;
  handleBlur: () => void;
};

/**
 * Manages the uncommitted text draft and keyboard interactions for `ChipInput`:
 * ignores IME composition keys, lets empty `Tab` and `Shift+Tab` move focus on
 * web (while `blur` commits any pending draft), and removes the last chip on
 * `Backspace` when the draft is empty.
 *
 * @param options - {@link UseChipDraftOptions}.
 * @returns {@link ChipDraftState}.
 */
export function useChipDraft({
  value,
  onChange,
  commitKeys,
  normalize,
  web,
}: UseChipDraftOptions): ChipDraftState {
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);

  function commit(drafts: string[], rest = ''): void {
    const next = appendChips(value, drafts, normalize);
    if (next !== value) {
      onChange(next);
    }
    setDraft(rest);
  }

  function handleChangeText(text: string): void {
    const { commit: parts, rest } = splitDraft(text, commitKeys);
    if (parts.length > 0) {
      commit(parts, rest);
    } else {
      setDraft(text);
    }
  }

  function handleKeyPress(event: TextInputKeyPressEvent): void {
    if (isComposingKey(event)) {
      return;
    }
    const { key, shiftKey } = event.nativeEvent as { key: string; shiftKey?: boolean };
    if (web && key.length > 1 && commitKeys.includes(key)) {
      if (key === 'Tab' && (shiftKey || draft.trim() === '')) {
        return;
      }
      event.preventDefault();
      commit([draft]);
    } else if (key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  function handleSubmitEditing(): void {
    if (commitKeys.includes('Enter')) {
      commit([draft]);
    }
  }

  function handleBlur(): void {
    setFocused(false);
    commit([draft]);
  }

  return {
    draft,
    focused,
    setFocused,
    handleChangeText,
    handleKeyPress,
    handleSubmitEditing,
    handleBlur,
  };
}
