import { type ReactNode, useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { iconNames, normalizeIconName, validateIconName } from '@/services/icons';
import { useStyles } from '@/shared/hooks';

import { Icon } from '../Icon';
import { Input, type InputProps } from '../Input';
import { createStyles } from './styles.module';

/** Props of {@link IconPicker}. */
export type IconPickerProps = Omit<InputProps, 'value' | 'onChange' | 'onChangeText' | 'error'> & {
  /** The chosen slug. Always canonical (see `onChange`). */
  value: string;
  /** Fires with the canonical slug on every keystroke and on a suggestion tap. */
  onChange: (slug: string) => void;
  /** How many suggestions to render. Default `40`. */
  limit?: number;
  /** Size of the preview glyph, in px. Default `20`. */
  previewSize?: number;
  /** Overrides the message shown for a slug that does not exist. */
  invalidMessage?: string;
  /** Rendered in the preview box while nothing valid is chosen. */
  emptyPreview?: ReactNode;
};

/**
 * An icon field: a text input with a live preview and tappable suggestions.
 *
 * Mirrors `tempest-react-sdk`'s `IconPicker` (same props). Divergences: the
 * browser `<datalist>` becomes a horizontal row of suggestion chips, the
 * suggestions cover the slugs that render here (`iconNames` plus registered
 * ones are accepted), and invalid values are shown through the `Input` error
 * text instead of native form validity, since React Native has no `<form>`.
 *
 * @example
 * const [icon, setIcon] = useState('');
 * <IconPicker label="Ícone" value={icon} onChange={setIcon} />
 */
export function IconPicker({
  value,
  onChange,
  limit = 40,
  previewSize = 20,
  invalidMessage,
  emptyPreview = null,
  ...inputProps
}: IconPickerProps) {
  const styles = useStyles(createStyles);
  const error = validateIconName(value, invalidMessage);

  const suggestions = useMemo(() => {
    const query = normalizeIconName(value);
    const matches = query === '' ? iconNames : iconNames.filter((name) => name.includes(query));
    return matches.slice(0, limit);
  }, [value, limit]);

  const preview =
    error === undefined && value.trim() !== '' ? (
      <Icon name={value} size={previewSize} fallback={emptyPreview} />
    ) : (
      emptyPreview
    );

  return (
    <View style={styles.container}>
      <Input
        autoCapitalize="none"
        autoCorrect={false}
        {...inputProps}
        value={value}
        error={error}
        onChangeText={(text) => onChange(normalizeIconName(text))}
        leftSlot={
          <View
            style={styles.preview}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            {preview}
          </View>
        }
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.suggestions}
        keyboardShouldPersistTaps="handled">
        {suggestions.map((slug) => {
          const selected = slug === value;
          return (
            <Pressable
              key={slug}
              accessibilityRole="button"
              accessibilityLabel={slug}
              accessibilityState={{ selected }}
              onPress={() => onChange(slug)}
              style={[styles.chip, selected && styles.chipSelected]}>
              <Icon name={slug} size={16} />
              <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>{slug}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
