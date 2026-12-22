import { type ComponentRef, type Ref, useState } from 'react';
import {
  Pressable,
  type StyleProp,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';

import { PICKER_MESSAGES } from '../internal/picker/messages';
import { ClearIcon, SearchIcon } from './icons';
import { createStyles } from './styles.module';

/**
 * Props of {@link SearchBar}. Same API as the web SDK `SearchBarProps`
 * (`value`, `onChange(value)`, `onClear`, `fullWidth`, `placeholder`), with
 * the `TextInput` props in place of the `<input>` attributes. Divergences:
 * `wrapperClassName` → `containerStyle`; `className` → `style` (the input);
 * `onChangeText` is replaced by `onChange`.
 */
export type SearchBarProps = Omit<TextInputProps, 'value' | 'onChange' | 'onChangeText'> & {
  value: string;
  onChange: (value: string) => void;
  /** Called after the clear button empties the field. */
  onClear?: () => void;
  /** Style of the outer wrapper (web `wrapperClassName`). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Stretch to the container width, removing the 360 pt cap. Default `false`. */
  fullWidth?: boolean;
  /** Ref to the inner `TextInput` (web `forwardRef` to `<input>`). */
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

/**
 * Search input with a magnifier icon and a clear button. Controlled: pass
 * `value` and `onChange`. The input has `role="searchbox"` and the search
 * return key; the clear button (`Limpar busca`) appears while there is text,
 * empties the field and calls `onClear`. Default placeholder `Buscar...`
 * (PT-BR, as the web SDK; the `I18nProvider` catalog is not read yet).
 *
 * @example
 * <SearchBar value={query} onChange={setQuery} fullWidth />
 */
export function SearchBar({
  value,
  onChange,
  onClear,
  containerStyle,
  fullWidth = false,
  placeholder,
  style,
  onFocus,
  onBlur,
  ref,
  ...props
}: SearchBarProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const [focused, setFocused] = useState(false);

  function handleClear(): void {
    onChange('');
    onClear?.();
  }

  return (
    <View
      style={[
        styles.wrapper,
        fullWidth && styles.fullWidth,
        focused && styles.focused,
        containerStyle,
      ]}>
      <SearchIcon color={theme.colors.textMuted} />
      <TextInput
        ref={ref}
        role="searchbox"
        inputMode="search"
        enterKeyHint="search"
        returnKeyType="search"
        autoCorrect={false}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? PICKER_MESSAGES.searchBarPlaceholder}
        placeholderTextColor={theme.colors.textMuted}
        accessibilityLabel={props.accessibilityLabel ?? placeholder ?? PICKER_MESSAGES.searchBarLabel}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, style]}
        {...props}
      />
      {value && props.editable !== false ? (
        <Pressable
          role="button"
          accessibilityLabel={PICKER_MESSAGES.searchBarClear}
          hitSlop={8}
          onPress={handleClear}
          style={({ pressed }) => [styles.clear, pressed && styles.clearPressed]}>
          <ClearIcon color={theme.colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}
