import { type Href, useRouter } from 'expo-router';
import { View } from 'react-native';

import { useStyles, useThemeMode, useUserPreferences } from 'tempest-react-native-sdk';
import { HomeShellScreen, type HomeQuickAction } from 'tempest-react-native-sdk/screens';
import { ListTile } from 'tempest-react-native-sdk/ui';
import { Badge, Button, Card, Divider, ListSection, ThemedText } from 'tempest-react-native-sdk/ui';

import { SHOWCASE_REGISTRY } from '../../data/registry';
import { createStyles } from './styles.module';

export function OverviewScreen() {
  const router = useRouter();
  const styles = useStyles(createStyles);
  const { mode, toggleMode } = useThemeMode();
  const { themePreference, hasCompletedOnboarding } = useUserPreferences();

  const quickActions: HomeQuickAction[] = [
    {
      id: 'components',
      title: 'Catálogo de Componentes',
      subtitle: 'Primitivas UI, overlays e tokens ao vivo',
      badge: `${SHOWCASE_REGISTRY.length} demos`,
      onPress: () => router.push('/(tabs)/components' as Href),
    },
    {
      id: 'flows',
      title: 'App Flows & Shells',
      subtitle: 'Onboarding, HomeShell, Settings e Câmera',
      badge: '4 flows',
      onPress: () => router.push('/(tabs)/flows' as Href),
    },
    {
      id: 'camera',
      title: 'Câmera Híbrida',
      subtitle: 'useCamera() + CameraPreview com QR',
      badge: 'Adapter',
      onPress: () => router.push('/components/camera' as Href),
    },
    {
      id: 'settings',
      title: 'Preferências',
      subtitle: 'Perfil, tema persistido e onboarding',
      badge: themePreference,
      onPress: () => router.push('/(tabs)/settings' as Href),
    },
  ];

  return (
    <HomeShellScreen
      appName="Tempest SDK"
      subtitle="Design System estilo shadcn, App Shells e módulos nativos desacoplados."
      quickActions={quickActions}
      headerRight={
        <Button
          size="sm"
          variant="secondary"
          label={mode === 'dark' ? 'Tema Claro' : 'Tema Escuro'}
          onPress={toggleMode}
        />
      }>
      <View style={styles.stack}>
        <Card variant="outlined" padding="md">
          <View style={styles.cardHeader}>
            <ThemedText type="smallBold">Arquitetura em Camadas</ThemedText>
            <Badge label="SDK v1" tone="accent" />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Primitivas puras em shared/components/ui, composites isolados como
            BottomSheet e CameraPreview, e serviços via adapters testáveis.
          </ThemedText>
          <View style={styles.pillRow}>
            <Badge label={`Tema: ${mode}`} tone="neutral" />
            <Badge
              label={hasCompletedOnboarding ? 'Onboarding OK' : 'Primeiro acesso'}
              tone={hasCompletedOnboarding ? 'success' : 'warning'}
            />
          </View>
        </Card>

        <ListSection
          title="Destaques do Catálogo"
          footer="Toque para abrir o playground interativo.">
          {SHOWCASE_REGISTRY.slice(0, 4).map((item, index) => (
            <View key={item.slug}>
              <ListTile
                title={item.name}
                subtitle={item.description}
                value={item.category}
                showChevron
                onPress={() => router.push(`/components/${item.slug}` as Href)}
              />
              {index < 3 ? <Divider spacing="none" /> : null}
            </View>
          ))}
        </ListSection>
      </View>
    </HomeShellScreen>
  );
}
