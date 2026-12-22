import type { ReactNode } from 'react';
import {
  Pressable,
  type StyleProp,
  Text,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { TAG_MESSAGES } from '../../../../services/i18n/messages/tag';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { createStyles } from './styles.module';

export type TagVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
export type TagSize = 'sm' | 'md' | 'lg';

/**
 * Props of {@link Tag}. Mirrors the web SDK `TagProps`; `className` and the
 * HTML span attributes are replaced by `style` plus the React Native `View` props.
 */
export type TagProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Visual variant. Default `'neutral'`. */
  variant?: TagVariant;
  /** Visual size. Default `'md'`. */
  size?: TagSize;
  /** When set, renders a close button that fires this callback. */
  onRemove?: () => void;
  /** Accessible label of the remove button; wins over the catalog. Default: `tempest.tag.remove`. */
  removeLabel?: string;
  /**
   * Tag content. Strings and numbers, including mixed runs such as
   * `Filtros ({count})`, are wrapped in a themed `Text`; elements render as-is.
   */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Removable chip for filter tokens, applied search filters and selected
 * entities. Different from `Badge` (status-only, not removable). Long text
 * wraps inside the tag (`maxWidth: '100%'` and `flexShrink: 1`) instead of
 * pushing the remove button outside the parent.
 *
 * Divergences from the web SDK: `className` becomes `style`; `removeLabel`
 * and `locale` are native additions;
 * the `info` variant uses the accent tokens because the theme has no `info` color.
 *
 * @example
 * <Tag variant="primary" onRemove={() => removeFilter('sao-paulo')}>São Paulo</Tag>
 */
export function Tag({
  variant = 'neutral',
  size = 'md',
  onRemove,
  removeLabel,
  locale,
  children,
  style,
  ...rest
}: TagProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(TAG_MESSAGES, locale);
  const textStyle = [styles.label, styles[`label_${size}`], styles[`text_${variant}`]];
  const content = renderTextChildren(children, textStyle);

  return (
    <View
      style={[styles.base, styles[`size_${size}`], styles[`variant_${variant}`], style]}
      {...rest}>
      {content}
      {onRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={removeLabel ?? text.t('tempest.tag.remove')}
          hitSlop={8}
          onPress={onRemove}
          style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}>
          <Text style={[styles.removeIcon, styles[`text_${variant}`]]}>×</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
