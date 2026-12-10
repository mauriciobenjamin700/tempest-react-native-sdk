import { BoltCircleIcon } from '@solar-icons/react-native/bold/bolt-circle';
import { CameraIcon } from '@solar-icons/react-native/bold/camera';
import { Palette2Icon } from '@solar-icons/react-native/bold/palette-2';
import { type Href, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { OnboardingScreen, type OnboardingStep } from '@/features/onboarding';
import { useStyles, useTheme } from '@/shared/hooks';
import { useUserPreferences } from '@/store';
import type { AppTheme } from '@/styles';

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
    await completeOnboarding();
    router.replace('/(tabs)' as Href);
  }, [completeOnboarding, router]);

  return (
    <OnboardingScreen
      steps={steps}
      onComplete={() => void handleFinish()}
      onSkip={() => void handleFinish()}
    />
  );
}
