import type { ReactNode } from 'react';
import { type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { formatPixRemaining } from '../../../../services/payments/format';
import { type PixCharge } from '../../../../services/payments/types';
import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { Alert } from '../Alert';
import { Image } from '../Image';
import { Money } from '../Money';
import { QRCode } from '../QRCode';
import { PixCopyCode } from './CopyCode';
import { knownPixStatus, PIX_STATE_VARIANT, type PixCheckoutLabels, usePixLabels } from './labels';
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
  /** Copy overrides, merged over the `tempest.pix.*` catalog keys. */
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
  /** Language of the copy and of the amount. Default: the `I18nProvider` locale, else `'pt-BR'`. Native addition. */
  locale?: TempestLocale;
  style?: StyleProp<ViewStyle>;
};

/**
 * The payer's Pix screen: amount, QR, copia-e-cola, countdown and the state
 * the backend reports. Presentational and controlled: it renders `charge` and
 * never decides it was paid. When the countdown reaches zero while the
 * backend still says `pending`, it hides the QR and says it is confirming.
 *
 * The QR is shown from `qr_code_base64` when it is a well-formed Base64 PNG
 * (Mercado Pago) and is otherwise drawn on the device from `br_code` with
 * `QRCode` (OpenPix sends a URL instead, which is never loaded), like the web
 * SDK.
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
  locale,
  style,
  ...rest
}: PixCheckoutProps) {
  const styles = useStyles(createStyles);
  const text = usePixLabels(locale, labels);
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
      <Money style={styles.amount} cents={charge.amount_cents} currency={charge.currency} locale={locale} />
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
          <View style={styles.symbol}>
            {image !== null ? (
              <Image src={image} alt={text.qr} style={{ width: qrSize, height: qrSize }} />
            ) : (
              <QRCode value={charge.br_code} size={qrSize} label={text.qr} margin={2} />
            )}
          </View>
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
