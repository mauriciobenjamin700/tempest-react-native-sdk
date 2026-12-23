import { View } from 'react-native';

import { useStyles, useTheme } from 'tempest-react-native-sdk';
import { Button, ThemedText } from 'tempest-react-native-sdk/ui';

import { createStyles } from './styles.module';

/** Card rendered inside a `ThemeScope`, styled from the forced scheme. */
export function ScopedCard() {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  return (
    <View style={styles.scopeCard}>
      <ThemedText type="smallBold">Tema forçado: {theme.mode}</ThemedText>
      <ThemedText type="caption" themeColor="textMuted">
        Mesmos overrides do app, esquema oposto.
      </ThemedText>
      <Button label="Ação" size="sm" />
    </View>
  );
}
