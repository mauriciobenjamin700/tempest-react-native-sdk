import { useEffect } from 'react';
import { BackHandler, Linking, Platform, View } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { Button } from '../../shared/components/ui/Button';
import { EmptyState } from '../../shared/components/ui/EmptyState';
import { Icon } from '../../shared/components/ui/Icon';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';
import { useTheme } from '../../shared/hooks/useTheme';

import { getNativeAppVersion, reloadOtaUpdate } from './runtime';
import { createStyles } from './styles.module';
import type { ForceUpdatePageProps } from './types';

const DEFAULT_TITLE = 'Atualização necessária';
const DEFAULT_DESCRIPTION =
  'Há uma nova versão disponível. Atualize o aplicativo para continuar usando todos os recursos.';
const DEFAULT_UPDATE_LABEL = 'Atualizar';
const DEFAULT_DISMISS_LABEL = 'Agora não';

/**
 * Full-screen update gate that directs users to the app store or reloads an
 * OTA update via `expo-updates` when available.
 *
 * Blocks the Android hardware back button while `dismissible` is `false`.
 */
export function ForceUpdatePage({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  icon,
  storeUrl,
  minimumVersion,
  currentVersion,
  updateLabel = DEFAULT_UPDATE_LABEL,
  dismissLabel = DEFAULT_DISMISS_LABEL,
  dismissible = false,
  onDismiss,
  onUpdate,
  preferOta = false,
  onError,
  style,
}: ForceUpdatePageProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const installedVersion = currentVersion ?? getNativeAppVersion();
  const resolvedIcon =
    icon === undefined ? <Icon name="download" size={32} color={theme.colors.accent} /> : icon;

  useEffect(() => {
    if (dismissible || Platform.OS !== 'android') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [dismissible]);

  const handleUpdate = async () => {
    try {
      if (onUpdate) {
        await onUpdate();
        return;
      }
      if (preferOta) {
        const reloaded = await reloadOtaUpdate();
        if (reloaded) return;
      }
      const targetUrl = Platform.OS === 'ios' ? storeUrl?.ios : storeUrl?.android;
      if (!targetUrl) return;
      try {
        await Linking.openURL(targetUrl);
      } catch (err) {
        if (
          Platform.OS === 'android' &&
          targetUrl.startsWith('market://') &&
          storeUrl?.androidFallback
        ) {
          await Linking.openURL(storeUrl.androidFallback);
          return;
        }
        throw err;
      }
    } catch (err) {
      onError?.(err);
    }
  };

  return (
    <ScreenLayout style={style} contentContainerStyle={styles.container}>
      <EmptyState icon={resolvedIcon} title={title} description={description} />
      {installedVersion || minimumVersion ? (
        <View style={styles.metaBadge}>
          <ThemedText type="caption" themeColor="textMuted">
            {[
              installedVersion ? `Atual: ${installedVersion}` : null,
              minimumVersion ? `Mínima: ${minimumVersion}` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </ThemedText>
        </View>
      ) : null}
      <View style={styles.actions}>
        <Button label={updateLabel} onPress={() => void handleUpdate()} variant="primary" size="md" />
        {dismissible && onDismiss ? (
          <Button label={dismissLabel} onPress={onDismiss} variant="secondary" size="md" />
        ) : null}
      </View>
    </ScreenLayout>
  );
}
