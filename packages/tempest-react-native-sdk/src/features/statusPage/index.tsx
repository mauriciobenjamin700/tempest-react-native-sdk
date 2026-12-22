import { View } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';

import { createStyles } from './styles.module';
import type { StatusPageProps } from './types';

/**
 * Full-screen layout shared by `NotFoundPage`, `ErrorPage`, `ForceUpdatePage`
 * and `MaintenancePage`: centered icon bubble, header title, description,
 * optional meta pill, wrapping action buttons and extra content slot.
 *
 * Exported from `tempest-react-native-sdk/screens` so an app can build its own
 * status screens (offline, suspended account, empty workspace) with the same
 * visual rhythm.
 *
 * @example
 * <StatusPage
 *   icon={<Icon name="cloud-off" size={32} />}
 *   title="Sem conexão"
 *   description="Verifique sua internet e tente de novo."
 *   actions={<Button label="Tentar de novo" onPress={retry} />}
 * />
 */
export function StatusPage({
  icon,
  tone = 'neutral',
  title,
  description,
  meta,
  actions,
  alert = false,
  children,
  style,
  testID,
}: StatusPageProps) {
  const styles = useStyles(createStyles);
  const bubbleStyle =
    tone === 'danger'
      ? [styles.iconBubble, styles.iconBubbleDanger]
      : tone === 'warning'
        ? [styles.iconBubble, styles.iconBubbleWarning]
        : styles.iconBubble;

  const hasIcon = icon !== undefined && icon !== null;
  const hasDescription = description !== undefined && description !== null;
  const hasMeta = meta !== undefined && meta !== null && meta !== false;
  const hasActions = actions !== undefined && actions !== null && actions !== false;
  const hasChildren = children !== undefined && children !== null && children !== false;

  return (
    <ScreenLayout style={style} contentContainerStyle={styles.container}>
      <View
        style={styles.content}
        testID={testID}
        accessibilityRole={alert ? 'alert' : undefined}
        accessibilityLiveRegion={alert ? 'assertive' : undefined}
        role={alert ? 'alert' : undefined}
      >
        {hasIcon ? (
          <View
            style={bubbleStyle}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {icon}
          </View>
        ) : null}
        <ThemedText type="subtitle" accessibilityRole="header" style={styles.title}>
          {title}
        </ThemedText>
        {hasDescription ? (
          <ThemedText type="default" themeColor="textMuted" style={styles.description}>
            {description}
          </ThemedText>
        ) : null}
        {hasMeta ? <View style={styles.meta}>{meta}</View> : null}
        {hasActions ? <View style={styles.actions}>{actions}</View> : null}
        {hasChildren ? <View style={styles.extra}>{children}</View> : null}
      </View>
    </ScreenLayout>
  );
}

export type { StatusPageProps, StatusPageTone } from './types';
