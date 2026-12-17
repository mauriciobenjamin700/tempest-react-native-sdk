import { useCallback, useRef, useState } from 'react';
import {
  type FlatList,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  useWindowDimensions,
} from 'react-native';

import { MAX_CONTENT_WIDTH } from '../../../../core/constants/app';

import type { OnboardingStep } from '../../types';

function clampIndex(index: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(index, total - 1));
}

export function useOnboardingPagination(
  totalSteps: number,
  onComplete: () => void
) {
  const { width: windowWidth } = useWindowDimensions();
  const listRef = useRef<FlatList<OnboardingStep>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [measuredWidth, setMeasuredWidth] = useState(0);

  const safeIndex = clampIndex(currentIndex, totalSteps);
  const isFirstStep = safeIndex === 0;
  const isLastStep = totalSteps > 0 && safeIndex >= totalSteps - 1;
  const fallbackWidth = Math.max(1, Math.min(windowWidth, MAX_CONTENT_WIDTH));
  const slideWidth = measuredWidth > 0 ? measuredWidth : fallbackWidth;

  const goToStep = useCallback(
    (targetIndex: number) => {
      const nextIndex = clampIndex(targetIndex, totalSteps);
      setCurrentIndex(nextIndex);
      listRef.current?.scrollToOffset?.({
        offset: nextIndex * slideWidth,
        animated: true,
      });
    },
    [slideWidth, totalSteps]
  );

  const handlePagerLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextWidth = Math.round(event.nativeEvent.layout.width);
      if (nextWidth > 0 && nextWidth !== measuredWidth) {
        setMeasuredWidth(nextWidth);
        listRef.current?.scrollToOffset?.({
          offset: safeIndex * nextWidth,
          animated: false,
        });
      }
    },
    [measuredWidth, safeIndex]
  );

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (slideWidth <= 0 || totalSteps <= 1) {
        return;
      }
      const nextIndex = clampIndex(
        Math.round(event.nativeEvent.contentOffset.x / slideWidth),
        totalSteps
      );
      setCurrentIndex(nextIndex);
    },
    [slideWidth, totalSteps]
  );

  const handleNext = useCallback(() => {
    if (totalSteps === 0) {
      return;
    }
    if (isLastStep) {
      onComplete();
      return;
    }
    goToStep(safeIndex + 1);
  }, [goToStep, isLastStep, onComplete, safeIndex, totalSteps]);

  const handleBack = useCallback(() => {
    if (isFirstStep) {
      return;
    }
    goToStep(safeIndex - 1);
  }, [goToStep, isFirstStep, safeIndex]);

  return {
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
  };
}
