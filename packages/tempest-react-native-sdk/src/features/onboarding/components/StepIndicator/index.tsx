import { Pressable, type StyleProp, View, type ViewStyle } from 'react-native';

import { ONBOARDING_MESSAGES } from '../../../../services/i18n/messages/onboarding';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';
import { useStyles } from '../../../../shared/hooks/useStyles';

import { createStyles } from './styles.module';

/** Props of {@link StepIndicator}. */
export type StepIndicatorProps = {
  total: number;
  currentIndex: number;
  onSelectStep?: (index: number) => void;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

/**
 * Dots of a step sequence, announced as a progress bar
 * (`tempest.onboarding.progress`); with `onSelectStep` each dot is a button
 * named by `tempest.onboarding.goTo`.
 */
export function StepIndicator({
  total,
  currentIndex,
  onSelectStep,
  locale,
  style,
}: StepIndicatorProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(ONBOARDING_MESSAGES, locale);

  if (total <= 0) {
    return null;
  }

  const safeIndex = Math.max(0, Math.min(currentIndex, total - 1));

  return (
    <View
      testID="step-indicator"
      accessibilityRole="progressbar"
      accessibilityLabel={text.t('tempest.onboarding.progress', { index: safeIndex + 1, total })}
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
              accessibilityLabel={text.t('tempest.onboarding.goTo', { index: index + 1 })}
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
