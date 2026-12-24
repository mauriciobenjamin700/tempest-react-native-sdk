import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Alert,
  type AlertAppearance,
  Banner,
  type BannerVariant,
  Button,
  ErrorState,
  SegmentedControl,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { LoadingPreview } from './LoadingPreview';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('feedback-display')!;

const PROGRESS_BY_TONE = {
  info: 'primary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  error: 'error',
} as const satisfies Record<BannerVariant, string>;

export function FeedbackDisplayDemo() {
  const styles = useStyles(createStyles);
  const [tone, setTone] = useState<BannerVariant>('info');
  const [appearance, setAppearance] = useState<AlertAppearance>('soft');
  const [alertOpen, setAlertOpen] = useState(true);
  const [bannerKey, setBannerKey] = useState(0);
  const [retries, setRetries] = useState(0);

  const controls = (
    <View style={styles.stack}>
      <View style={styles.controlGroup}>
        <ThemedText type="caption" themeColor="textMuted">
          Tom
        </ThemedText>
        <SegmentedControl
          value={tone}
          onChange={setTone}
          options={[
            { value: 'info', label: 'Info' },
            { value: 'success', label: 'Success' },
            { value: 'warning', label: 'Warning' },
            { value: 'danger', label: 'Danger' },
          ]}
        />
      </View>
      <View style={styles.controlGroup}>
        <ThemedText type="caption" themeColor="textMuted">
          Aparência do Alert
        </ThemedText>
        <SegmentedControl
          value={appearance}
          onChange={setAppearance}
          options={[
            { value: 'soft', label: 'Soft' },
            { value: 'solid', label: 'Solid' },
            { value: 'outline', label: 'Outline' },
          ]}
        />
      </View>
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <Banner
          key={bannerKey}
          variant={tone}
          title="Ambiente sandbox"
          dismissible>
          Os dados desta tela são de teste.
        </Banner>

        {alertOpen ? (
          <Alert
            variant={tone}
            appearance={appearance}
            title="Alterações salvas"
            description="O Alert anuncia a mensagem como role alert."
            onClose={() => setAlertOpen(false)}
          />
        ) : null}

        <View style={styles.row}>
          <Button
            label="Restaurar avisos"
            variant="ghost"
            size="sm"
            onPress={() => {
              setAlertOpen(true);
              setBannerKey((k) => k + 1);
            }}
          />
        </View>

        <LoadingPreview variant={PROGRESS_BY_TONE[tone]} />

        <View style={styles.errorBox}>
          <ErrorState
            description={`Falha ao carregar pedidos. Tentativas: ${retries}`}
            onRetry={() => setRetries((c) => c + 1)}
          />
        </View>
      </View>
    </PlaygroundFrame>
  );
}
