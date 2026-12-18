import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Button,
  Progress,
  type ProgressVariant,
  SegmentedControl,
  Skeleton,
  Spinner,
  type SpinnerSize,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { createStyles } from './styles.module';

const SPINNER_SIZES: readonly SpinnerSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];

export type LoadingPreviewProps = {
  variant: ProgressVariant;
};

/**
 * Loading half of the `FeedbackDisplayDemo`: a steppable `Progress` with a
 * determinate/indeterminate switch, every `Spinner` size and a `Skeleton`
 * list-row placeholder.
 */
export function LoadingPreview({ variant }: LoadingPreviewProps) {
  const styles = useStyles(createStyles);
  const [value, setValue] = useState(40);
  const [mode, setMode] = useState<'determinate' | 'indeterminate'>('determinate');

  return (
    <View style={styles.stack}>
      <View style={styles.section}>
        <SegmentedControl
          value={mode}
          onChange={setMode}
          options={[
            { value: 'determinate', label: 'Determinado' },
            { value: 'indeterminate', label: 'Indeterminado' },
          ]}
        />
        <Progress
          value={value}
          variant={variant}
          indeterminate={mode === 'indeterminate'}
          label="Enviando arquivo"
          showLabel
        />
        <View style={styles.row}>
          <Button
            label="-10%"
            variant="secondary"
            size="sm"
            onPress={() => setValue((v) => Math.max(0, v - 10))}
          />
          <Button
            label="+10%"
            variant="secondary"
            size="sm"
            onPress={() => setValue((v) => Math.min(100, v + 10))}
          />
        </View>
      </View>

      <View style={styles.row}>
        {SPINNER_SIZES.map((size) => (
          <Spinner key={size} size={size} label={`Carregando ${size}`} />
        ))}
        <Spinner size="md" caption="Carregando…" />
      </View>

      <View style={styles.skeletonCard}>
        <Skeleton variant="circle" width={40} height={40} />
        <View style={styles.skeletonLines}>
          <Skeleton variant="text" width="70%" />
          <Skeleton variant="text" width="40%" />
        </View>
      </View>
      <ThemedText type="caption" themeColor="textMuted">
        Skeleton e Progress indeterminado ficam estáticos com reduced motion.
      </ThemedText>
    </View>
  );
}
