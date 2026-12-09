import { themes, type AppTheme } from '@/styles';

import { useColorScheme } from './useColorScheme';

export function useTheme(): AppTheme {
  const scheme = useColorScheme();
  return themes[scheme === 'dark' ? 'dark' : 'light'];
}
