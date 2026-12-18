import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../../shared/hooks/useStyles';

import { createStyles } from './styles.module';

export type StepIndicatorProps = {
  total: number;
  currentIndex: number;
  onSelectStep?: (index: number) => void;
  style?: StyleProp<ViewStyle>;
};

export function StepIndicator({
  total,
  currentIndex,
  onSelectStep,
  style,
}: StepIndicatorProps) {
  const styles = useStyles(createStyles);

  if (total <= 0) {
    return null;
  }

  const safeIndex = Math.max(0, Math.min(currentIndex, total - 1));

  return (
    <View
      testID="step-indicator"
      accessibilityRole="progressbar"
      accessibilityLabel={`Passo ${safeIndex + 1} de ${total}`}
      accessibilityValue={{ min: 1, max: total, now: safeIndex + 1 }}
      style={[styles.container, style]}>
      {Array.from({ length: total }, (_, index) => {
        const isActive = index === safeIndex;

        if (onSelectStep) {
          return (
            <Pressable
              key={index}
              testID={`step-indicator-dot-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Ir para o passo ${index + 1}`}
              accessibilityState={{ selected: isActive }}
              hitSlop={8}
              onPress={() => onSelectStep(index)}
              style={({ pressed }) => [
                styles.dot,
                isActive && styles.dotActive,
                pressed && styles.dotPressed,
              ]}
            />
          );
        }

        return (
          <View
            key={index}
            testID={`step-indicator-dot-${index}`}
            accessibilityState={{ selected: isActive }}
            style={[styles.dot, isActive && styles.dotActive]}
          />
        );
      })}
    </View>
  );
}
