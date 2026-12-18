import { View } from 'react-native';

import { Badge } from '../../../../shared/components/ui/Badge';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';

import type { OnboardingStep } from '../../types';
import { createStyles } from './styles.module';

export type OnboardingSlideProps = {
  step: OnboardingStep;
  width?: number;
  isActive?: boolean;
};

export function OnboardingSlide({
  step,
  width,
  isActive = false,
}: OnboardingSlideProps) {
  const styles = useStyles(createStyles);

  return (
    <View
      testID={`onboarding-slide-${step.id}`}
      accessibilityState={{ selected: isActive }}
      style={[styles.container, width !== undefined && { width }]}>
      {step.illustration ? (
        <View style={styles.illustrationFrame}>{step.illustration}</View>
      ) : null}

      <View style={styles.textBlock}>
        {step.badge ? <Badge label={step.badge} tone="accent" /> : null}
        <ThemedText type="title" style={styles.title}>
          {step.title}
        </ThemedText>
        <ThemedText
          type="default"
          themeColor="textSecondary"
          style={styles.description}>
          {step.description}
        </ThemedText>
      </View>
    </View>
  );
}
