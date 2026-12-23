import { View } from 'react-native';

import { Badge } from '../../../../shared/components/ui/Badge';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';

import type { OnboardingStep } from '../../types';
import { createStyles } from './styles.module';

/** Props of {@link OnboardingSlide}. */
export type OnboardingSlideProps = {
  /** The page to render. */
  step: OnboardingStep;
  /** Fixed width in dp, so the slide fills one page of a horizontal pager. Default: the layout width. */
  width?: number;
  /** Marks the slide as the current page (`accessibilityState.selected`). Default `false`. */
  isActive?: boolean;
};

/**
 * One onboarding page: the step's illustration in a frame, then its optional
 * badge, title and description. Used by `OnboardingScreen`; render it
 * directly to build a custom pager.
 *
 * @param props - {@link OnboardingSlideProps}.
 * @returns The slide.
 *
 * @example
 * <OnboardingSlide step={{ id: 'sync', title: 'Funciona offline', description: 'Sincroniza depois.' }} isActive />
 */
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
