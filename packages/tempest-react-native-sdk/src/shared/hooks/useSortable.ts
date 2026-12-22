import { useCallback, useRef, useState } from 'react';
import type {
  AccessibilityActionEvent,
  AccessibilityActionInfo,
  GestureResponderEvent,
  LayoutChangeEvent,
} from 'react-native';

import { useOptionalI18n } from '../../services/i18n/i18nContext';
import { SORTABLE_MESSAGES } from '../../services/i18n/messages/sortable';
import { type TempestLocale, useTempestText } from '../../services/i18n/useTempestText';

import { hitTestFrames, type SortableFrame } from './sortableGeometry';
import { useLatestRef } from './useLatestRef';

/** Where a dragged item would land if dropped now. */
export interface SortableDropTarget {
  /** Index the item started at, within its own group. */
  from: number;
  /** Index it would move to, within the destination group. */
  to: number;
  /** Group the item started in; `undefined` for a single list. */
  fromGroup?: string;
  /** Destination group. */
  toGroup?: string;
}

/**
 * Props to spread on each sortable item (a `View`). Spread them last, or
 * merge `ref` yourself: the `ref` drops the item's frame when it unmounts.
 */
export interface SortableItemProps {
  ref: (node: unknown) => void;
  onLayout: (event: LayoutChangeEvent) => void;
  onStartShouldSetResponder: () => boolean;
  onResponderTerminationRequest: () => boolean;
  onResponderGrant: (event: GestureResponderEvent) => void;
  onResponderMove: (event: GestureResponderEvent) => void;
  onResponderRelease: () => void;
  onResponderTerminate: () => void;
  accessible: true;
  accessibilityRole: 'adjustable';
  accessibilityHint: string;
  accessibilityState: { selected: boolean; disabled: boolean };
  accessibilityActions: AccessibilityActionInfo[];
  onAccessibilityAction: (event: AccessibilityActionEvent) => void;
}

/** Options for {@link useSortable}. */
export interface UseSortableOptions {
  /** How many items the sortable holds (total across groups). A change cancels a drag. */
  itemCount: number;
  /** Called once per committed move, never mid-drag. */
  onReorder: (target: SortableDropTarget) => void;
  /** Blocks all interaction. */
  disabled?: boolean;
  /**
   * Hint read by the screen reader on each item; wins over the catalog.
   * Default: `tempest.sortable.roleDescription` in the `locale` option or the
   * `I18nProvider` language; with neither, English (`"Sortable item"`), as
   * in the web SDK.
   */
  roleDescription?: string;
  /** Language of the default hint. Native addition. */
  locale?: TempestLocale;
}

/** Value returned by {@link useSortable}. */
export interface UseSortableResult {
  activeIndex: number | null;
  overIndex: number | null;
  activeGroup?: string;
  overGroup?: string;
  getItemProps: (index: number, group?: string) => SortableItemProps;
  getEmptyGroupProps: (group: string) => {
    ref: (node: unknown) => void;
    onLayout: (event: LayoutChangeEvent) => void;
  };
  getListProps: () => { accessibilityRole: 'list' };
  cancel: () => void;
  /** Accepted for API parity with the web SDK; hit-testing uses `onLayout` frames. */
  setContainer: (node: unknown) => void;
}

interface DragState {
  activeIndex: number;
  overIndex: number;
  activeGroup?: string;
  overGroup?: string;
  itemCount: number;
}

interface Gesture {
  startX: number;
  startY: number;
  originX: number;
  originY: number;
}

interface Measurable {
  measure: (
    callback: (x: number, y: number, width: number, height: number, pageX: number, pageY: number) => void
  ) => void;
}

const ACTIONS: AccessibilityActionInfo[] = [
  { name: 'activate' },
  { name: 'increment' },
  { name: 'decrement' },
  { name: 'escape' },
];

const frameKey = (index: number, group?: string) => `i:${group ?? ''}:${index}`;

