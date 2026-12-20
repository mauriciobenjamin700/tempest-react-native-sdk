import { type Href, useCanGoBack, usePathname, useRouter } from 'expo-router';
import { View } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { Button } from '../../shared/components/ui/Button';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Icon } from '../../shared/components/ui/Icon';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';

import { createStyles } from './styles.module';
import type { NotFoundPageProps } from './types';

const DEFAULT_TITLE = 'Página não encontrada';
const DEFAULT_DESCRIPTION = 'O endereço solicitado não existe ou foi movido.';
const DEFAULT_HOME_LABEL = 'Voltar ao início';
const DEFAULT_BACK_LABEL = 'Voltar';

/**
 * Ready-made screen for unmatched routes (`src/app/+not-found.tsx`).
 *
 * Groups the primary and secondary actions side by side below the optional
 * requested pathname badge, matching `ErrorPage`.
 */
export function NotFoundPage({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  icon,
  homeHref = '/',
  homeLabel = DEFAULT_HOME_LABEL,
  backLabel = DEFAULT_BACK_LABEL,
  showPath = false,
  path,
  onGoHome,
  onGoBack,
  showBack = true,
  style,
}: NotFoundPageProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const routerCanGoBack = useCanGoBack();
  const resolvedPath = path ?? pathname;
  const canGoBack = Boolean(showBack && (onGoBack || routerCanGoBack));
  const resolvedIcon =
    icon === undefined ? <Icon name="search" size={32} color={theme.colors.accent} /> : icon;

  const handleGoHome = () => {
    if (onGoHome) {
      onGoHome();
      return;
    }
    router.replace(homeHref as Href);
  };

  const handleGoBack = () => {
    if (onGoBack) {
      onGoBack();
      return;
    }
    router.back();
  };

  return (
    <ScreenLayout style={style} contentContainerStyle={styles.container}>
      <EmptyState icon={resolvedIcon} title={title} description={description} />
      {showPath && resolvedPath ? (
        <View style={styles.pathBadge} accessibilityLabel={`Caminho: ${resolvedPath}`}>
          <ThemedText type="caption" themeColor="textMuted" style={styles.pathText}>
            {resolvedPath}
          </ThemedText>
        </View>
      ) : null}
      <View style={styles.actions}>
        <Button label={homeLabel} onPress={handleGoHome} variant="primary" size="md" />
        {canGoBack ? (
          <Button label={backLabel} onPress={handleGoBack} variant="secondary" size="md" />
        ) : null}
      </View>
    </ScreenLayout>
  );
}
