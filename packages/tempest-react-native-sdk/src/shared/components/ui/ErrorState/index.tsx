import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { ERROR_STATE_MESSAGES } from '../../../../services/i18n/messages/errorState';
import type { TempestLocale } from '../../../../services/i18n/tempestLocale';
import { useTempestText } from '../../../../services/i18n/useTempestText';

import { Button } from '../Button';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

const ABORT_LIKE_NAMES: ReadonlySet<string> = new Set([
  'AbortError',
  'SessionSupersededError',
  'ResumableUploadSupersededError',
]);

/**
 * Tells an abort from a failure by the error `name`, not `instanceof`, so it
 * works on React Native runtimes without `DOMException`. Ported from the web
 * SDK's `isAbortLikeError`.
 */
function isAbortLikeError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const name: unknown = (error as { name?: unknown }).name;
  return typeof name === 'string' && ABORT_LIKE_NAMES.has(name);
}

/**
 * Props of {@link ErrorState}. Mirrors the web SDK `ErrorStateProps`.
 *
 * Platform divergences: `className` becomes `style`; `title` and
 * `description` are strings (rendered inside `ThemedText`); the extra
 * `locale` prop picks the built-in table. Text props win over the catalog.
 */
export type ErrorStateProps = {
  /** Heading. Default: `tempest.errorState.title` ("Algo deu errado" / "Something went wrong"). */
  title?: string;
  /** Body text. Default: `tempest.errorState.description`; pass `""` to hide. */
  description?: string;
  /** Shows a secondary retry button that calls this when pressed. */
  onRetry?: () => void;
  /** Retry button label. Default: `tempest.errorState.retry` ("Tentar novamente" / "Try again"). */
  retryLabel?: string;
  /** Language of the built-in texts. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Replaces the default warning-triangle icon. Text content is wrapped in a `Text`. */
  icon?: ReactNode;
  /**
   * The caught error this state reports. When it is an abort (`AbortError`,
   * `SessionSupersededError`, `ResumableUploadSupersededError`) the component
   * renders nothing, since the stop was intentional.
   */
  error?: unknown;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Error placeholder with an optional retry CTA, laid out like `EmptyState`.
 * Use it when a request fails. Passing an aborted `error` renders nothing.
 *
 * @example
 * <ErrorState description="Não foi possível carregar" onRetry={refetch} />
 */
export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  icon,
  error,
  locale,
  style,
  testID,
}: ErrorStateProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const text = useTempestText(ERROR_STATE_MESSAGES, locale);

  if (isAbortLikeError(error)) {
    return null;
  }

  const resolvedDescription =
    description === undefined ? text.t('tempest.errorState.description') : description;

  return (
    <View testID={testID} style={[styles.container, style]}>
      <View style={styles.iconWrapper}>
        {icon != null ? (
          renderTextChildren(icon, styles.iconText)
        ) : (
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
            <Path
              d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              stroke={theme.colors.danger}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        )}
      </View>

      <View style={styles.textGroup}>
        <ThemedText type="heading" role="heading" style={styles.title}>
          {title ?? text.t('tempest.errorState.title')}
        </ThemedText>
        {resolvedDescription ? (
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.description}>
            {resolvedDescription}
          </ThemedText>
        ) : null}
      </View>

      {onRetry ? (
        <Button
          label={retryLabel ?? text.t('tempest.errorState.retry')}
          onPress={onRetry}
          variant="secondary"
          size="md"
          style={styles.action}
        />
      ) : null}
    </View>
  );
}
