import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from 'react-native';

const BOTTOM_SLACK = 48;

/**
 * Keeps a transcript pinned to its newest content while the reader is at the
 * bottom (48 px slack), and stops following once they scroll up — the rule
 * the web SDK applies, so a stream does not yank someone out of what they are
 * re-reading.
 */
export function useThreadFollow() {
  const scroll = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const stuckToBottom = useRef(true);
  const [atBottom, setAtBottom] = useState(true);

  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>): void => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    const next = contentSize.height - contentOffset.y - layoutMeasurement.height < BOTTOM_SLACK;
    stuckToBottom.current = next;
    setAtBottom(next);
  };

  const onContentSizeChange = (): void => {
    if (stuckToBottom.current) scroll.current?.scrollToEnd({ animated: false });
  };

  const jumpToLatest = (): void => {
    stuckToBottom.current = true;
    setAtBottom(true);
    scroll.current?.scrollToEnd({ animated: true });
  };

  return { scroll, atBottom, onScroll, onContentSizeChange, jumpToLatest };
}

/**
 * Announces the start and the end of a generation, and nothing in between:
 * reading every streamed token aloud would be unusable.
 */
export function useGenerationAnnouncements(generating: boolean, started: string, finished: string): void {
  const wasGenerating = useRef(false);
  useEffect(() => {
    if (generating) {
      AccessibilityInfo.announceForAccessibility(started);
      wasGenerating.current = true;
    } else if (wasGenerating.current) {
      AccessibilityInfo.announceForAccessibility(finished);
      wasGenerating.current = false;
    }
  }, [generating, started, finished]);
}
