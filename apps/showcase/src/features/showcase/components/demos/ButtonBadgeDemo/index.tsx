import { useState } from 'react';
import { View } from 'react-native';

import { useStyles, useTheme } from 'tempest-react-native-sdk';
import {
  type BadgeAppearance,
  Badge,
  type BadgeVariant,
  Button,
  type ButtonSize,
  type ButtonVariant,
  Divider,
  Icon,
  SegmentedControl,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const BADGE_VARIANTS: BadgeVariant[] = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'];
const BADGE_APPEARANCES: BadgeAppearance[] = ['soft', 'solid', 'outline'];

const ITEM = findShowcaseItem('button-badge')!;

export function ButtonBadgeDemo() {
  const [variant, setVariant] = useState<ButtonVariant>('primary');
  const [size, setSize] = useState<ButtonSize>('md');
  const [disabled, setDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [clicks, setClicks] = useState(0);
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const iconColor =
    variant === 'secondary' ? theme.colors.text : variant === 'ghost' ? theme.colors.accent : theme.colors.accentText;

  const controls = (
    <>
      <View style={styles.controlGroup}>
        <ThemedText type="caption" themeColor="textMuted">
          Variante
        </ThemedText>
        <SegmentedControl
          value={variant}
          onChange={setVariant}
          options={[
            { value: 'primary', label: 'Primary' },
            { value: 'secondary', label: 'Secondary' },
            { value: 'ghost', label: 'Ghost' },
            { value: 'danger', label: 'Danger' },
          ]}
        />
      </View>

      <View style={styles.controlGroup}>
        <ThemedText type="caption" themeColor="textMuted">
          Tamanho
        </ThemedText>
        <SegmentedControl
          value={size}
          onChange={setSize}
          options={[
            { value: 'sm', label: 'SM' },
            { value: 'md', label: 'MD' },
            { value: 'lg', label: 'LG' },
          ]}
        />
      </View>

      <View style={styles.toggleRow}>
        <ThemedText type="small" themeColor="textSecondary">
          Estado desabilitado: {disabled ? 'Sim' : 'Não'}
        </ThemedText>
        <Button
          size="sm"
          variant="secondary"
          label={disabled ? 'Habilitar' : 'Desabilitar'}
          onPress={() => setDisabled((prev) => !prev)}
        />
      </View>

      <View style={styles.toggleRow}>
        <ThemedText type="small" themeColor="textSecondary">
          Carregando: {loading ? 'Sim' : 'Não'}
        </ThemedText>
        <Button
          size="sm"
          variant="secondary"
          label={loading ? 'Parar' : 'Carregar'}
          onPress={() => setLoading((prev) => !prev)}
        />
      </View>
    </>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stageRow}>
        <Button
          label="Executar ação"
          variant={variant}
          size={size}
          disabled={disabled}
          loading={loading}
          rightIcon={<Icon name="arrow-right" size={16} color={iconColor} />}
          onPress={() => setClicks((c) => c + 1)}
        />
        <Badge variant="primary" dot>{`Cliques: ${clicks}`}</Badge>
      </View>
      <Button label="Largura total" variant="secondary" fullWidth />

      <Divider spacing="sm" />

      <View style={styles.badgeBlock}>
        <ThemedText type="caption" themeColor="textMuted">
          Badge: variant × appearance
        </ThemedText>
        {BADGE_APPEARANCES.map((appearance) => (
          <View key={appearance} style={styles.badgeRow}>
            {BADGE_VARIANTS.map((variant) => (
              <Badge key={variant} variant={variant} appearance={appearance} shape={appearance === 'outline' ? 'square' : 'pill'}>
                {variant}
              </Badge>
            ))}
          </View>
        ))}
      </View>
    </PlaygroundFrame>
  );
}
