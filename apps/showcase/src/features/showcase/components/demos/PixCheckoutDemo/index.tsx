import { useState } from 'react';
import { View } from 'react-native';

import type { PaymentStatus, PixCharge } from 'tempest-react-native-sdk/payments';
import { useStyles } from 'tempest-react-native-sdk';
import { PixCheckout } from 'tempest-react-native-sdk/payments';
import { Button } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('pix-checkout')!;

const STATUSES: PaymentStatus[] = ['pending', 'paid', 'expired', 'failed'];

function demoCharge(status: PaymentStatus, expiresAt: string): PixCharge {
  return {
    provider: 'mercado_pago',
    provider_charge_id: 'DEMO-PIX',
    reference: 'pedido-1042',
    amount_cents: 10964,
    currency: 'BRL',
    status,
    provider_status: status,
    br_code: '00020101021226820014br.gov.bcb.pix2560pix.example/qr/v2/demo5204000053039865802BR6304ABCD',
    qr_code_base64: null,
    qr_code_image_url: null,
    end_to_end_id: null,
    expires_at: expiresAt,
    paid_at: null,
  };
}

export function PixCheckoutDemo() {
  const styles = useStyles(createStyles);
  const [status, setStatus] = useState<PaymentStatus>('pending');
  const [expiresAt, setExpiresAt] = useState(() => new Date(Date.now() + 15 * 60_000).toISOString());

  const controls = (
    <View style={styles.controlsRow}>
      {STATUSES.map((value) => (
        <Button
          key={value}
          size="sm"
          variant={value === status ? 'primary' : 'secondary'}
          label={value}
          onPress={() => setStatus(value)}
        />
      ))}
      <Button
        size="sm"
        variant="ghost"
        label="Expira em 5 s"
        onPress={() => {
          setStatus('pending');
          setExpiresAt(new Date(Date.now() + 5_000).toISOString());
        }}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <PixCheckout charge={demoCharge(status, expiresAt)} />
      </View>
    </PlaygroundFrame>
  );
}
