import { useState } from 'react';
import { View } from 'react-native';

import { type AppTheme, useStyles, useTheme } from 'tempest-react-native-sdk';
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
  Switch,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const BADGE_VARIANTS: BadgeVariant[] = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'];
const BADGE_APPEARANCES: BadgeAppearance[] = ['soft', 'solid', 'outline'];
const BUTTON_VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'danger', 'success', 'ghost', 'soft', 'outline', 'link'];
const BUTTON_SIZES: ButtonSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const ITEM = findShowcaseItem('button-badge')!;

/**
 * Icon color that matches the label of each variant: React Native does not
 * inherit text color, so an icon inside a button gets it explicitly.
 */
function iconColor(theme: AppTheme, variant: ButtonVariant): string {
  const { colors } = theme;
  const table: Record<ButtonVariant, string> = {
    primary: colors.primaryOnSolid,
    secondary: colors.text,
    danger: colors.dangerOnSolid,
    success: colors.successOnSolid,
    ghost: colors.accent,
    soft: colors.primaryOnSoft,
    outline: colors.primary,
    link: colors.primary,
  };
  return table[variant];
}

export function ButtonBadgeDemo() {
  const [size, setSize] = useState<ButtonSize>('md');
  const [pill, setPill] = useState(false);
  const [iconOnly, setIconOnly] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [clicks, setClicks] = useState(0);
  const styles = useStyles(createStyles);
  const theme = useTheme();

  const controls = (
    <>
      <View style={styles.controlGroup}>
        <ThemedText type="caption" themeColor="textMuted">
          Tamanho
        </ThemedText>
        <SegmentedControl
          value={size}
          onChange={setSize}
          options={BUTTON_SIZES.map((value) => ({ value, label: value.toUpperCase() }))}
        />
      </View>
      <Switch label="Pílula (pill)" checked={pill} onChange={setPill} />
      <Switch label="Só ícone (iconOnly)" checked={iconOnly} onChange={setIconOnly} />
      <Switch label="Desabilitado" checked={disabled} onChange={setDisabled} />
      <Switch label="Carregando" checked={loading} onChange={setLoading} />
    </>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stageRow}>
        {BUTTON_VARIANTS.map((variant) => (
          <Button
            key={variant}
            label={variant}
            variant={variant}
            size={size}
            pill={pill}
            iconOnly={iconOnly}
            disabled={disabled}
            loading={loading}
            rightIcon={<Icon name="arrow-right" size={16} color={iconColor(theme, variant)} />}
            onPress={() => setClicks((c) => c + 1)}
          />
        ))}
      </View>
      <Badge variant="primary" dot>{`Cliques: ${clicks}`}</Badge>
      <Button label="Largura total" variant="secondary" size={size} pill={pill} fullWidth />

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
