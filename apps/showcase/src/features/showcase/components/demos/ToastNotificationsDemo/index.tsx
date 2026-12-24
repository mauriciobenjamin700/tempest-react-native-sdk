import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { type NotificationItem, useNotificationInbox } from 'tempest-react-native-sdk/hooks';
import { Button, NotificationCenter, Switch, useToast } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('toast-notifications')!;

const MINUTE = 60_000;

const SEED: NotificationItem[] = [
  {
    id: 'order',
    title: 'Pedido enviado',
    body: 'Chega amanhã até as 18h.',
    receivedAt: Date.now() - 5 * MINUTE,
  },
  {
    id: 'payment',
    title: 'Pagamento aprovado',
    receivedAt: Date.now() - 3 * 60 * MINUTE,
    read: true,
  },
];

function ToastNotificationsStage() {
  const styles = useStyles(createStyles);
  const toast = useToast();
  const [showAccentBorder, setShowAccentBorder] = useState(true);
  const inbox = useNotificationInbox({ initialItems: SEED, listenToServiceWorker: false });

  const simulatePush = () => {
    const receivedAt = Date.now();
    inbox.add({ id: `push-${receivedAt}`, title: 'Nova mensagem', body: 'Ana: bora?', receivedAt });
    toast.info('Ana: bora?', { title: 'Nova mensagem', showAccentBorder });
  };

  return (
    <View style={styles.stage}>
      <Switch
        label="Faixa colorida à esquerda"
        checked={showAccentBorder}
        onChange={setShowAccentBorder}
      />
      <View style={styles.row}>
        <Button
          label="Sucesso"
          size="sm"
          onPress={() => toast.success('Alterações salvas.', { showAccentBorder })}
        />
        <Button
          label="Info"
          size="sm"
          variant="secondary"
          onPress={() => toast.info('Nova versão disponível.', { showAccentBorder })}
        />
        <Button
          label="Erro"
          size="sm"
          variant="secondary"
          onPress={() => toast.error('Não foi possível salvar.', {
              title: 'Falha',
              duration: 0,
              showAccentBorder,
            })}
        />
        <Button
          label="Aviso"
          size="sm"
          variant="secondary"
          onPress={() => toast.warning('Sua sessão expira em 2 min.', { showAccentBorder })}
        />
        <Button label="Simular push" size="sm" variant="ghost" onPress={simulatePush} />
      </View>
      <NotificationCenter
        items={inbox.items}
        onMarkRead={inbox.markRead}
        onMarkAllRead={inbox.markAllRead}
        onDismiss={inbox.remove}
        onSelect={(item) => toast.show({ title: item.title, description: 'Notificação aberta.' })}
      />
    </View>
  );
}

/**
 * Toast and inbox demo. It relies on the app-root `ToastProvider` mounted by
 * `AppProviders`: a provider mounted inside the demo block would position
 * the stack against that block instead of the screen. The switch passes
 * `showAccentBorder` per toast, the same flag `AppProviders` takes app-wide
 * through `toast={{ showAccentBorder: false }}`.
 */
export function ToastNotificationsDemo() {
  return (
    <PlaygroundFrame item={ITEM}>
      <ToastNotificationsStage />
    </PlaygroundFrame>
  );
}