/**
 * Drag-to-reorder for a list, with an accessibility path of equal standing.
 *
 * Native port of the web SDK's `useSortable`, same options and result names.
 * Platform divergences:
 *
 * - **Pointer path:** the gesture responder system replaces pointer events.
 *   Hit-testing reads each item's `onLayout` frame, which is relative to its
 *   parent, so items (and `getEmptyGroupProps` areas) must be children of one
 *   container sharing a coordinate space. Items claim the responder on touch
 *   and refuse termination mid-drag, so inside a `ScrollView` a press on an
 *   item drags instead of scrolling.
 * - **Keyboard path → accessibility actions:** each item is `adjustable`.
 *   `activate` picks up / drops, `increment` / `decrement` (VoiceOver swipe
 *   up/down, TalkBack volume/adjust) move the drop target while picked up or
 *   move the item one step immediately otherwise, and `escape` cancels.
 * - **Touch offset:** `locationX`/`locationY` are relative to the touched
 *   descendant, not the item, so on grant the item is measured
 *   (`currentTarget.measure`) and the offset is taken from page coordinates.
 *   Until that answers (or where `measure` is missing), `location*` is used.
 * - **Frame lifetime:** item and empty-area props carry a `ref` (stable per
 *   index/group) that drops their frame when the view unmounts, so a row
 *   that moved to another group, or an empty area that filled up, can no
 *   longer be hit by the next drag.
 * - `setContainer` is a no-op kept for parity; `Escape` from a hardware
 *   keyboard is not listened to (call `cancel()`).
 *
 * The hook never mutates your data: `onReorder` fires once per committed move
 * (apply it with `moveItem`). A change in `itemCount` cancels an in-flight
 * drag, since its indices are no longer valid.
 *
 * @param options See {@link UseSortableOptions}.
 * @returns Drag state and prop getters.
 */
