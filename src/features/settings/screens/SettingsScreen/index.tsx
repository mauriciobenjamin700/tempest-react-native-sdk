import Constants from 'expo-constants';
import { type Href, useRouter } from 'expo-router';

import { APP_NAME } from '@/core/constants/app';
import { Divider, ListRow, ListSection } from '@/shared/components/ui';
import { useThemeMode } from '@/shared/hooks';

import { SettingsShellScreen } from '../SettingsShellScreen';

const ONBOARDING_ROUTE = '/onboarding' as Href;

export function SettingsScreen() {
  const router = useRouter();
  const { mode } = useThemeMode();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <SettingsShellScreen
      subtitle={`Personalize seu perfil, tema e informações do ${APP_NAME}.`}
      appVersion={appVersion}
      onReplayOnboarding={() => router.replace(ONBOARDING_ROUTE)}
      extraSections={
        <ListSection title="SDK">
          <ListRow title="Pacote" value={APP_NAME} />
          <Divider spacing="none" />
          <ListRow title="Tema ativo" value={mode === 'dark' ? 'Escuro' : 'Claro'} />
        </ListSection>
      }
      footerNote={APP_NAME}
    />
  );
}
