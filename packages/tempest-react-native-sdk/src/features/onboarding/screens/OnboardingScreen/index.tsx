import { FlatList, View } from 'react-native';

import { ScreenLayout } from '../../../../layouts/ScreenLayout';
import { ONBOARDING_MESSAGES } from '../../../../services/i18n/messages/onboarding';
import { useTempestText } from '../../../../services/i18n/useTempestText';
import { Button } from '../../../../shared/components/ui/Button';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';

import { OnboardingSlide } from '../../components/OnboardingSlide';
import { StepIndicator } from '../../components/StepIndicator';
import type { OnboardingScreenProps } from '../../types';
import { createStyles } from './styles.module';
import { useOnboardingPagination } from './useOnboardingPagination';

export type { OnboardingScreenProps };

/**
 * Full-screen onboarding pager: a horizontal, page-snapping list of
 * {@link OnboardingStep}s with a "n / total" counter, an optional skip
 * button, a {@link StepIndicator} (more than one page only) and back/next
 * buttons. The next button reads "finish" on the last page and calls
 * `onComplete` there. Labels come from the `tempest.onboarding.*` catalog keys
 * unless overridden. Renders inside a non-scrolling, unpadded `ScreenLayout`.
 *
 * @param props - {@link OnboardingScreenProps}.
 * @returns The screen, or `null` when `steps` is empty.
 *
 * @example
 * const steps = [{ id: 'sync', title: 'Funciona offline', description: 'Sincroniza depois.' }];
 * <OnboardingScreen steps={steps} onComplete={finish} onSkip={finish} />
 */
export function OnboardingScreen({
  steps,
  onComplete,
  onSkip,
  nextLabel,
  backLabel,
  skipLabel,
  finishLabel,
  locale,
}: OnboardingScreenProps) {
  const text = useTempestText(ONBOARDING_MESSAGES, locale);
  const styles = useStyles(createStyles);
  const totalSteps = steps.length;
  const {
    listRef,
    safeIndex,
    isFirstStep,
    isLastStep,
    slideWidth,
    goToStep,
    handlePagerLayout,
    handleMomentumScrollEnd,
    handleNext,
    handleBack,
  } = useOnboardingPagination(totalSteps, onComplete);

  if (totalSteps === 0) {
    return null;
  }

  return (
    <ScreenLayout
      scrollable={false}
      padded={false}
      contentContainerStyle={styles.content}>
      <View style={styles.header}>
        {totalSteps > 1 ? (
          <ThemedText type="caption" themeColor="textMuted">
            {`${safeIndex + 1} / ${totalSteps}`}
          </ThemedText>
        ) : (
          <View style={styles.headerSpacer} />
        )}
        {onSkip && !isLastStep ? (
          <Button label={skipLabel ?? text.t('tempest.onboarding.skip')} variant="ghost" size="sm" onPress={onSkip} />
        ) : null}
      </View>

      <View
        testID="onboarding-pager"
        style={styles.pager}
        onLayout={handlePagerLayout}>
        <FlatList
          ref={listRef}
          testID="onboarding-list"
          data={steps}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          bounces={false}
          scrollEnabled={totalSteps > 1}
          showsHorizontalScrollIndicator={false}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          getItemLayout={(_, index) => ({
            length: slideWidth,
            offset: slideWidth * index,
            index,
          })}
          renderItem={({ item, index }) => (
            <OnboardingSlide
              step={item}
              width={slideWidth}
              isActive={index === safeIndex}
            />
          )}
        />
      </View>

      <View style={styles.footer}>
        {totalSteps > 1 ? (
          <StepIndicator
            total={totalSteps}
            currentIndex={safeIndex}
            onSelectStep={goToStep}
            locale={locale}
          />
        ) : null}
        <View style={styles.actions}>
          {!isFirstStep ? (
            <Button
              label={backLabel ?? text.t('tempest.onboarding.back')}
              variant="secondary"
              size="lg"
              onPress={handleBack}
              style={styles.backAction}
            />
          ) : null}
          <Button
            label={
              isLastStep
                ? (finishLabel ?? text.t('tempest.onboarding.finish'))
                : (nextLabel ?? text.t('tempest.onboarding.next'))
            }
            variant="primary"
            size="lg"
            onPress={handleNext}
            style={styles.primaryAction}
          />
        </View>
      </View>
    </ScreenLayout>
  );
}
