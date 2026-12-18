import type { ReactNode } from 'react';
import { type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import { formatPixRemaining } from '../../../../services/payments/format';
import { type PixCharge } from '../../../../services/payments/types';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { Alert } from '../Alert';
import { Image } from '../Image';
import { Money } from '../Money';
import { PixCopyCode } from './CopyCode';
import { DEFAULT_PIX_LABELS, knownPixStatus, PIX_STATE_VARIANT, type PixCheckoutLabels } from './labels';
import { qrImageSource } from './qrSource';
import { createStyles } from './styles.module';
import { useRemaining } from './useRemaining';

export type { PixCheckoutLabels } from './labels';

/**
 * Props of {@link PixCheckout}. Same props as the web SDK.
 *
 * Platform divergences: the web `<div>` HTML attributes become `ViewProps`
 * (`className` becomes `style`).
 */
export type PixCheckoutProps = Omit<ViewProps, 'children' | 'style'> & {
  /** The charge as the backend reports it; pair with `usePixCharge` to follow it. */
  charge: PixCharge;
  /** Rendered side of the QR in dp. Default `220`. */
  qrSize?: number;
  /** Copy overrides, merged over the PT-BR defaults. */
  labels?: Partial<Omit<PixCheckoutLabels, 'states'>> & {
    states?: Partial<PixCheckoutLabels['states']>;
  };
  /** Formats the countdown. Default `formatPixRemaining`. */
  formatRemaining?: (ms: number) => string;
  /** Called after the copia-e-cola reaches the clipboard. */
  onCopied?: () => void;
  /**
   * Rendered under the status, e.g. a "gerar novo Pix" button for a final
   * state. Plain text is wrapped in a `Text`, so a string is safe on native.
   */
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * The payer's Pix screen: amount, QR, copia-e-cola, countdown and the state
 * the backend reports. Presentational and controlled: it renders `charge` and
 * never decides it was paid. When the countdown reaches zero while the
 * backend still says `pending`, it hides the QR and says it is confirming.
 *
 * Platform divergence: the QR is shown from `qr_code_base64` (Mercado Pago).
 * The web SDK draws it locally from `br_code` when no image came (OpenPix);
 * that needs the `QRCode` component, which this branch does not have yet, so
 * in that case only the copia-e-cola line is shown, which is also what a
 * payer paying from the same phone needs.
 *
 * @example
 * const { charge } = usePixCharge(created, { refresh: (signal) => readCharge(created.provider_charge_id, signal) });
 * <PixCheckout charge={charge} />
 */
export function PixCheckout({
  charge,
  qrSize = 220,
  labels,
  formatRemaining = formatPixRemaining,
  onCopied,
  footer,
  style,
  ...rest
}: PixCheckoutProps) {
  const styles = useStyles(createStyles);
  const text: PixCheckoutLabels = {
    ...DEFAULT_PIX_LABELS,
    ...labels,
    states: { ...DEFAULT_PIX_LABELS.states, ...labels?.states },
  };
  const expiresAt = charge.expires_at === null ? Number.NaN : Date.parse(charge.expires_at);
  const hasDeadline = Number.isFinite(expiresAt);
  const remaining = useRemaining(expiresAt);
  const status = knownPixStatus(charge.status);
  const pastDeadline = hasDeadline && remaining <= 0;
  const payable = status === 'pending' && !pastDeadline && charge.br_code !== null;
  const image = qrImageSource(charge.qr_code_base64);
  const state = text.states[status];

  return (
    <View style={[styles.checkout, style]} {...rest}>
      <Money style={styles.amount} cents={charge.amount_cents} currency={charge.currency} />
      {status === 'pending' ? (
        <View role="status" accessibilityLiveRegion="polite" style={styles.state}>
          <Text style={styles.title}>{state.title}</Text>
          <Text style={styles.description}>
            {pastDeadline ? text.confirming : state.description}
          </Text>
        </View>
      ) : (
        <Alert
          variant={PIX_STATE_VARIANT[status]}
          title={state.title}
          description={state.description}
        />
      )}
      {payable && hasDeadline ? (
        <Text role="timer" style={styles.timer}>
          {`${text.expiresIn} `}
          <Text style={styles.timerValue}>{formatRemaining(remaining)}</Text>
        </Text>
      ) : null}
      {payable && charge.br_code !== null ? (
        <>
          {image !== null ? (
            <View style={styles.symbol}>
              <Image src={image} alt={text.qr} style={{ width: qrSize, height: qrSize }} />
            </View>
          ) : null}
          <Text style={styles.hint}>{text.copyHint}</Text>
          <PixCopyCode
            code={charge.br_code}
            copyLabel={text.copy}
            copiedLabel={text.copied}
            onCopied={onCopied}
          />
        </>
      ) : null}
      {footer !== undefined && footer !== null ? (
        <View style={styles.footer}>{renderTextChildren(footer, styles.description)}</View>
      ) : null}
    </View>
  );
}
