import { CARD_STATUS_DETAIL_MESSAGES, describeCardCharge } from '../outcome';
import { formatPixRemaining } from '../format';
import { isFinalPaymentStatus } from '../types';

describe('payments', () => {
  test('reads a sandbox decline as a retryable refusal', () => {
    expect(describeCardCharge({ status: 'failed', status_detail: 'rejected_by_issuer' })).toEqual({
      status: 'failed',
      tone: 'danger',
      title: 'Pagamento recusado',
      message: CARD_STATUS_DETAIL_MESSAGES.rejected_by_issuer,
      canRetry: true,
    });
  });

  test('reads waiting_capture as authorized, never paid', () => {
    const outcome = describeCardCharge({ status: 'authorized', status_detail: 'waiting_capture' });
    expect(outcome.status).toBe('authorized');
    expect(outcome.tone).toBe('info');
    expect(outcome.message).toMatch(/reservado/);
  });

  test('falls back to the status text for an unknown detail', () => {
    expect(describeCardCharge({ status: 'failed', status_detail: 'brand_new' }).message).toBe(
      'O pagamento não foi aprovado. Tente outro cartão ou outro meio de pagamento.'
    );
  });

  test('never tells the payer the anti-fraud flagged them', () => {
    expect(CARD_STATUS_DETAIL_MESSAGES.high_risk).not.toMatch(/fraude|risco/i);
  });

  test('isFinalPaymentStatus separates waiting from final states', () => {
    expect(isFinalPaymentStatus('pending')).toBe(false);
    expect(isFinalPaymentStatus('in_analysis')).toBe(false);
    expect(isFinalPaymentStatus('paid')).toBe(true);
    expect(isFinalPaymentStatus('expired')).toBe(true);
  });

  test('formatPixRemaining renders mm:ss and h:mm:ss', () => {
    expect(formatPixRemaining(15 * 60_000)).toBe('15:00');
    expect(formatPixRemaining(61_500)).toBe('01:02');
    expect(formatPixRemaining(3_725_000)).toBe('1:02:05');
    expect(formatPixRemaining(-5)).toBe('00:00');
  });
});

describe('describeCardCharge locale', () => {
  test('keeps pt-BR by default and speaks English for en tags', () => {
    expect(describeCardCharge({ status: 'failed', status_detail: 'rejected_by_issuer' }).title).toBe('Pagamento recusado');
    const en = describeCardCharge({ status: 'failed', status_detail: 'rejected_by_issuer' }, {}, 'en-US');
    expect(en.title).toBe('Payment declined');
    expect(en.message).toBe('The card issuer declined the payment. Use another card or contact your bank.');
    expect(describeCardCharge({ status: 'paid', status_detail: null }, {}, 'en').message).toBe('We received your payment.');
  });

  test('lets messages win over the English table', () => {
    const outcome = describeCardCharge({ status: 'failed', status_detail: 'high_risk' }, { high_risk: 'Nope.' }, 'en');
    expect(outcome.message).toBe('Nope.');
  });
});
