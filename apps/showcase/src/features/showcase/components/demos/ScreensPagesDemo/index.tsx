import { type Href, useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStyles } from 'tempest-react-native-sdk';
import {
  ErrorPage,
  ForceUpdatePage,
  MaintenancePage,
  PermissionPage,
  ProfilePage,
  StatusPage,
} from 'tempest-react-native-sdk/screens';
import { Button, Icon, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('screens-pages')!;

type ActivePage =
  | null
  | 'status'
  | 'error'
  | 'error-details'
  | 'error-503'
  | 'permission'
  | 'force-update'
  | 'maintenance'
  | 'profile';

const SAMPLE_ERROR = new Error('Falha ao sincronizar dados do servidor.');
const SAMPLE_MAINTENANCE_UNTIL = new Date('2026-12-20T18:00:00Z');

/**
 * Interactive showcase for the full-screen ready-made pages exported from
 * `tempest-react-native-sdk/screens`.
 */
export function ScreensPagesDemo() {
  const styles = useStyles(createStyles);
  const router = useRouter();
  const [active, setActive] = useState<ActivePage>(null);
  const close = () => setActive(null);

  const renderModalContent = () => {
    switch (active) {
      case 'status':
        return (
          <StatusPage
            tone="warning"
            icon={<Icon name="triangle-exclamation-point" size={32} />}
            title="Sem conexão"
            description="Verifique sua internet e tente novamente."
            meta={<ThemedText type="caption" themeColor="textMuted">offline</ThemedText>}
            actions={<Button label="Tentar de novo" onPress={close} />}
          />
        );
      case 'error': return <ErrorPage error={SAMPLE_ERROR} reset={close} onGoHome={close} />;
      case 'error-details': return <ErrorPage error={SAMPLE_ERROR} showDetails reset={close} onGoHome={close} />;
      case 'error-503': return <ErrorPage status={503} reset={close} onGoHome={close} />;
      case 'permission':
        return (
          <PermissionPage permission="camera" onGranted={close}>
            <ThemedText type="default">Permissão de câmera concedida.</ThemedText>
          </PermissionPage>
        );
      case 'force-update':
        return <ForceUpdatePage currentVersion="1.2.0" minimumVersion="2.0.0" dismissible onDismiss={close} onUpdate={close} />;
      case 'maintenance':
        return <MaintenancePage until={SAMPLE_MAINTENANCE_UNTIL} onRetry={close} statusUrl="https://status.example.com" />;
      case 'profile':
        return (
          <ProfilePage
            user={{ name: 'Maria Silva', email: 'maria@exemplo.com', subtitle: 'Plano Pro' }}
            sections={[
              {
                title: 'Conta',
                items: [
                  { id: 'plan', label: 'Plano atual', value: 'Pro' },
                  { id: 'version', label: 'Versão', value: '0.2.0' },
                ],
              },
            ]}
            onEdit={close}
            onSignOut={close}
          />
        );
      default:
        return null;
    }
  };

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stack}>
        <Button label="Abrir StatusPage (Sem conexão)" onPress={() => setActive('status')} />
        <Button
          label="Abrir NotFoundPage (+not-found)"
          variant="secondary"
          onPress={() => router.push('/rota-inexistente' as Href)}
        />
        <Button label="Abrir ErrorPage" onPress={() => setActive('error')} />
        <Button
          label="Abrir ErrorPage (com detalhes)"
          variant="secondary"
          onPress={() => setActive('error-details')}
        />
        <Button
          label="Abrir ErrorPage (HTTP 503)"
          variant="secondary"
          onPress={() => setActive('error-503')}
        />
        <Button
          label="Abrir PermissionPage (câmera)"
          onPress={() => setActive('permission')}
        />
        <Button
          label="Abrir ForceUpdatePage"
          onPress={() => setActive('force-update')}
        />
        <Button
          label="Abrir MaintenancePage"
          variant="secondary"
          onPress={() => setActive('maintenance')}
        />
        <Button label="Abrir ProfilePage" onPress={() => setActive('profile')} />
      </View>

      <Modal visible={active !== null} animationType="slide" onRequestClose={close}>
        <SafeAreaView style={styles.modalContainer} edges={['top', 'bottom']}>
          <View style={styles.closeBar}>
            <Button label="Fechar" variant="ghost" size="sm" onPress={close} />
          </View>
          {renderModalContent()}
        </SafeAreaView>
      </Modal>
    </PlaygroundFrame>
  );
}
