import { useState } from 'react';
import { View } from 'react-native';

import { EDIT_PROFILE_MESSAGES } from '../../../../services/i18n/messages/settings';
import { useTempestText } from '../../../../services/i18n/useTempestText';
import { BottomSheet } from '../../../../shared/components/BottomSheet';
import { Button } from '../../../../shared/components/ui/Button';
import { ErrorText } from '../../../../shared/components/ui/ErrorText';
import { Input } from '../../../../shared/components/ui/Input';
import { useStyles } from '../../../../shared/hooks/useStyles';
import { useUserPreferences } from '../../../../store/preferences';

import { createStyles } from './styles.module';
import type { EditProfileLabels, EditProfileModalProps } from './types';

export type { EditProfileLabels, EditProfileModalProps } from './types';

/**
 * Profile edit sheet.
 *
 * The form resets to the stored profile whenever the sheet opens and whenever
 * the profile changes while it is open. The reset is done while rendering,
 * by comparing a sync key against the last applied one, instead of in an
 * effect, which avoids the extra cascading render.
 *
 * When `updateProfile` rejects, the sheet stays open with the draft intact and
 * an {@link ErrorText} explains the failure; the message clears on the next
 * save attempt or when the sheet reopens.
 */
export function EditProfileModal({ visible, onClose, labels, locale }: EditProfileModalProps) {
  const { userProfile, updateProfile } = useUserPreferences();
  const styles = useStyles(createStyles);
  const text = useTempestText(EDIT_PROFILE_MESSAGES, locale);
  const label = (key: keyof EditProfileLabels): string => labels?.[key] ?? text.t(`tempest.editProfile.${key}`);

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [email, setEmail] = useState(userProfile.email ?? '');
  const [nameError, setNameError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const syncKey = visible
    ? JSON.stringify([userProfile.displayName, userProfile.email ?? ''])
    : null;
  const [syncedKey, setSyncedKey] = useState(syncKey);
  if (syncKey !== syncedKey) {
    setSyncedKey(syncKey);
    if (syncKey !== null) {
      setDisplayName(userProfile.displayName);
      setEmail(userProfile.email ?? '');
      setNameError(false);
      setSaveError(false);
    }
  }

  const handleSave = async (): Promise<void> => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setNameError(true);
      return;
    }

    const trimmedEmail = email.trim();
    setIsSaving(true);
    setSaveError(false);
    try {
      await updateProfile({
        displayName: trimmedName,
        email: trimmedEmail || undefined,
      });
      onClose();
    } catch {
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={label('title')}
      subtitle={label('subtitle')}
      footer={
        <View style={styles.footerRow}>
          <Button
            label={label('cancel')}
            variant="secondary"
            disabled={isSaving}
            onPress={onClose}
            style={styles.footerButton}
          />
          <Button
            label={label('save')}
            variant="primary"
            disabled={isSaving}
            onPress={() => {
              void handleSave();
            }}
            style={styles.footerButton}
          />
        </View>
      }>
      <View style={styles.form}>
        <Input
          label={label('name')}
          required
          accessibilityLabel={label('name')}
          placeholder={label('namePlaceholder')}
          autoCapitalize="words"
          value={displayName}
          error={nameError ? label('nameRequired') : undefined}
          onChangeText={(nextValue) => {
            setDisplayName(nextValue);
            if (nameError) {
              setNameError(false);
            }
          }}
        />
        <Input
          label={label('email')}
          accessibilityLabel={label('email')}
          placeholder={label('emailPlaceholder')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />
        <ErrorText>{saveError ? label('saveError') : undefined}</ErrorText>
      </View>
    </BottomSheet>
  );
}
