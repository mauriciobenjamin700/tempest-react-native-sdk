import * as SplashScreen from 'expo-splash-screen';

import { AppProviders } from '@/core/providers/AppProviders';
import { AppTabs } from '@/app/layouts';
import { AnimatedSplashOverlay } from '@/shared/components';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AppProviders>
      <AnimatedSplashOverlay />
      <AppTabs />
    </AppProviders>
  );
}
