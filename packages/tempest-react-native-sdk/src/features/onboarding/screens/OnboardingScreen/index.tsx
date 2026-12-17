import { FlatList, View } from 'react-native';

import { ScreenLayout } from '../../../../layouts/ScreenLayout';
import { Button } from '../../../../shared/components/ui/Button';
import { ThemedText } from '../../../../shared/components/ui/ThemedText';
import { useStyles } from '../../../../shared/hooks/useStyles';

import { OnboardingSlide } from '../../components/OnboardingSlide';
import { StepIndicator } from '../../components/StepIndicator';
import type { OnboardingScreenProps } from '../../types';
import { createStyles } from './styles.module';
import { useOnboardingPagination } from './useOnboardingPagination';

export type { OnboardingScreenProps };

export function OnboardingScreen({
  steps,
  onComplete,
  onSkip,
  nextLabel = 'Próximo',
  backLabel = 'Voltar',
  skipLabel = 'Pular',
  finishLabel = 'Começar',
}: OnboardingScreenProps) {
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
          <Button label={skipLabel} variant="ghost" size="sm" onPress={onSkip} />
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
          />
        ) : null}
        <View style={styles.actions}>
          {!isFirstStep ? (
            <Button
              label={backLabel}
              variant="secondary"
              size="lg"
              onPress={handleBack}
              style={styles.backAction}
            />
          ) : null}
          <Button
            label={isLastStep ? finishLabel : nextLabel}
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
