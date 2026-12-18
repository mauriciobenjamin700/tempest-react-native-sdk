import { Fragment, type ReactNode } from 'react';
import { Platform, Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { textOf } from '../../../utils/renderTextChildren';

import { useViewportBreakpoint } from '../internal/breakpoints';
import { StepContent } from './StepContent';
import { createStyles } from './styles.module';

/** One entry of a {@link Stepper}. Same shape as the web SDK `StepItem`. */
export type StepItem = {
  /** Step label; text is wrapped in a `Text`, elements render as they are. */
  label: ReactNode;
  /** Secondary line under the label — a hint, or "optional". */
  description?: ReactNode;
};

/**
 * Props of {@link Stepper}. Mirrors the web SDK `StepperProps`.
 *
 * Platform divergences: `className` becomes `style`. The `<ol>`/`<li>` list
 * semantics become `role="list"`/`"listitem"`; the active step exposes
 * `aria-current="step"` on web and `accessibilityState.selected` on native.
 * Below 640 dp (`sm`), a horizontal `Stepper` switches to vertical layout so
 * labels do not squeeze into narrow columns.
 */
export type StepperProps = {
  steps: StepItem[];
  /** Index of the currently active step (0-based). */
  current: number;
  orientation?: 'horizontal' | 'vertical';
  /**
   * Makes each step activatable. Without it the steps are a read-only
   * indicator, which is the right default — in a gated flow, jumping ahead
   * would skip the gates.
   */
  onStepClick?: (index: number) => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Accessible name of a step: the label and the description joined, so a
 * pressable step (one accessibility element, children hidden) still
 * announces hints such as Wizard's "(opcional)". `undefined` when either
 * part is an element without readable text, letting the platform read the
 * rendered children instead.
 *
 * @param step - Step to name.
 * @returns The joined label, or `undefined`.
 */
function stepAccessibilityLabel(step: StepItem): string | undefined {
  const label = textOf(step.label);
  if (step.description == null || step.description === '') return label;
  const description = textOf(step.description);
  return label && description ? `${label}, ${description}` : undefined;
}

/**
 * Linear progress indicator for multi-step flows. Steps before `current`
 * render as completed; the step at `current` is active; later steps are
 * upcoming.
 *
 * @example
 * <Stepper steps={[{ label: 'Dados' }, { label: 'Revisão' }]} current={1} />
 */
export function Stepper({
  steps,
  current,
  orientation = 'horizontal',
  onStepClick,
  style,
}: StepperProps) {
  const styles = useStyles(createStyles);
  const { below } = useViewportBreakpoint();
  const horizontal = orientation === 'horizontal' && !below('sm');
  const isWeb = Platform.OS === 'web';

  return (
    <View role="list" style={[horizontal ? styles.horizontal : styles.vertical, style]}>
      {steps.map((step, index) => {
        const completed = index < current;
        const active = index === current;
        const content = (
          <StepContent
            index={index}
            label={step.label}
            description={step.description}
            completed={completed}
            active={active}
          />
        );
        const stepStyle = [styles.step, horizontal && styles.stepHorizontal];
        const label = stepAccessibilityLabel(step);
        const currentAria: Record<string, string> =
          isWeb && active ? { 'aria-current': 'step' } : {};
        return (
          <Fragment key={index}>
            {onStepClick ? (
              <View role="listitem" style={horizontal && styles.stepHorizontal}>
                <Pressable
                  {...currentAria}
                  role="button"
                  hitSlop={{ top: 8, bottom: 8 }}
                  accessibilityLabel={label}
                  accessibilityState={{ selected: active }}
                  onPress={() => onStepClick(index)}
                  style={({ pressed }) => [stepStyle, pressed && styles.pressed]}>
                  {content}
                </Pressable>
              </View>
            ) : (
              <View
                {...currentAria}
                role="listitem"
                accessible={Boolean(label)}
                accessibilityLabel={label}
                accessibilityState={{ selected: active }}
                style={stepStyle}>
                {content}
              </View>
            )}
            {index < steps.length - 1 ? (
              <View
                aria-hidden
                style={[
                  horizontal ? styles.connectorHorizontal : styles.connectorVertical,
                  completed && styles.connectorCompleted,
                ]}
              />
            ) : null}
          </Fragment>
        );
      })}
    </View>
  );
}
