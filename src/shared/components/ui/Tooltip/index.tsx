import { cloneElement, type ReactElement, type ReactNode, useId } from 'react';
import { type GestureResponderEvent, type KeyDownEvent, Platform, View } from 'react-native';

import { useStyles } from '@/shared/hooks';
import { renderTextChildren, textOf } from '@/shared/utils';

import { createStyles } from './styles.module';
import { useTooltipVisibility } from './useTooltipVisibility';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

type TriggerProps = {
  onLongPress?: (event: GestureResponderEvent) => void;
  onPressOut?: (event: GestureResponderEvent) => void;
  onHoverIn?: (event: unknown) => void;
  onHoverOut?: (event: unknown) => void;
  onFocus?: (event: unknown) => void;
  onBlur?: (event: unknown) => void;
  onKeyDown?: (event: KeyDownEvent) => void;
  accessibilityHint?: string;
};

/**
 * Props of {@link Tooltip}. Mirrors the web SDK `TooltipProps`.
 *
 * Platform divergences: on Android/iOS (no hover) the tooltip opens on a long
 * press of the trigger and hides 1.5 s after the finger lifts; on web it opens
 * on hover/focus after `openDelay` like the web SDK. `portal` is accepted for
 * parity but the bubble always renders in flow, absolutely positioned against
 * the trigger (a `Modal` would steal the hover that keeps it open), so an
 * ancestor with `overflow: hidden` can clip it. The bubble is centered on the
 * trigger and grows to its text up to 240 px whatever the trigger's width, like
 * the web SDK; while open the wrapper is raised with `zIndex` so later siblings
 * do not paint over it. It is not flipped or clamped at the window edge, as in
 * the web SDK. On web no `onLongPress`/`onPressOut` is injected, so holding
 * the mouse button never swallows the child's own `onPress`. Text content is
 * also exposed as the trigger's `accessibilityHint`, the native stand-in for
 * `aria-describedby`.
 */
export type TooltipProps = {
  /** Tooltip content. Plain text recommended; rich content also works. */
  content: ReactNode;
  /** Placement relative to the trigger. Default `"top"`. */
  placement?: TooltipPlacement;
  /** Single pressable element that receives the long-press/hover/focus handlers. */
  children: ReactElement;
  /** Disable the tooltip without changing the trigger. */
  disabled?: boolean;
  /** Delay (ms) before showing on hover/focus. Default `150`. */
  openDelay?: number;
  /** Accepted for parity with the web SDK; the bubble always renders in flow. */
  portal?: boolean;
};

/**
 * Lightweight tooltip: long press on native, hover/focus on web, Escape hides
 * it on web (WCAG 2.2 SC 1.4.13). Wraps a single child via `cloneElement`,
 * chaining the child's own handlers.
 *
 * @example
 * <Tooltip content="Copiar link"><Button label="Copiar" /></Tooltip>
 */
export function Tooltip({
  content,
  placement = 'top',
  children,
  disabled = false,
  openDelay = 150,
}: TooltipProps) {
  const styles = useStyles(createStyles);
  const id = useId();
  const { open, show, showNow, hide, hideLater } = useTooltipVisibility(disabled, openDelay);
  const own = (children as ReactElement<TriggerProps>).props;
  const web = Platform.OS === 'web';

  const touchHandlers: TriggerProps = web
    ? {}
    : {
        onLongPress: (event) => {
          own.onLongPress?.(event);
          showNow();
        },
        onPressOut: (event) => {
          own.onPressOut?.(event);
          if (open) hideLater();
        },
      };

  const handlers: TriggerProps = {
    ...touchHandlers,
    onHoverIn: (event) => {
      own.onHoverIn?.(event);
      show();
    },
    onHoverOut: (event) => {
      own.onHoverOut?.(event);
      hide();
    },
    onFocus: (event) => {
      own.onFocus?.(event);
      if (web) show();
    },
    onBlur: (event) => {
      own.onBlur?.(event);
      hide();
    },
    onKeyDown: (event) => {
      own.onKeyDown?.(event);
      if (open && event.nativeEvent.key === 'Escape') hide();
    },
    accessibilityHint: own.accessibilityHint ?? textOf(content),
  };

  return (
    <View style={[styles.trigger, open && styles.triggerOpen]}>
      {cloneElement(children as ReactElement<TriggerProps>, handlers)}
      {open ? (
        <View
          testID="tooltip-rail"
          pointerEvents="none"
          style={[styles.rail, styles[`rail_${placement}`]]}>
          <View nativeID={id} role="tooltip" style={styles.bubble}>
            {renderTextChildren(content, styles.text)}
          </View>
        </View>
      ) : null}
    </View>
  );
}
