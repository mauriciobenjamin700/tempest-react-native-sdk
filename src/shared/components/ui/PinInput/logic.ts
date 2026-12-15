/** Allowed character set of a {@link PinInput}. */
export type PinInputType = 'numeric' | 'alphanumeric';

/** Visual size of a {@link PinInput}. */
export type PinInputSize = 'sm' | 'md' | 'lg';

const NUMERIC = /[0-9]/;
const ALNUM = /[A-Za-z0-9]/;

/** Result of applying a cell edit: the new joined value and the cell to focus. */
export type PinEdit = { value: string; focus: number };

/** Selection of a cell's `TextInput`, as reported by `onSelectionChange`. */
export type CellSelection = { start: number; end: number };

/**
 * Extracts the characters the user just inserted into a cell, removing the
 * cell's previous text.
 *
 * With a `selection` that fits the previous text (the cell's last known
 * selection before the edit), the text before and after it is stripped
 * exactly — a paste over the whole selected cell keeps every pasted
 * character, even one equal to the old character. Without one (or when it
 * does not match the new text), the old text is stripped from whichever end
 * it sits on, which is what React Native reports for a caret edit.
 *
 * @param existing - Previous text of the cell.
 * @param text - Raw text reported by the cell.
 * @param selection - Last known selection of the cell, if any.
 * @returns The inserted text.
 */
function insertedText(
  existing: string,
  text: string,
  selection?: CellSelection
): string {
  if (!existing) return text;
  if (
    selection &&
    selection.start >= 0 &&
    selection.start <= selection.end &&
    selection.end <= existing.length
  ) {
    const before = existing.slice(0, selection.start);
    const after = existing.slice(selection.end);
    if (
      text.length >= before.length + after.length &&
      text.startsWith(before) &&
      text.endsWith(after)
    ) {
      return text.slice(before.length, text.length - after.length);
    }
  }
  if (text.length > existing.length) {
    if (text.startsWith(existing)) return text.slice(existing.length);
    if (text.endsWith(existing)) return text.slice(0, -existing.length);
  }
  return text;
}

/**
 * Computes the next PIN value after a cell's `TextInput` reports new text.
 *
 * React Native has no `paste` event, so paste and SMS autofill arrive as a
 * multi-character `onChangeText` on one cell. The cell's previous character
 * is removed first (see {@link insertedText}); then one valid character is a
 * keystroke that fills this cell, and two or more are a paste that replaces
 * the whole value, exactly like the web SDK's `onPaste` (`update(text)`).
 *
 * A two-character paste into a filled cell whose first or last character
 * equals the old one is only told apart from a keystroke through
 * `selection`: without it, it reads as typing next to the old character.
 *
 * @param cells - Current characters, one per cell (`''` when empty).
 * @param index - Cell that changed.
 * @param text - Raw text reported by the cell.
 * @param type - Allowed character set.
 * @param selection - Last known selection of the cell before the edit.
 * @returns The edit to apply, or `null` when the input is rejected.
 */
export function applyCellText(
  cells: readonly string[],
  index: number,
  text: string,
  type: PinInputType,
  selection?: CellSelection
): PinEdit | null {
  const length = cells.length;
  const pattern = type === 'numeric' ? NUMERIC : ALNUM;
  const next = cells.slice();

  if (text === '') {
    next[index] = '';
    return { value: next.join(''), focus: index };
  }

  const incoming = insertedText(cells[index], text, selection)
    .split('')
    .filter((char) => pattern.test(char))
    .join('');
  if (!incoming) return null;

  if (incoming.length === 1) {
    next[index] = incoming;
    return { value: next.join('').slice(0, length), focus: index + 1 };
  }

  const value = incoming.slice(0, length);
  return { value, focus: Math.min(length - 1, value.length) };
}
