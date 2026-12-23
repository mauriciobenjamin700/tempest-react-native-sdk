import { View } from 'react-native';

import { PERMISSION_PAGE_MESSAGES } from '../../../services/i18n/messages/permissionPage';
import { useTempestText } from '../../../services/i18n/useTempestText';
import { PERMISSION_ICONS } from '../../../services/permissions/icons';
import { openAppSettings } from '../../../services/permissions/settings';
import { useStyles } from '../../hooks/useStyles';
import { useTheme } from '../../hooks/useTheme';

import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { Icon } from '../ui/Icon';
import { Modal } from '../ui/Modal';
import { ThemedText } from '../ui/ThemedText';
import { createStyles } from './styles.module';
import type { PermissionPromptLabels, PermissionPromptProps } from './types';
import { type PermissionDriverLoader, usePromptFlow } from './usePromptFlow';

/** Props of {@link PromptSurface}: the public props plus how to build the default driver. */
export type PromptSurfaceProps = PermissionPromptProps & {
  loadDriver: PermissionDriverLoader;
};

/**
 * The prompt itself, with the default driver injected: `PermissionPrompt`
 * binds it to the lazily loaded Expo modules, while the SDK integrations
 * (push, geolocation, recorder, camera) always pass their own `driver` and
 * so do not pull every permission peer into their subpath.
 */
export function PromptSurface({
  permission,
  open,
  onClose,
  onResult,
  onError,
  presentation = 'sheet',
  icon,
  title,
  rationale,
  labels,
  locale,
  driver,
  loadDriver,
  testID,
}: PromptSurfaceProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const text = useTempestText(PERMISSION_PAGE_MESSAGES, locale);
  const { phase, allow, dismiss } = usePromptFlow({
    permission,
    loadDriver,
    open,
    driver,
    onResult,
    onError,
    onClose,
  });
  const blocked = phase === 'blocked';
  const requesting = phase === 'requesting';
  const visible = phase === 'ask' || requesting || blocked;
  const label = (key: keyof PermissionPromptLabels): string =>
    labels?.[key] ?? text.t(key === 'notNow' ? 'tempest.permission.notNow' : `tempest.permission.${key}`);
  const heading = title ?? text.t(`tempest.permission.${permission}.title`);
  const handleClose = (): void => {
    if (!requesting) dismiss();
  };

  const body = (
    <View style={styles.body} testID={testID ? `${testID}-body` : undefined}>
      <View style={styles.badge}>
        {icon ?? <Icon name={PERMISSION_ICONS[permission]} size={32} color={theme.colors.accent} />}
      </View>
      <View style={styles.texts}>
        <ThemedText type="heading" role="heading" style={styles.centered}>
          {heading}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
          {rationale ?? text.t(`tempest.permission.${permission}.${blocked ? 'denied' : 'rationale'}`)}
        </ThemedText>
      </View>
    </View>
  );

  const actions = (
    <View style={styles.actions}>
      <Button
        label={blocked ? label('settings') : label('allow')}
        variant="primary"
        fullWidth
        loading={requesting}
        onPress={blocked ? openAppSettings : () => void allow()}
      />
      <Button label={label('notNow')} variant="ghost" fullWidth disabled={requesting} onPress={dismiss} />
    </View>
  );

  if (presentation === 'dialog') {
    return (
      <Modal
        open={visible}
        onClose={handleClose}
        size="sm"
        aria-label={heading}
        hideCloseButton
        closeOnBackdrop={!requesting}
        closeOnEsc={!requesting}
        locale={locale}
        footer={actions}
        testID={testID}>
        {body}
      </Modal>
    );
  }

  return (
    <Drawer
      open={visible}
      onClose={handleClose}
      placement="bottom"
      showHandle
      fitContent
      aria-label={heading}
      hideCloseButton
      closeOnBackdrop={!requesting}
      closeOnEsc={!requesting}
      locale={locale}
      footer={actions}
      testID={testID}>
      {body}
    </Drawer>
  );
}
