/** Side of the anchor a floating panel is placed on. */
export type AnchorSide = 'top' | 'bottom' | 'left' | 'right';

/** Alignment of the panel along the anchor edge. */
export type AnchorAlign = 'start' | 'center' | 'end';

/** A rectangle in window coordinates, as `measureInWindow` reports it. */
export type AnchorRect = { x: number; y: number; width: number; height: number };

/** A measured width and height. */
export type AnchorSize = { width: number; height: number };

/** Input of {@link computeAnchorPosition}. */
export type AnchorPositionInput = {
  anchor: AnchorRect;
  floating: AnchorSize;
  viewport: AnchorSize;
  side: AnchorSide;
  align?: AnchorAlign;
  offset?: number;
  margin?: number;
};

/** Result of {@link computeAnchorPosition}: the side actually used and the panel top/left. */
export type AnchorPosition = { side: AnchorSide; top: number; left: number };

const OPPOSITE: Record<AnchorSide, AnchorSide> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, Math.max(min, max)));
}

function room(side: AnchorSide, input: Required<AnchorPositionInput>): number {
  const { anchor, viewport, offset, margin } = input;
  switch (side) {
    case 'top':
      return anchor.y - offset - margin;
    case 'bottom':
      return viewport.height - (anchor.y + anchor.height) - offset - margin;
    case 'left':
      return anchor.x - offset - margin;
    case 'right':
      return viewport.width - (anchor.x + anchor.width) - offset - margin;
  }
}

function needed(side: AnchorSide, floating: AnchorSize): number {
  return side === 'top' || side === 'bottom' ? floating.height : floating.width;
}

function alignOn(start: number, length: number, size: number, align: AnchorAlign): number {
  if (align === 'start') {
    return start;
  }
  if (align === 'end') {
    return start + length - size;
  }
  return start + length / 2 - size / 2;
}

/**
 * Places a floating panel next to an anchor, the native counterpart of the web
 * SDK `useAnchorPosition`.
 *
 * The requested side wins when the panel fits there; otherwise it flips to the
 * opposite side when that one fits, and stays on the requested side when
 * neither does. The result is always clamped inside the viewport with
 * `margin`, so a panel opened near an edge moves in instead of overflowing.
 *
 * @param input - Anchor rect, panel size, viewport size, side, align, offset and margin.
 * @returns The side used and the panel's top/left in window coordinates.
 */
export function computeAnchorPosition(input: AnchorPositionInput): AnchorPosition {
  const full: Required<AnchorPositionInput> = { align: 'center', offset: 8, margin: 8, ...input };
  const { anchor, floating, viewport, align, offset, margin } = full;
  const flipped = OPPOSITE[full.side];
  const side =
    room(full.side, full) < needed(full.side, floating) &&
    room(flipped, full) >= needed(flipped, floating)
      ? flipped
      : full.side;

  let top: number;
  let left: number;
  if (side === 'top' || side === 'bottom') {
    top = side === 'top' ? anchor.y - offset - floating.height : anchor.y + anchor.height + offset;
    left = alignOn(anchor.x, anchor.width, floating.width, align);
  } else {
    left = side === 'left' ? anchor.x - offset - floating.width : anchor.x + anchor.width + offset;
    top = alignOn(anchor.y, anchor.height, floating.height, align);
  }

  return {
    side,
    top: clamp(top, margin, viewport.height - floating.height - margin),
    left: clamp(left, margin, viewport.width - floating.width - margin),
  };
}
