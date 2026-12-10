import Constants from 'expo-constants';
import { View } from 'react-native';

import { APP_NAME } from '@/core/constants/app';
import { ScreenLayout } from '@/layouts';
import {
  Divider,
  ListRow,
  ListSection,
  SegmentedControl,
  type SegmentedControlOption,
  ThemedText,
} from '@/shared/components/ui';
import { useStyles, useThemeMode } from '@/shared/hooks';
import type { ThemePreference } from '@/styles';

import { createStyles } from './styles.module';

const THEME_OPTIONS: SegmentedControlOption<ThemePreference>[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
];

export function SettingsScreen() {
  const { mode, preference, setPreference } = useThemeMode();
  const styles = useStyles(createStyles);
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <ScreenLayout contentContainerStyle={styles.layoutContent}>
      <View style={styles.header}>
        <ThemedText type="title">Configurações</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Personalize a aparência e consulte informações do {APP_NAME}.
        </ThemedText>
      </View>

      <ListSection title="Aparência">
        <View style={styles.themePickerContainer}>
          <ThemedText type="smallBold">Tema do aplicativo</ThemedText>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={preference}
            onChange={setPreference}
          />
        </View>
      </ListSection>

      <ListSection title="Sobre">
        <ListRow title="SDK" value={APP_NAME} />
        <Divider spacing="none" />
        <ListRow title="Versão" value={`v${appVersion}`} />
        <Divider spacing="none" />
        <ListRow title="Tema ativo" value={mode === 'dark' ? 'Escuro' : 'Claro'} />
      </ListSection>

      <ThemedText type="caption" themeColor="textMuted" style={styles.footerNote}>
        {APP_NAME}
      </ThemedText>
    </ScreenLayout>
  );
}
