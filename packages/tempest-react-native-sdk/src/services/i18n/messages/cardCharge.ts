import type { MessageTable } from '../tempestLocale';

/**
 * `describeCardCharge` text: a `<status>.title` and `<status>.message` per
 * charge status, and a `detail.<status_detail>` sentence per Mercado Pago
 * detail (see `CARD_STATUS_DETAIL_MESSAGES` for where the pt-BR copy comes from).
 */
export const CARD_CHARGE_MESSAGES = {
  'pt-BR': {
    'tempest.cardCharge.paid.title': 'Pagamento aprovado',
    'tempest.cardCharge.paid.message': 'Recebemos o seu pagamento.',
    'tempest.cardCharge.authorized.title': 'Pagamento autorizado',
    'tempest.cardCharge.authorized.message':
      'O valor foi reservado no seu cartão e só será cobrado quando o pedido for confirmado.',
    'tempest.cardCharge.pending.title': 'Aguardando pagamento',
    'tempest.cardCharge.pending.message': 'O pagamento ainda não foi concluído.',
    'tempest.cardCharge.in_analysis.title': 'Pagamento em análise',
    'tempest.cardCharge.in_analysis.message': 'O pagamento está em análise. Avisaremos assim que for concluído.',
    'tempest.cardCharge.failed.title': 'Pagamento recusado',
    'tempest.cardCharge.failed.message': 'O pagamento não foi aprovado. Tente outro cartão ou outro meio de pagamento.',
    'tempest.cardCharge.expired.title': 'Pagamento expirado',
    'tempest.cardCharge.expired.message': 'O prazo para pagar acabou. Comece um novo pagamento.',
    'tempest.cardCharge.cancelled.title': 'Pagamento cancelado',
    'tempest.cardCharge.cancelled.message': 'Esta cobrança foi cancelada e não será cobrada.',
    'tempest.cardCharge.refunded.title': 'Pagamento estornado',
    'tempest.cardCharge.refunded.message': 'O valor foi devolvido a você.',
    'tempest.cardCharge.charged_back.title': 'Pagamento contestado',
    'tempest.cardCharge.charged_back.message': 'O pagamento foi contestado junto ao banco.',
    'tempest.cardCharge.unknown.title': 'Verificando o pagamento',
    'tempest.cardCharge.unknown.message': 'Ainda estamos confirmando o estado deste pagamento.',
    'tempest.cardCharge.detail.bad_filled_card_data': 'Confira os dados do cartão: número, validade e código de segurança.',
    'tempest.cardCharge.detail.invalid_card_token': 'Não conseguimos validar o cartão. Preencha os dados de novo.',
    'tempest.cardCharge.detail.high_risk': 'O pagamento não foi aprovado. Tente outro cartão ou outro meio de pagamento.',
    'tempest.cardCharge.detail.rejected_by_issuer': 'O banco emissor recusou o pagamento. Use outro cartão ou fale com o banco.',
    'tempest.cardCharge.detail.required_call_for_authorize':
      'O banco pede que você autorize este pagamento. Fale com o banco e tente de novo.',
    'tempest.cardCharge.detail.max_attempts_exceeded':
      'Você atingiu o limite de tentativas com este cartão. Use outro cartão ou outro meio de pagamento.',
    'tempest.cardCharge.detail.card_disabled': 'O cartão está bloqueado ou inativo. Ative-o com o banco ou use outro cartão.',
    'tempest.cardCharge.detail.insufficient_amount':
      'O cartão não tem limite suficiente. Use outro cartão ou outro meio de pagamento.',
    'tempest.cardCharge.detail.card_insufficient_amount':
      'O cartão não tem limite suficiente. Use outro cartão ou outro meio de pagamento.',
    'tempest.cardCharge.detail.amount_limit_exceeded': 'O valor passa do limite permitido para este cartão. Use outro cartão.',
    'tempest.cardCharge.detail.processing_error': 'Não conseguimos processar o pagamento. Tente de novo em instantes.',
    'tempest.cardCharge.detail.invalid_installments': 'O cartão não aceita esse número de parcelas. Escolha outra opção.',
    'tempest.cardCharge.detail.3ds_challenge_expired': 'O tempo para confirmar a compra no app do banco acabou. Tente de novo.',
    'tempest.cardCharge.detail.waiting_capture':
      'O valor foi reservado no seu cartão e só será cobrado quando o pedido for confirmado.',
    'tempest.cardCharge.detail.pending_challenge': 'Confirme a compra no app do seu banco para concluir o pagamento.',
    'tempest.cardCharge.detail.pending_review_manual': 'O pagamento está em análise. Avisaremos assim que for concluído.',
    'tempest.cardCharge.detail.in_review': 'O pagamento está em análise. Avisaremos assim que for concluído.',
    'tempest.cardCharge.detail.in_process': 'O pagamento está sendo processado. Avisaremos assim que for concluído.',
  },
  en: {
    'tempest.cardCharge.paid.title': 'Payment approved',
    'tempest.cardCharge.paid.message': 'We received your payment.',
    'tempest.cardCharge.authorized.title': 'Payment authorized',
    'tempest.cardCharge.authorized.message':
      'The amount was reserved on your card and will only be charged once the order is confirmed.',
    'tempest.cardCharge.pending.title': 'Waiting for payment',
    'tempest.cardCharge.pending.message': 'The payment is not complete yet.',
    'tempest.cardCharge.in_analysis.title': 'Payment under review',
    'tempest.cardCharge.in_analysis.message': "The payment is under review. We'll let you know as soon as it is done.",
    'tempest.cardCharge.failed.title': 'Payment declined',
    'tempest.cardCharge.failed.message': 'The payment was not approved. Try another card or payment method.',
    'tempest.cardCharge.expired.title': 'Payment expired',
    'tempest.cardCharge.expired.message': 'The time to pay ran out. Start a new payment.',
    'tempest.cardCharge.cancelled.title': 'Payment cancelled',
    'tempest.cardCharge.cancelled.message': 'This charge was cancelled and will not be charged.',
    'tempest.cardCharge.refunded.title': 'Payment refunded',
    'tempest.cardCharge.refunded.message': 'The amount was returned to you.',
    'tempest.cardCharge.charged_back.title': 'Payment disputed',
    'tempest.cardCharge.charged_back.message': 'The payment was disputed with the bank.',
    'tempest.cardCharge.unknown.title': 'Checking the payment',
    'tempest.cardCharge.unknown.message': 'We are still confirming the state of this payment.',
    'tempest.cardCharge.detail.bad_filled_card_data': 'Check the card details: number, expiry date and security code.',
    'tempest.cardCharge.detail.invalid_card_token': "We couldn't validate the card. Fill in the details again.",
    'tempest.cardCharge.detail.high_risk': 'The payment was not approved. Try another card or payment method.',
    'tempest.cardCharge.detail.rejected_by_issuer': 'The card issuer declined the payment. Use another card or contact your bank.',
    'tempest.cardCharge.detail.required_call_for_authorize':
      'Your bank asks you to authorize this payment. Contact your bank and try again.',
    'tempest.cardCharge.detail.max_attempts_exceeded':
      'You reached the attempt limit with this card. Use another card or payment method.',
    'tempest.cardCharge.detail.card_disabled': 'The card is blocked or inactive. Activate it with your bank or use another card.',
    'tempest.cardCharge.detail.insufficient_amount': "The card doesn't have enough credit. Use another card or payment method.",
    'tempest.cardCharge.detail.card_insufficient_amount':
      "The card doesn't have enough credit. Use another card or payment method.",
    'tempest.cardCharge.detail.amount_limit_exceeded': 'The amount is over the limit allowed for this card. Use another card.',
    'tempest.cardCharge.detail.processing_error': "We couldn't process the payment. Try again in a moment.",
    'tempest.cardCharge.detail.invalid_installments': "The card doesn't accept this number of installments. Choose another option.",
    'tempest.cardCharge.detail.3ds_challenge_expired': 'The time to confirm the purchase in your bank app ran out. Try again.',
    'tempest.cardCharge.detail.waiting_capture':
      'The amount was reserved on your card and will only be charged once the order is confirmed.',
    'tempest.cardCharge.detail.pending_challenge': 'Confirm the purchase in your bank app to complete the payment.',
    'tempest.cardCharge.detail.pending_review_manual': "The payment is under review. We'll let you know as soon as it is done.",
    'tempest.cardCharge.detail.in_review': "The payment is under review. We'll let you know as soon as it is done.",
    'tempest.cardCharge.detail.in_process': "The payment is being processed. We'll let you know as soon as it is done.",
  },
} as const satisfies MessageTable<string>;
