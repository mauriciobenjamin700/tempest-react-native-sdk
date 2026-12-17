import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { createStyles } from './styles.module';

/** Props of {@link StepContent}. */
export type StepContentProps = {
  index: number;
  label: ReactNode;
  description?: ReactNode;
  completed: boolean;
  active: boolean;
};

/**
 * Dot plus label group of one `Stepper` step, shared by the read-only and the
 * pressable variants. Completed steps show a check mark, the others their
 * one-based number.
 *
 * @returns The visual content of a step.
 */
export function StepContent({
  index,
  label,
  description,
  completed,
  active,
}: StepContentProps) {
  const styles = useStyles(createStyles);

  return (
    <>
      <View
        style={[
          styles.dot,
          active && styles.dotActive,
          completed && styles.dotCompleted,
        ]}>
        <Text
          style={[
            styles.dotText,
            active && styles.dotTextActive,
            completed && styles.dotTextCompleted,
          ]}>
          {completed ? '✓' : index + 1}
        </Text>
      </View>
      <View style={styles.labelGroup}>
        {renderTextChildren(label, [
          styles.label,
          (active || completed) && styles.labelActive,
        ])}
        {description ? renderTextChildren(description, styles.description) : null}
      </View>
    </>
  );
}
