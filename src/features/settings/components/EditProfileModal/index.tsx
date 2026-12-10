import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ModalSheet } from '@/shared/components/ModalSheet';
import { Button, Input } from '@/shared/components/ui';
import { useStyles } from '@/shared/hooks';
import { useUserPreferences } from '@/store';

import { createStyles } from './styles.module';

export type EditProfileModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function EditProfileModal({ visible, onClose }: EditProfileModalProps) {
  const { userProfile, updateProfile } = useUserPreferences();
  const styles = useStyles(createStyles);

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [email, setEmail] = useState(userProfile.email ?? '');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setDisplayName(userProfile.displayName);
      setEmail(userProfile.email ?? '');
      setNameError(undefined);
    }
  }, [visible, userProfile.displayName, userProfile.email]);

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
    <ModalSheet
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
    </ModalSheet>
  );
}
