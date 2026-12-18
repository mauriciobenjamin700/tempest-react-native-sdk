import { type ReactElement, type ReactNode, useId } from 'react';
import { Platform, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { cloneTrigger, type TriggerElementProps, triggerLabel } from '../internal/cloneTrigger';
import { FloatingLayer } from '../internal/FloatingLayer';
import { useAnchorRect } from '../internal/useAnchorRect';
import { useControllableState } from '../internal/useControllableState';
import { createStyles } from './styles.module';

export type PopoverPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Props of {@link Popover}. Mirrors the web SDK `PopoverProps`.
 *
 * Platform divergences: `trigger` receives `onPress` (not `onClick`) plus
 * `aria-expanded`/`aria-controls`; `className` becomes `style`; `portal` is
 * accepted for parity but the panel is always rendered in a transparent
 * `Modal`, the native way to escape parent clipping. `closeOnEsc` maps to the
 * `Modal` `onRequestClose`, i.e. Escape on web and the back button on Android.
 */
export type PopoverProps = {
  /** Trigger element. Receives `onPress`/`aria-expanded`/`aria-controls`. */
  trigger: ReactElement<TriggerElementProps>;
  /** Panel content. Text content is wrapped in a themed `Text`. */
  children: ReactNode;
  /** Preferred side; flips to the opposite one when it does not fit. Default `"bottom"`. */
  placement?: PopoverPlacement;
  /** Accepted for parity with the web SDK; the panel always floats in a `Modal`. */
  portal?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Called when the user toggles or dismisses. */
  onOpenChange?: (open: boolean) => void;
  /** Default open state for uncontrolled usage. */
  defaultOpen?: boolean;
  /** Close on Escape (web) / back button (Android). Default `true`. */
  closeOnEsc?: boolean;
  /** Close on a press outside the panel. Default `true`. */
  closeOnOutsideClick?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Gap between trigger and panel, the same 8 px the web SDK uses. */
const POPOVER_OFFSET = 8;

/**
 * Lightweight popover: a `role="dialog"` panel anchored to a trigger and
 * dismissed by an outside press, Escape (web) or back (Android).
 *
 * The trigger is measured in window coordinates whenever the panel opens (by a
 * press, `defaultOpen` or a controlled `open`), and the panel flips to the
 * opposite side when the requested one has no room, then is clamped inside the
 * window, matching the portalled web behaviour.
 *
 * @example
 * <Popover trigger={<Button label="Filtros" />}>Conteúdo</Popover>
 */
export function Popover({
  trigger,
  children,
  placement = 'bottom',
  open,
  onOpenChange,
  defaultOpen = false,
  closeOnEsc = true,
  closeOnOutsideClick = true,
  style,
  testID,
}: PopoverProps) {
  const styles = useStyles(createStyles);
  const id = useId();
  const [isOpen, setOpen] = useControllableState(open, defaultOpen, onOpenChange);
  const { ref: anchorRef, rect: anchorRect } = useAnchorRect(isOpen);

  const toggle = (): void => setOpen(!isOpen);

  return (
    <View ref={anchorRef} collapsable={false} style={styles.root}>
      {cloneTrigger(trigger, toggle, isOpen, id, 'dialog')}
      {isOpen ? (
        <FloatingLayer
          visible
          label={triggerLabel(trigger)}
          anchor={anchorRect}
          side={placement}
          offset={POPOVER_OFFSET}
          nativeID={id}
          role={Platform.OS === 'web' ? undefined : 'dialog'}
          testID={testID}
          onBackdropPress={closeOnOutsideClick ? () => setOpen(false) : undefined}
          onRequestClose={() => {
            if (closeOnEsc) {
              setOpen(false);
            }
          }}
          style={[styles.panel, style]}>
          {renderTextChildren(children, styles.text)}
        </FloatingLayer>
      ) : null}
    </View>
  );
}
