import { useState } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '../../../../shared/components/BottomSheet';
import { Button } from '../../../../shared/components/ui/Button';
import { Input } from '../../../../shared/components/ui/Input';
import { useStyles } from '../../../../shared/hooks/useStyles';
import { useUserPreferences } from '../../../../store/preferences';

import { createStyles } from './styles.module';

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
 */
export function EditProfileModal({ visible, onClose }: EditProfileModalProps) {
  const { userProfile, updateProfile } = useUserPreferences();
  const styles = useStyles(createStyles);

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [email, setEmail] = useState(userProfile.email ?? '');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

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
    }
  }

  const handleSave = async () => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setNameError('Informe seu nome.');
      return;
    }

    const trimmedEmail = email.trim();
    setIsSaving(true);
    try {
      await updateProfile({
        displayName: trimmedName,
        email: trimmedEmail || undefined,
      });
      onClose();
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
      </View>
    </BottomSheet>
  );
}
