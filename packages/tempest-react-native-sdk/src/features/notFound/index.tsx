import { type Href, useCanGoBack, usePathname, useRouter } from 'expo-router';

import { Button } from '../../shared/components/ui/Button';
import { Icon } from '../../shared/components/ui/Icon';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';
import { NOT_FOUND_PAGE_MESSAGES } from '../../services/i18n/messages/notFoundPage';
import { useTempestText } from '../../services/i18n/useTempestText';
import { StatusPage } from '../statusPage';

import { createStyles } from './styles.module';
import type { NotFoundPageProps } from './types';

/**
 * Ready-made screen for unmatched routes (`src/app/+not-found.tsx`).
 *
 * Groups the primary and secondary actions side by side below the optional
 * requested pathname badge, matching `ErrorPage`.
 */
export function NotFoundPage({
  title,
  description,
  icon,
  homeHref = '/',
  homeLabel,
  backLabel,
  showPath = false,
  path,
  onGoHome,
  onGoBack,
  showBack = true,
  locale,
  style,
}: NotFoundPageProps) {
  const text = useTempestText(NOT_FOUND_PAGE_MESSAGES, locale);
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
    <StatusPage
      style={style}
      icon={resolvedIcon}
      title={title ?? text.t('tempest.notFound.title')}
      description={description ?? text.t('tempest.notFound.description')}
      meta={
        showPath && resolvedPath ? (
          <ThemedText
            type="caption"
            themeColor="textMuted"
            style={styles.pathText}
            accessibilityLabel={text.t('tempest.notFound.pathLabel', { path: resolvedPath })}
          >
            {resolvedPath}
          </ThemedText>
        ) : undefined
      }
      actions={
        <>
          <Button label={homeLabel ?? text.t('tempest.notFound.home')} onPress={handleGoHome} variant="primary" size="md" />
          {canGoBack ? (
            <Button label={backLabel ?? text.t('tempest.notFound.back')} onPress={handleGoBack} variant="secondary" size="md" />
          ) : null}
        </>
      }
    />
  );
}
