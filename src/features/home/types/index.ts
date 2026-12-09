import type { SFSymbol } from 'expo-symbols';

import type { BadgeTone } from '@/shared/components';

export type FeatureSlotItem = {
  id: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  badgeTone: BadgeTone;
  icon: {
    ios: SFSymbol;
    android: string;
    web: string;
  };
};
