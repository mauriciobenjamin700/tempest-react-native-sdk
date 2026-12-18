/**
 * Normalizes a draft into a chip the way the web SDK `ChipInput` does: trim,
 * plus lowercase when `normalize` is on.
 *
 * @param draft - Text typed so far.
 * @param normalize - Lowercase the chip.
 * @returns The chip text, `''` when there is nothing to add.
 */
export function toChip(draft: string, normalize: boolean): string {
  const trimmed = draft.trim();
  return normalize ? trimmed.toLowerCase() : trimmed;
}

/**
 * Appends chips to a list, skipping empty ones and duplicates (the web SDK
 * dedupes a committed chip against the current value).
 *
 * @param value - Current chips.
 * @param drafts - Raw texts to commit, in order.
 * @param normalize - Lowercase each chip.
 * @returns The next list, or `value` itself when nothing was added.
 */
export function appendChips(value: string[], drafts: string[], normalize: boolean): string[] {
  let next = value;
  for (const draft of drafts) {
    const chip = toChip(draft, normalize);
    if (chip && !next.includes(chip)) {
      next = [...next, chip];
    }
  }
  return next;
}

/**
 * Splits typed (or pasted) text on the single-character commit keys, so
 * typing `,` on a phone keyboard — which fires no reliable key event on
 * Android — commits the chip, and pasting `a, b, c` adds three chips.
 *
 * @param text - New text of the input.
 * @param commitKeys - Keys that commit; only one-character keys split text.
 * @returns The segments to commit and the text left as draft.
 */
export function splitDraft(
  text: string,
  commitKeys: string[]
): { commit: string[]; rest: string } {
  const separators = commitKeys.filter((key) => key.length === 1);
  if (separators.length === 0) {
    return { commit: [], rest: text };
  }
  const parts: string[] = [];
  let current = '';
  for (const char of text) {
    if (separators.includes(char)) {
      parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  return { commit: parts, rest: current };
}
