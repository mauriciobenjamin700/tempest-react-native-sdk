import type { ReactNode } from 'react';

export type OnboardingStep = {
  id: string;
  badge?: string;
  title: string;
  description: string;
  illustration?: ReactNode;
};

export type OnboardingScreenProps = {
  steps: OnboardingStep[];
  onComplete: () => void;
  onSkip?: () => void;
  nextLabel?: string;
  backLabel?: string;
  skipLabel?: string;
  finishLabel?: string;
};
