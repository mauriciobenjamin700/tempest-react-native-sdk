import { CARD_CHARGE_MESSAGES } from '../i18n/messages/cardCharge';
import { DEFAULT_TEMPEST_LOCALE, type TempestLocale, type TempestTableLocale, tableLocaleOf } from '../i18n/tempestLocale';

import type { CardCharge, PaymentStatus } from './types';

/** Visual tone of an outcome, matching `Alert`'s variants. */
export type PaymentOutcomeTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

/** What a card charge means to the payer, ready to render. */
export interface PaymentOutcome {
  /** The canonical state the outcome was derived from. */
  status: PaymentStatus;
  /** Tone for the surrounding `Alert`/`Badge`. */
  tone: PaymentOutcomeTone;
  /** Short headline. */
  title: string;
  /** One sentence telling the payer what happened and what to do. */
  message: string;
  /** Whether the payer can fix it from the checkout (another card, other data). */
  canRetry: boolean;
}

const DETAIL_PREFIX = 'tempest.cardCharge.detail.';

type CardChargeKey = keyof (typeof CARD_CHARGE_MESSAGES)['en'];

/**
 * The `status_detail` sentences of one shipped language, keyed by detail.
 *
 * @param locale - Which table.
 * @returns Every detail sentence.
 */
function detailMessages(locale: TempestTableLocale): Readonly<Record<string, string>> {
  const table: Readonly<Record<string, string>> = CARD_CHARGE_MESSAGES[locale];
  const out: Record<string, string> = {};
  for (const key of Object.keys(table)) {
    if (key.startsWith(DETAIL_PREFIX)) out[key.slice(DETAIL_PREFIX.length)] = table[key];
  }
  return out;
}

const DETAIL_MESSAGES: Readonly<Record<TempestTableLocale, Readonly<Record<string, string>>>> = {
  'pt-BR': detailMessages('pt-BR'),
  en: detailMessages('en'),
};

/**
 * PT-BR text for every `status_detail` Mercado Pago's Orders API documents
 * (the `tempest.cardCharge.detail.*` sentences; the English ones are in the
 * same table, read with `describeCardCharge`'s `locale`).
 *
 * Ported from Mercado Pago's 'Status da transação' table
 * (`developers/pt/docs/checkout-api-orders/payment-management/status/transaction-status`,
 * read on 2026-11-14), rewritten for the payer: the provider's descriptions are
 * addressed to the integrator. `rejected_by_issuer` is the decline the backend
 * pinned in the sandbox (holder `OTHE`, HTTP 402); the others come from the
 * table. `high_risk` deliberately does not say 'fraud' — telling the payer the
 * anti-fraud system flagged them helps exactly the person it should not.
 *
 * A test pins every key, so a code dropped or renamed here fails instead of
 * silently falling back to the generic text.
 */
export const CARD_STATUS_DETAIL_MESSAGES: Readonly<Record<string, string>> = detailMessages('pt-BR');

const DECLINE_DETAILS: ReadonlySet<string> = new Set([
  'bad_filled_card_data',
  'invalid_card_token',
  'high_risk',
  'rejected_by_issuer',
  'required_call_for_authorize',
  'max_attempts_exceeded',
  'card_disabled',
  'insufficient_amount',
  'card_insufficient_amount',
  'amount_limit_exceeded',
  'processing_error',
  'invalid_installments',
  '3ds_challenge_expired',
]);

const STATUS_OUTCOMES: Readonly<Record<PaymentStatus, Pick<PaymentOutcome, 'tone' | 'canRetry'>>> = {
  paid: {
    tone: 'success',
    canRetry: false,
  },
  authorized: {
    tone: 'info',
    canRetry: false,
  },
  pending: {
    tone: 'info',
    canRetry: false,
  },
  in_analysis: {
    tone: 'info',
    canRetry: false,
  },
  failed: {
    tone: 'danger',
    canRetry: true,
  },
  expired: {
    tone: 'warning',
    canRetry: true,
  },
  cancelled: {
    tone: 'neutral',
    canRetry: false,
  },
  refunded: {
    tone: 'neutral',
    canRetry: false,
  },
  charged_back: {
    tone: 'warning',
    canRetry: false,
  },
  unknown: {
    tone: 'neutral',
    canRetry: false,
  },
};

/**
 * The text a table holds for `key` itself, or `undefined`.
 *
 * `status` and `status_detail` arrive from the network, and a plain object
 * literal answers `toString`, `constructor` or `__proto__` from its prototype:
 * an `in` check or a bare lookup would read those as known and hand back a
 * function. Only an own key counts.
 */
function ownText(table: Readonly<Record<string, string>>, key: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
}

/**
 * Turn a card charge from the backend into what the payer should read.
 *
 * The **status** decides the outcome; `status_detail` only refines the sentence.
 * That ordering is the point: `waiting_capture` arrives as `authorized` and
 * reads as 'reserved, not charged', never as paid, and a detail this table does
 * not know falls back to the status's generic text instead of guessing — and
 * 'know' means an own key of the table, so a status or detail named after an
 * `Object.prototype` member (`toString`, `constructor`, `__proto__`) reads as
 * `unknown` / unknown detail instead of a half-empty outcome. A
 * decline reason only refines a `failed` charge, and a pending reason only a
 * charge that is not `failed`, so a detail that contradicts its status cannot
 * put 'recusado' and 'reservado' on the same screen.
 *
 * A decline is data here, not an exception. The backend returns a declined card
 * as a `CardCharge` with `status: 'failed'` — Mercado Pago answers it with HTTP
 * 402 and the backend reads that as a result — so the checkout renders the
 * reason the same way it renders an approval. If your own endpoint chooses to
 * answer a decline with a non-2xx status, parse its body and pass it here; do
 * not show it as a network error, because it is not one.
 *
 * @param charge - The charge, or just its `status` and `status_detail`.
 * @param messages - Overrides per `status_detail`, merged over the detail
 *   sentences of `locale` — for another tone or a third language.
 * @param locale - Language of the title and the sentences: English for
 *   `en`/`en-*`, pt-BR otherwise (the `tempest.cardCharge.*` table; a React
 *   screen with an `I18nProvider` passes its locale). Default `'pt-BR'`.
 * @returns Tone, title, message and whether the payer can retry.
 *
 * @example
 * const outcome = describeCardCharge(charge);
 * <Alert variant={outcome.tone} title={outcome.title} description={outcome.message} />
 */
export function describeCardCharge(
  charge: Pick<CardCharge, 'status' | 'status_detail'>,
  messages: Readonly<Record<string, string>> = {},
  locale: TempestLocale = DEFAULT_TEMPEST_LOCALE,
): PaymentOutcome {
  const known = Object.prototype.hasOwnProperty.call(STATUS_OUTCOMES, charge.status);
  const status: PaymentStatus = known ? charge.status : 'unknown';
  const table = tableLocaleOf(locale);
  const text: Readonly<Record<string, string>> = CARD_CHARGE_MESSAGES[table];
  const base = {
    ...STATUS_OUTCOMES[status],
    title: text[`tempest.cardCharge.${status}.title` satisfies CardChargeKey],
    message: text[`tempest.cardCharge.${status}.message` satisfies CardChargeKey],
  };
  const detail = charge.status_detail ?? '';
  const matches =
    detail !== '' && status !== 'paid' && DECLINE_DETAILS.has(detail) === (status === 'failed');
  const refined = matches
    ? (ownText(messages, detail) ?? ownText(DETAIL_MESSAGES[table], detail))
    : undefined;
  return { status, ...base, message: refined ?? base.message };
}
