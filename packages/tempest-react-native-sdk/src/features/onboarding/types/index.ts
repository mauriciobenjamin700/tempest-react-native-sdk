import type { ReactNode } from 'react';

import type { TempestLocale } from '../../../services/i18n/tempestLocale';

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
  /** Default: `tempest.onboarding.next` ("Próximo"). */
  nextLabel?: string;
  /** Default: `tempest.onboarding.back` ("Voltar"). */
  backLabel?: string;
  /** Default: `tempest.onboarding.skip` ("Pular"). */
  skipLabel?: string;
  /** Default: `tempest.onboarding.finish` ("Começar"). */
  finishLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};
