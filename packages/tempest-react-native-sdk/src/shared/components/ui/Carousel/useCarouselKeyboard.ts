import type { KeyDownEvent } from 'react-native';

type WebKeyPayload = {
  key?: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
};

type WebTarget = {
  tagName?: string;
  isContentEditable?: boolean;
};

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/**
 * Returns an `onKeyDown` handler for the web `Carousel` region that steps
 * slides with `ArrowLeft`/`ArrowRight`, ignoring modified, already-handled,
 * or editable-target events.
 *
 * @param onPrev - Move to the previous slide.
 * @param onNext - Move to the next slide.
 * @returns KeyDown handler.
 */
export function useCarouselKeyboard(
  onPrev: () => void,
  onNext: () => void
): (event: KeyDownEvent) => void {
  return (event: KeyDownEvent): void => {
    if (event.defaultPrevented) return;
    const native = event.nativeEvent as WebKeyPayload;
    if (native.altKey || native.ctrlKey || native.metaKey || native.shiftKey) {
      return;
    }
    const target = event.target as WebTarget | null | undefined;
    const tag = target?.tagName?.toUpperCase();
    if ((tag && EDITABLE_TAGS.has(tag)) || target?.isContentEditable) {
      return;
    }
    if (native.key === 'ArrowRight') {
      event.preventDefault();
      onNext();
    } else if (native.key === 'ArrowLeft') {
      event.preventDefault();
      onPrev();
    }
  };
}
