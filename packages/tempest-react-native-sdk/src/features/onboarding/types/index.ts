import type { ReactNode } from 'react';

import type { TempestLocale } from '../../../services/i18n/tempestLocale';

/** One page of an {@link OnboardingScreen}, rendered by {@link OnboardingSlide}. */
export type OnboardingStep = {
  /** Stable key of the page in the pager list; also part of its `testID`. */
  id: string;
  /** Short tag shown above the title as an accent `Badge`. Hidden when empty. */
  badge?: string;
  /** Headline of the page. */
  title: string;
  /** Body text under the title, in the secondary text color. */
  description: string;
  /** Node above the text, inside a framed area (an image, an icon, an animation). */
  illustration?: ReactNode;
};

/** Props of {@link OnboardingScreen}. Native-only screen: the web SDK has no counterpart. */
export type OnboardingScreenProps = {
  /** Pages, in order. An empty list renders nothing. */
  steps: OnboardingStep[];
  /** Called when the primary button is pressed on the last page. */
  onComplete: () => void;
  /** Shows a "skip" button in the header (hidden on the last page) that calls this. */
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
