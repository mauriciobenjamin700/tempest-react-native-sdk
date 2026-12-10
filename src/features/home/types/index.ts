import type { ReactNode } from 'react';

export type HomeQuickAction = {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: ReactNode;
  onPress?: () => void;
};

export type HomeShellScreenProps = {
  appName?: string;
  subtitle?: string;
  quickActions?: HomeQuickAction[];
  headerRight?: ReactNode;
  children?: ReactNode;
};
