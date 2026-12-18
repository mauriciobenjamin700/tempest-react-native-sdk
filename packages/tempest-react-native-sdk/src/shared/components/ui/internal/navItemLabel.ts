import type { ReactNode } from 'react';

import { textOf } from '../../../utils/renderTextChildren';

/**
 * Combines a navigation item's label and optional badge into one accessible
 * name (e.g. `"Caixa, 3"`), or returns `undefined` when the label has no
 * plain-text representation so screen readers fall back to the item content.
 *
 * @param label - Item label node.
 * @param badge - Optional badge node.
 * @returns Combined accessible label, or `undefined`.
 */
export function navItemLabel(label: ReactNode, badge?: ReactNode): string | undefined {
  const labelText = textOf(label);
  if (labelText === undefined) return undefined;
  const badgeText = textOf(badge);
  return badgeText !== undefined ? `${labelText}, ${badgeText}` : labelText;
}
