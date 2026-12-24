import Constants from 'expo-constants';
import { type Href, useRouter } from 'expo-router';

import { useThemeMode } from 'tempest-react-native-sdk';
import { SettingsShellScreen } from 'tempest-react-native-sdk/screens';
import { Divider, ListSection, ListTile } from 'tempest-react-native-sdk/ui';

const APP_NAME = 'Tempest SDK';
const ONBOARDING_ROUTE = '/onboarding' as Href;

/**
 * Settings tab of the showcase: `SettingsShellScreen` with the app version, an
 * "SDK" section (package name and active theme) and "Rever apresentação"
 * going back to `/onboarding`. Lives in the app because the brand and the
 * routes are the showcase's own.
 *
 * @returns The settings screen.
 */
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
          <ListTile title="Pacote" value={APP_NAME} />
          <Divider spacing="none" />
          <ListTile title="Tema ativo" value={mode === 'dark' ? 'Escuro' : 'Claro'} />
        </ListSection>
      }
      footerNote={APP_NAME}
    />
  );
}
