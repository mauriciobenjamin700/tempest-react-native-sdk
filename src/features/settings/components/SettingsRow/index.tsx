import { type SFSymbol, SymbolView } from 'expo-symbols';
import { type ReactNode, useMemo } from 'react';
import { Pressable, type PressableProps, View } from 'react-native';

import { ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';

import { createStyles } from './styles.module';

export type SettingsRowProps = {
  title: string;
  subtitle?: string;
  value?: string;
  icon: {
    ios: SFSymbol;
    android: string;
    web: string;
  };
  iconTint?: string;
  rightSlot?: ReactNode;
  showChevron?: boolean;
  onPress?: PressableProps['onPress'];
};

export function SettingsRow({
  title,
  subtitle,
  value,
  icon,
  iconTint,
  rightSlot,
  showChevron = false,
  onPress,
}: SettingsRowProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const content = (
    <View style={styles.row}>
      <View style={styles.iconBox}>
        <SymbolView
          name={icon as Parameters<typeof SymbolView>[0]['name']}
          size={18}
          tintColor={iconTint ?? theme.colors.accent}
        />
      </View>

      <View style={styles.textGroup}>
        <ThemedText type="smallBold">{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.trailing}>
        {value ? (
          <ThemedText type="small" themeColor="textSecondary">
            {value}
          </ThemedText>
        ) : null}
        {rightSlot}
        {showChevron ? (
          <SymbolView
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            size={15}
            tintColor={theme.colors.textMuted}
          />
        ) : null}
      </View>
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => pressed && styles.rowPressed}>
      {content}
    </Pressable>
  );
}
