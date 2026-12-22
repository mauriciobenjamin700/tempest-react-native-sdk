import { useMemo } from 'react';

import { PIX_CHECKOUT_MESSAGES } from '../../../../services/i18n/messages/pixCheckout';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';
import type { PaymentStatus } from '../../../../services/payments/types';

import type { AlertVariant } from '../Alert';

/** Strings the screen renders, so an app can translate them. Same keys as the web SDK. */
export interface PixCheckoutLabels {
  /** Accessible name of the QR. */
  qr: string;
  /** Heading over the copia-e-cola line. */
  copyHint: string;
  /** Copy button, idle. */
  copy: string;
  /** Copy button, just pressed. */
  copied: string;
  /** Prefix of the countdown, e.g. "Expira em". */
  expiresIn: string;
  /** Shown when the deadline passed but the backend has not said "expired" yet. */
  confirming: string;
  /** Title and description per terminal or waiting state. */
  states: Record<PaymentStatus, { title: string; description: string }>;
}

type PixMessageKey = keyof (typeof PIX_CHECKOUT_MESSAGES)['en'];

const PIX_STATUSES: readonly PaymentStatus[] = [
  'pending',
  'authorized',
  'in_analysis',
  'paid',
  'expired',
  'cancelled',
  'refunded',
  'charged_back',
  'failed',
  'unknown',
];

/**
 * Builds {@link PixCheckoutLabels} from a resolver of the `tempest.pix.*` keys.
 *
 * @param resolve - Returns the sentence of one catalog key.
 * @returns Every label of the screen.
 */
export function pixLabelsFrom(resolve: (key: PixMessageKey) => string): PixCheckoutLabels {
  const states = {} as PixCheckoutLabels['states'];
  for (const status of PIX_STATUSES) {
    states[status] = {
      title: resolve(`tempest.pix.${status}.title`),
      description: resolve(`tempest.pix.${status}.description`),
    };
  }
  return {
    qr: resolve('tempest.pix.qr'),
    copyHint: resolve('tempest.pix.copyHint'),
    copy: resolve('tempest.pix.copy'),
    copied: resolve('tempest.pix.copied'),
    expiresIn: resolve('tempest.pix.expiresIn'),
    confirming: resolve('tempest.pix.confirming'),
    states,
  };
}

/** Default PT-BR copy, identical to the web SDK. */
export const DEFAULT_PIX_LABELS: PixCheckoutLabels = pixLabelsFrom((key) => PIX_CHECKOUT_MESSAGES['pt-BR'][key]);

/**
 * The labels of one `PixCheckout`: each `labels` entry wins, then the
 * `tempest.pix.*` keys of the `I18nProvider` catalog, then the built-in table.
 *
 * @param locale - The component's raw `locale` prop.
 * @param labels - The component's overrides.
 * @returns Every label of the screen.
 */
export function usePixLabels(
  locale: TempestLocale | undefined,
  labels: (Partial<Omit<PixCheckoutLabels, 'states'>> & { states?: Partial<PixCheckoutLabels['states']> }) | undefined
): PixCheckoutLabels {
  const text = useTempestText(PIX_CHECKOUT_MESSAGES, locale);
  return useMemo(() => {
    const base = pixLabelsFrom(text.t);
    return { ...base, ...labels, states: { ...base.states, ...labels?.states } };
  }, [text, labels]);
}

/** Alert tone per status. */
export const PIX_STATE_VARIANT: Record<PaymentStatus, AlertVariant> = {
  pending: 'info',
  authorized: 'info',
  in_analysis: 'info',
  paid: 'success',
  expired: 'warning',
  cancelled: 'neutral',
  refunded: 'neutral',
  charged_back: 'warning',
  failed: 'danger',
  unknown: 'neutral',
};

/**
 * Normalize a status from the network: only an own key of the table is
 * known, so `toString` or `constructor` read as `unknown`.
 *
 * @param status - The charge status as received.
 * @returns A known status.
 */
export function knownPixStatus(status: string): PaymentStatus {
  return Object.prototype.hasOwnProperty.call(PIX_STATE_VARIANT, status)
    ? (status as PaymentStatus)
    : 'unknown';
}
