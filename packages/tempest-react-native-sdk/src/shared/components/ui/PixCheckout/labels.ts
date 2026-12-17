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

/** Default PT-BR copy, identical to the web SDK. */
export const DEFAULT_PIX_LABELS: PixCheckoutLabels = {
  qr: 'QR code do Pix',
  copyHint: 'Ou copie o código Pix e cole no app do seu banco',
  copy: 'Copiar código',
  copied: 'Copiado',
  expiresIn: 'Expira em',
  confirming: 'O prazo acabou. Estamos confirmando com o banco se o pagamento chegou.',
  states: {
    pending: {
      title: 'Aguardando pagamento',
      description: 'Abra o app do seu banco, escolha Pix e escaneie o QR code.',
    },
    authorized: { title: 'Pagamento autorizado', description: 'Estamos concluindo o pagamento.' },
    in_analysis: { title: 'Pagamento em análise', description: 'Avisaremos assim que for concluído.' },
    paid: { title: 'Pagamento confirmado', description: 'Recebemos o seu Pix. Obrigado!' },
    expired: { title: 'Pix expirado', description: 'O prazo para pagar acabou. Gere um novo Pix.' },
    cancelled: {
      title: 'Pix cancelado',
      description: 'Esta cobrança foi cancelada e não pode mais ser paga.',
    },
    refunded: { title: 'Pix devolvido', description: 'O valor foi devolvido para a sua conta.' },
    charged_back: {
      title: 'Pix contestado',
      description: 'O pagamento foi contestado junto ao banco.',
    },
    failed: {
      title: 'Pix não concluído',
      description: 'Não foi possível concluir o pagamento. Gere um novo Pix.',
    },
    unknown: {
      title: 'Verificando o pagamento',
      description: 'Ainda estamos confirmando este Pix.',
    },
  },
};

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
