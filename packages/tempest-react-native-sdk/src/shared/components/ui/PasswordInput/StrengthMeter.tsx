import { View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { ThemedText } from '../ThemedText';
import type { PasswordStrength } from './strength';
import { createStyles } from './styles.module';

/** Props for {@link StrengthMeter}. */
export type StrengthMeterProps = {
  /** Current strength score. */
  strength: PasswordStrength;
  /** Five labels, one per strength level. */
  labels: readonly string[];
};

/**
 * Bar + label showing a password strength level. Exposed to screen readers as
 * a `progressbar` whose value is the score out of 4 and whose text is the label.
 *
 * @param props - {@link StrengthMeterProps}.
 * @returns The meter.
 */
export function StrengthMeter({ strength, labels }: StrengthMeterProps) {
  const styles = useStyles(createStyles);
  const label = labels[strength];

  return (
    <View
      testID="password-strength"
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 4, now: strength, text: label }}
      style={styles.strength}>
      <View style={styles.strengthTrack}>
        <View
          style={[
            styles.strengthFill,
            styles[`level_${strength}`],
            { width: `${(strength / 4) * 100}%` },
          ]}
        />
      </View>
      <ThemedText type="caption" style={styles.strengthLabel}>
        {label}
      </ThemedText>
    </View>
  );
}
