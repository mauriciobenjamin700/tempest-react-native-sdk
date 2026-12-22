import { useState } from 'react';
import { View } from 'react-native';

import { ScreenLayout } from '../../layouts/ScreenLayout';
import { PROFILE_PAGE_MESSAGES } from '../../services/i18n/messages/profilePage';
import { useTempestText } from '../../services/i18n/useTempestText';
import { Avatar } from '../../shared/components/ui/Avatar';
import { Button } from '../../shared/components/ui/Button';
import { Card } from '../../shared/components/ui/Card';
import { ConfirmDialog } from '../../shared/components/ui/ConfirmDialog';
import { ListTile } from '../../shared/components/ui/ListTile';
import { ThemedText } from '../../shared/components/ui/ThemedText';
import { useStyles } from '../../shared/hooks/useStyles';

import { createStyles } from './styles.module';
import type { ProfilePageProps } from './types';

/**
 * Ready-made profile screen with avatar (initials fallback), user summary,
 * grouped action sections, edit button and optional sign-out confirmation.
 *
 * Works purely from props so apps can wire it to `/auth` or any store.
 */
export function ProfilePage({
  user,
  sections = [],
  onEdit,
  editLabel,
  onSignOut,
  signOutLabel,
  confirmSignOut = true,
  signOutTitle,
  signOutDescription,
  signOutConfirmLabel,
  signOutCancelLabel,
  locale,
  style,
}: ProfilePageProps) {
  const text = useTempestText(PROFILE_PAGE_MESSAGES, locale);
  const signOutText = signOutLabel ?? text.t('tempest.profilePage.signOut');
  const styles = useStyles(createStyles);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSignOutPress = () => {
    if (!onSignOut) return;
    if (confirmSignOut) {
      setConfirmOpen(true);
      return;
    }
    onSignOut();
  };

  return (
    <ScreenLayout style={style} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Avatar uri={user.avatarUrl} name={user.name} size="lg" testID="profile-avatar" />
        <View style={styles.headerText}>
          <ThemedText type="heading">{user.name}</ThemedText>
          {user.email ? (
            <ThemedText type="small" themeColor="textSecondary">
              {user.email}
            </ThemedText>
          ) : null}
          {user.subtitle ? (
            <ThemedText type="caption" themeColor="textMuted">
              {user.subtitle}
            </ThemedText>
          ) : null}
        </View>
        {onEdit ? (
          <Button label={editLabel ?? text.t('tempest.profilePage.edit')} onPress={onEdit} variant="secondary" size="sm" />
        ) : null}
      </View>

      {sections.map((section, sectionIndex) => (
        <View key={section.title ?? `section-${sectionIndex}`} style={styles.section}>
          {section.title ? (
            <ThemedText type="caption" themeColor="textMuted" style={styles.sectionTitle}>
              {section.title}
            </ThemedText>
          ) : null}
          <Card style={styles.sectionCard}>
            {section.items.map((item) => (
              <ListTile
                key={item.id}
                title={item.label}
                subtitle={item.subtitle}
                value={item.value}
                leftSlot={item.icon}
                onPress={item.onPress}
              />
            ))}
          </Card>
        </View>
      ))}

      {onSignOut ? (
        <Button
          label={signOutText}
          onPress={handleSignOutPress}
          variant="secondary"
          size="md"
          style={styles.signOutButton}
        />
      ) : null}

      {onSignOut && confirmSignOut ? (
        <ConfirmDialog
          open={confirmOpen}
          title={signOutTitle ?? text.t('tempest.profilePage.signOutTitle')}
          description={signOutDescription ?? text.t('tempest.profilePage.signOutDescription')}
          confirmLabel={signOutConfirmLabel ?? signOutText}
          cancelLabel={signOutCancelLabel}
          locale={locale}
          variant="danger"
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false);
            onSignOut();
          }}
        />
      ) : null}
    </ScreenLayout>
  );
}
