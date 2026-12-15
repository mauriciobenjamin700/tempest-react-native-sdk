/** Allowed character set of a {@link PinInput}. */
export type PinInputType = 'numeric' | 'alphanumeric';

/** Visual size of a {@link PinInput}. */
export type PinInputSize = 'sm' | 'md' | 'lg';

const NUMERIC = /[0-9]/;
const ALNUM = /[A-Za-z0-9]/;

/** Result of applying a cell edit: the new joined value and the cell to focus. */
export type PinEdit = { value: string; focus: number };

/**
 * Computes the next PIN value after a cell's `TextInput` reports new text.
 *
 * React Native has no `paste` event, so paste and SMS autofill arrive as a
 * multi-character `onChangeText` on one cell. A two-character string that
 * still contains the cell's old character is a plain overwrite; anything
 * longer is distributed from this cell onward, like the web SDK's paste.
 *
 * @param cells - Current characters, one per cell (`''` when empty).
 * @param index - Cell that changed.
 * @param text - Raw text reported by the cell.
 * @param type - Allowed character set.
 * @returns The edit to apply, or `null` when the input is rejected.
 */
export function applyCellText(
  cells: readonly string[],
  index: number,
  text: string,
  type: PinInputType
): PinEdit | null {
  const length = cells.length;
  const pattern = type === 'numeric' ? NUMERIC : ALNUM;
  const next = cells.slice();

  if (text === '') {
    next[index] = '';
    return { value: next.join(''), focus: index };
  }

  let incoming = text
    .split('')
    .filter((char) => pattern.test(char))
    .join('');
  if (!incoming) return null;

  const existing = cells[index];
  if (existing && incoming.length === 2 && incoming.includes(existing)) {
    incoming = incoming.startsWith(existing)
      ? incoming.slice(1)
      : incoming.slice(0, 1);
  }

  if (incoming.length === 1) {
    next[index] = incoming;
    return { value: next.join('').slice(0, length), focus: index + 1 };
  }

  const value = (cells.slice(0, index).join('') + incoming).slice(0, length);
  return { value, focus: Math.min(length - 1, value.length) };
}
