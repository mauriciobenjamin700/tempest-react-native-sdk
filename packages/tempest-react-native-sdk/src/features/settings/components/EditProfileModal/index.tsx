import { useState } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '../../../../shared/components/BottomSheet';
import { Button } from '../../../../shared/components/ui/Button';
import { ErrorText } from '../../../../shared/components/ui/ErrorText';
import { Input } from '../../../../shared/components/ui/Input';
import { useStyles } from '../../../../shared/hooks/useStyles';
import { useUserPreferences } from '../../../../store/preferences';

import { createStyles } from './styles.module';

const SAVE_ERROR = 'Não foi possível salvar o perfil.';

export type EditProfileModalProps = {
  visible: boolean;
  onClose: () => void;
};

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
export function EditProfileModal({ visible, onClose }: EditProfileModalProps) {
  const { userProfile, updateProfile } = useUserPreferences();
  const styles = useStyles(createStyles);

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [email, setEmail] = useState(userProfile.email ?? '');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>(undefined);

  const syncKey = visible
    ? JSON.stringify([userProfile.displayName, userProfile.email ?? ''])
    : null;
  const [syncedKey, setSyncedKey] = useState(syncKey);
  if (syncKey !== syncedKey) {
    setSyncedKey(syncKey);
    if (syncKey !== null) {
      setDisplayName(userProfile.displayName);
      setEmail(userProfile.email ?? '');
      setNameError(undefined);
      setSaveError(undefined);
    }
  }

  const handleSave = async (): Promise<void> => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setNameError('Informe seu nome.');
      return;
    }

    const trimmedEmail = email.trim();
    setIsSaving(true);
    setSaveError(undefined);
    try {
      await updateProfile({
        displayName: trimmedName,
        email: trimmedEmail || undefined,
      });
      onClose();
    } catch {
      setSaveError(SAVE_ERROR);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Editar perfil"
      subtitle="Atualize como você aparece no aplicativo."
      footer={
        <View style={styles.footerRow}>
          <Button
            label="Cancelar"
            variant="secondary"
            disabled={isSaving}
            onPress={onClose}
            style={styles.footerButton}
          />
          <Button
            label="Salvar"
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
          label="Nome"
          required
          accessibilityLabel="Nome"
          placeholder="Seu nome"
          autoCapitalize="words"
          value={displayName}
          error={nameError}
          onChangeText={(nextValue) => {
            setDisplayName(nextValue);
            if (nameError) {
              setNameError(undefined);
            }
          }}
        />
        <Input
          label="E-mail"
          accessibilityLabel="E-mail"
          placeholder="voce@exemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />
        <ErrorText>{saveError}</ErrorText>
      </View>
    </BottomSheet>
  );
}
