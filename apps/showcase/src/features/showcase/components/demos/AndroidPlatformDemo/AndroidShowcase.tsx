import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  MaterialChipGroup,
  MaterialDatePicker,
  MaterialFloatingActionButton,
  MaterialSnackbarProvider,
  showAndroidToast,
  useAndroidBackHandler,
  useMaterialSnackbar,
  useMaterialYouColors,
} from 'tempest-react-native-sdk/android';
import { useStyles } from 'tempest-react-native-sdk';
import { Badge, Button, Switch, ThemedText } from 'tempest-react-native-sdk/ui';

import { createStyles } from './styles.module';

const SWATCH_ROLES = ['primary', 'primaryContainer', 'secondary', 'tertiary', 'surfaceContainerHigh', 'error'] as const;

const CHIP_OPTIONS = [
  { value: 'water', label: 'Água' },
  { value: 'fire', label: 'Fogo' },
  { value: 'grass', label: 'Planta' },
];

/**
 * Body of the Android demo. Lives in its own file so the guarded components
 * only mount after the platform check in the demo entry.
 */
function AndroidShowcaseBody() {
  const styles = useStyles(createStyles);
  const { colors, isDynamic } = useMaterialYouColors();
  const { show } = useMaterialSnackbar();
  const [date, setDate] = useState('');
  const [tags, setTags] = useState<string | string[]>(['water']);
  const [trapBack, setTrapBack] = useState(false);
  const [backCount, setBackCount] = useState(0);

  useAndroidBackHandler(
    () => {
      setBackCount((count) => count + 1);
      return true;
    },
    { enabled: trapBack }
  );

  return (
    <View style={styles.stack}>
      <View style={styles.section}>
        <ThemedText type="smallBold">Material You</ThemedText>
        <Badge label={isDynamic ? 'Cores do papel de parede' : 'Paleta base Material 3'} variant="primary" />
        <View style={styles.row}>
          {SWATCH_ROLES.map((role) => (
            <View
              key={role}
              accessibilityLabel={role}
              style={[styles.swatch, { backgroundColor: colors?.[role] }]}
            />
          ))}
        </View>
      </View>
      <MaterialDatePicker label="Data (Compose)" value={date} onChange={setDate} helperText={date || 'Nenhuma data'} />
      <MaterialChipGroup type="multiple" options={CHIP_OPTIONS} value={tags} onValueChange={setTags} accessibilityLabel="Tipos" />
      <View style={styles.row}>
        <Button
          size="sm"
          label="Snackbar"
          onPress={() =>
            void show({ message: 'Item removido', actionLabel: 'Desfazer' }).then((result) =>
              showAndroidToast(result === 'actionPerformed' ? 'Desfeito' : 'Fechado')
            )
          }
        />
        <Button size="sm" variant="secondary" label="Toast" onPress={() => showAndroidToast('Olá do ToastAndroid')} />
        <MaterialFloatingActionButton
          position="none"
          icon={<Text style={styles.fabIcon}>+</Text>}
          label="Novo"
          onPress={() => showAndroidToast('FAB pressionado')}
        />
      </View>
      <Switch label="Interceptar o botão voltar" checked={trapBack} onChange={setTrapBack} />
      <ThemedText type="caption">Voltar interceptado: {backCount}</ThemedText>
    </View>
  );
}

/**
 * Android-only showcase: Material You palette, Compose pickers/chips,
 * snackbar, toast, FAB and back handler. Only rendered on Android.
 */
export function AndroidShowcase() {
  return (
    <MaterialSnackbarProvider>
      <AndroidShowcaseBody />
    </MaterialSnackbarProvider>
  );
}