export function useSortable(options: UseSortableOptions): UseSortableResult {
  const { itemCount, onReorder, disabled = false, locale } = options;
  const hasProvider = useOptionalI18n() !== null;
  const text = useTempestText(SORTABLE_MESSAGES, locale ?? (hasProvider ? undefined : 'en'));
  const roleDescription = options.roleDescription ?? text.t('tempest.sortable.roleDescription');

  const [drag, setDragState] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const framesRef = useRef(new Map<string, SortableFrame>());
  const frameRefs = useRef(new Map<string, (node: unknown) => void>());
  const onReorderRef = useLatestRef(onReorder);
  const itemCountRef = useLatestRef(itemCount);

  const live = drag && drag.itemCount === itemCount ? drag : null;

  const setDrag = useCallback((next: DragState | null) => {
    dragRef.current = next;
    setDragState(next);
  }, []);

  const current = useCallback((): DragState | null => {
    const value = dragRef.current;
    return value && value.itemCount === itemCountRef.current ? value : null;
  }, [itemCountRef]);

  const reset = useCallback(() => {
    gestureRef.current = null;
    setDrag(null);
  }, [setDrag]);

  const commit = useCallback(
    (value: DragState) => {
      const { activeIndex: from, overIndex: to, activeGroup, overGroup } = value;
      if (from !== to || activeGroup !== overGroup) {
        onReorderRef.current({ from, to, fromGroup: activeGroup, toGroup: overGroup });
      }
      reset();
    },
    [onReorderRef, reset]
  );

  const frameRef = useCallback((key: string): ((node: unknown) => void) => {
    let callback = frameRefs.current.get(key);
    if (!callback) {
      callback = (node: unknown) => {
        if (node === null) framesRef.current.delete(key);
      };
      frameRefs.current.set(key, callback);
    }
    return callback;
  }, []);

  const pickUp = useCallback(
    (index: number, group?: string) =>
      setDrag({
        activeIndex: index,
        overIndex: index,
        activeGroup: group,
        overGroup: group,
        itemCount: itemCountRef.current,
      }),
    [itemCountRef, setDrag]
  );

  const step = useCallback(
    (index: number, group: string | undefined, delta: number) => {
      const clampIndex = (value: number) => Math.max(0, Math.min(value, itemCountRef.current - 1));
      const value = current();
      if (value) {
        setDrag({ ...value, overIndex: clampIndex(value.overIndex + delta) });
        return;
      }
      const to = clampIndex(index + delta);
      if (to !== index) onReorderRef.current({ from: index, to, fromGroup: group, toGroup: group });
    },
    [current, itemCountRef, onReorderRef, setDrag]
  );

  const getItemProps = useCallback(
    (index: number, group?: string): SortableItemProps => ({
      ref: frameRef(frameKey(index, group)),
      onLayout: (event) => {
        framesRef.current.set(frameKey(index, group), { ...event.nativeEvent.layout, index, group });
      },
      onStartShouldSetResponder: () => !disabled,
      onResponderTerminationRequest: () => false,
      onResponderGrant: (event) => {
        if (disabled) return;
        const { pageX, pageY, locationX, locationY } = event.nativeEvent;
        const frame = framesRef.current.get(frameKey(index, group));
        const gesture: Gesture | null = frame
          ? { startX: pageX, startY: pageY, originX: frame.x + locationX, originY: frame.y + locationY }
          : null;
        gestureRef.current = gesture;
        const target = event.currentTarget as unknown as Measurable | null | undefined;
        if (gesture && frame && typeof target?.measure === 'function') {
          target.measure((_x, _y, _width, _height, itemPageX, itemPageY) => {
            if (gestureRef.current !== gesture) return;
            if (!Number.isFinite(itemPageX) || !Number.isFinite(itemPageY)) return;
            gesture.originX = frame.x + pageX - itemPageX;
            gesture.originY = frame.y + pageY - itemPageY;
          });
        }
        pickUp(index, group);
      },
      onResponderMove: (event) => {
        const value = current();
        const gesture = gestureRef.current;
        if (!value || !gesture) return;
        const x = gesture.originX + event.nativeEvent.pageX - gesture.startX;
        const y = gesture.originY + event.nativeEvent.pageY - gesture.startY;
        const hit = hitTestFrames([...framesRef.current.values()], x, y);
        if (!hit || (hit.index === value.overIndex && hit.group === value.overGroup)) return;
        setDrag({ ...value, overIndex: hit.index, overGroup: hit.group });
      },
      onResponderRelease: () => {
        const value = current();
        if (value) commit(value);
        else reset();
      },
      onResponderTerminate: reset,
      accessible: true,
      accessibilityRole: 'adjustable',
      accessibilityHint: roleDescription,
      accessibilityState: {
        selected: live?.activeIndex === index && live?.activeGroup === group,
        disabled,
      },
      accessibilityActions: ACTIONS,
      onAccessibilityAction: (event) => {
        if (disabled) return;
        const action = event.nativeEvent.actionName;
        const value = current();
        if (action === 'activate') {
          if (value) commit(value);
          else pickUp(index, group);
        } else if (action === 'increment') {
          step(index, group, 1);
        } else if (action === 'decrement') {
          step(index, group, -1);
        } else if (action === 'escape' && value) {
          reset();
        }
      },
    }),
    [commit, current, disabled, frameRef, live, pickUp, reset, roleDescription, setDrag, step]
  );

  const getEmptyGroupProps = useCallback(
    (group: string) => ({
      ref: frameRef(`e:${group}`),
      onLayout: (event: LayoutChangeEvent) => {
        framesRef.current.set(`e:${group}`, {
          ...event.nativeEvent.layout,
          index: 0,
          group,
          empty: true,
        });
      },
    }),
    [frameRef]
  );

  const getListProps = useCallback(() => ({ accessibilityRole: 'list' as const }), []);
  const setContainer = useCallback(() => undefined, []);

  return {
    activeIndex: live?.activeIndex ?? null,
    overIndex: live?.overIndex ?? null,
    activeGroup: live?.activeGroup,
    overGroup: live?.overGroup,
    getItemProps,
    getEmptyGroupProps,
    getListProps,
    cancel: reset,
    setContainer,
  };
}
