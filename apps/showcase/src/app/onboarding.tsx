import { BoltCircleIcon } from '@solar-icons/react-native/bold/bolt-circle';
import { CameraIcon } from '@solar-icons/react-native/bold/camera';
import { Palette2Icon } from '@solar-icons/react-native/bold/palette-2';
import { type Href, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { useStyles, useTheme, useUserPreferences } from 'tempest-react-native-sdk';
import { OnboardingScreen, type OnboardingStep } from 'tempest-react-native-sdk/screens';
import type { AppTheme } from 'tempest-react-native-sdk';

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    illustrationBadge: {
      width: 96,
      height: 96,
      borderRadius: theme.radius.xl,
      backgroundColor: theme.colors.accentTint,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
}

/**
 * Final onboarding route.
 *
 * Finishing (or skipping) always leaves the onboarding screen: navigation runs
 * in `finally`, so a rejected `completeOnboarding` cannot trap the user here.
 * The flag stays `true` in memory for the session (see
 * `UserPreferencesProvider`), so the `Stack.Protected` guard lets the
 * navigation through; the failure is logged and shown in an alert because the
 * flag will not survive a restart.
 */
export default function OnboardingRoute() {
  const router = useRouter();
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const { completeOnboarding } = useUserPreferences();

  const steps = useMemo<OnboardingStep[]>(
    () => [
      {
        id: 'welcome',
        badge: 'Tempest SDK',
        title: 'Bem-vindo ao Tempest SDK',
        description:
          'Uma fundação modular de App Shell para apps Expo e React Native com navegação, layouts responsivos e fluxos reutilizáveis.',
        illustration: (
          <View style={styles.illustrationBadge}>
            <BoltCircleIcon size={44} color={theme.colors.accent} />
          </View>
        ),
      },
      {
        id: 'primitives-theme',
        badge: 'Design System',
        title: 'Primitivas estilo shadcn & Tema',
        description:
          'Tokens semânticos extensíveis via createTheme, cache performático com useStyles e catálogo interativo para Web, Tablet e Mobile.',
        illustration: (
          <View style={styles.illustrationBadge}>
            <Palette2Icon size={44} color={theme.colors.accent} />
          </View>
        ),
      },
      {
        id: 'persistence-camera',
        badge: 'Native Ready',
        title: 'Persistência & Câmera Híbrida',
        description:
          'Preferências hidratadas sem flash de rota, StorageAdapter injetável, useCamera() e CameraPreview com lifecycle seguro.',
        illustration: (
          <View style={styles.illustrationBadge}>
            <CameraIcon size={44} color={theme.colors.accent} />
          </View>
        ),
      },
    ],
    [styles.illustrationBadge, theme.colors.accent]
  );

  const handleFinish = useCallback(async () => {
    try {
      await completeOnboarding();
    } catch (error) {
      console.warn('[onboarding] Failed to persist onboarding completion.', error);
      Alert.alert(
        'Não foi possível salvar',
        'Seu progresso vale para esta sessão, mas a apresentação pode aparecer de novo ao reabrir o app.'
      );
    } finally {
      router.replace('/(tabs)' as Href);
    }
  }, [completeOnboarding, router]);

  return (
    <OnboardingScreen
      steps={steps}
      onComplete={() => void handleFinish()}
      onSkip={() => void handleFinish()}
    />
  );
}
