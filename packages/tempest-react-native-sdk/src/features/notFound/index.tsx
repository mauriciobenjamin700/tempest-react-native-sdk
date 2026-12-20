import { type Href, usePathname, useRouter } from 'expo-router';
import { View } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { Button } from '../../shared/components/ui/Button';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';

import { createStyles } from './styles.module';
import type { NotFoundPageProps } from './types';

const DEFAULT_TITLE = 'Página não encontrada';
const DEFAULT_DESCRIPTION = 'O endereço solicitado não existe ou foi movido.';
const DEFAULT_HOME_LABEL = 'Voltar ao início';
const DEFAULT_BACK_LABEL = 'Voltar';

/**
 * Ready-made screen for unmatched routes (`src/app/+not-found.tsx`).
 *
 * Reuses `ScreenLayout`, `EmptyState` and `Button` with safe-area insets.
 * Shows the secondary "Voltar" button only when `onGoBack` is provided or
 * `router.canGoBack()` reports history.
 *
 * @example
 * export default function NotFound() {
 *   return <NotFoundPage showPath />;
 * }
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
  const router = useRouter();
  const pathname = usePathname();
  const resolvedPath = path ?? pathname;
  const canGoBack = Boolean(showBack && (onGoBack || router.canGoBack()));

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
      <EmptyState
        icon={icon}
        title={title}
        description={description}
        actionLabel={homeLabel}
        onAction={handleGoHome}
      />
      {showPath && resolvedPath ? (
        <View style={styles.pathBadge} accessibilityLabel={`Caminho: ${resolvedPath}`}>
          <ThemedText type="caption" themeColor="textMuted" style={styles.pathText}>
            {resolvedPath}
          </ThemedText>
        </View>
      ) : null}
      {canGoBack ? (
        <Button
          label={backLabel}
          onPress={handleGoBack}
          variant="secondary"
          size="md"
          style={styles.backButton}
        />
      ) : null}
    </ScreenLayout>
  );
}
