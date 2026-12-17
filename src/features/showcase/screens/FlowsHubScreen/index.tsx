import { type Href, useRouter } from 'expo-router';
import { View } from 'react-native';

import { ScreenLayout } from '@/layouts';
import { Badge, Button, Card, ThemedText } from '@/shared/components/ui';
import { useCamera, useStyles } from '@/shared/hooks';
import { useUserPreferences } from '@/store';

import { createStyles } from './styles.module';

export function FlowsHubScreen() {
  const router = useRouter();
  const styles = useStyles(createStyles);
  const {
    hasCompletedOnboarding,
    themePreference,
    userProfile,
    resetOnboarding,
  } = useUserPreferences();
  const camera = useCamera();

  const handleReplayOnboarding = async () => {
    await resetOnboarding();
    router.push('/onboarding' as Href);
  };

  return (
    <ScreenLayout edges={['top', 'left', 'right']}>
      <View style={styles.stack}>
        <View style={styles.header}>
          <ThemedText type="subtitle">App Flows & Shells</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Templates prontos do Tempest SDK integrados ao storage, tema e câmera.
          </ThemedText>
        </View>

        <Card variant="outlined" padding="md">
          <View style={styles.cardBody}>
            <View style={styles.cardHeader}>
              <ThemedText type="heading">Onboarding (3 Passos)</ThemedText>
              <Badge
                label={hasCompletedOnboarding ? 'Concluído' : 'Pendente'}
                tone={hasCompletedOnboarding ? 'success' : 'warning'}
              />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Fluxo paginado com StepIndicator, swipe nativo/Web e gate de primeiro acesso hidratado.
            </ThemedText>
            <View style={styles.actionsRow}>
              <Button
                size="sm"
                label="Abrir Onboarding"
                onPress={() => router.push('/onboarding' as Href)}
              />
              <Button
                size="sm"
                variant="secondary"
                label="Resetar & Rever"
                onPress={() => void handleReplayOnboarding()}
              />
            </View>
          </View>
        </Card>

        <Card variant="outlined" padding="md">
          <View style={styles.cardBody}>
            <View style={styles.cardHeader}>
              <ThemedText type="heading">HomeShell</ThemedText>
              <Badge label={userProfile.displayName} tone="accent" />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Saudação personalizada com Avatar, grid de QuickActionCard e slot children configurável.
            </ThemedText>
            <View style={styles.actionsRow}>
              <Button
                size="sm"
                variant="secondary"
                label="Abrir Overview"
                onPress={() => router.push('/(tabs)' as Href)}
              />
            </View>
          </View>
        </Card>

        <Card variant="outlined" padding="md">
          <View style={styles.cardBody}>
            <View style={styles.cardHeader}>
              <ThemedText type="heading">SettingsShell</ThemedText>
              <Badge label={`Tema: ${themePreference}`} tone="neutral" />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Edição de perfil via ModalSheet, tema Claro/Escuro/Sistema persistido e replay de onboarding.
            </ThemedText>
            <View style={styles.actionsRow}>
              <Button
                size="sm"
                variant="secondary"
                label="Abrir Settings"
                onPress={() => router.push('/(tabs)/settings' as Href)}
              />
            </View>
          </View>
        </Card>

        <Card variant="outlined" padding="md">
          <View style={styles.cardBody}>
            <View style={styles.cardHeader}>
              <ThemedText type="heading">Hybrid Camera</ThemedText>
              <Badge
                label={`Status: ${camera.status}`}
                tone={camera.status === 'granted' ? 'success' : 'accent'}
              />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              useCamera() via CameraAdapter injetável + CameraPreview com lifecycle seguro e QR scanner.
            </ThemedText>
            <View style={styles.actionsRow}>
              <Button
                size="sm"
                label="Abrir Playground de Câmera"
                onPress={() => router.push('/components/camera' as Href)}
              />
            </View>
          </View>
        </Card>
      </View>
    </ScreenLayout>
  );
}
