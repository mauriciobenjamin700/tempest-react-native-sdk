import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  Modal,
  ModalsProvider,
  ThemedText,
  useModals,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('overlay-dialogs')!;

type Overlay = 'modal' | 'confirm' | 'drawer' | null;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function OverlayDialogsStage() {
  const styles = useStyles(createStyles);
  const modals = useModals();
  const [open, setOpen] = useState<Overlay>(null);
  const [loading, setLoading] = useState(false);
  const [last, setLast] = useState('nenhuma');
  const close = () => setOpen(null);

  const confirmDelete = async () => {
    setLoading(true);
    await wait(1200);
    setLoading(false);
    setLast('item excluído');
    close();
  };

  const openStacked = () =>
    modals.open({
      title: 'Modal imperativo',
      children: 'Aberto com useModals().open, sem estado local.',
      onClose: () => setLast('modal imperativo fechado'),
    });

  const confirmStacked = () =>
    modals.confirm({
      title: 'Arquivar conversa?',
      message: 'Você pode desarquivar depois.',
      confirmLabel: 'Arquivar',
      onConfirm: () => wait(800).then(() => setLast('conversa arquivada')),
      onCancel: () => setLast('arquivamento cancelado'),
    });

  return (
    <View style={styles.stage}>
      <View style={styles.row}>
        <ThemedText type="small" themeColor="textSecondary">
          Última ação:
        </ThemedText>
        <Badge label={last} variant="primary" />
      </View>
      <View style={styles.row}>
        <Button label="Modal" onPress={() => setOpen('modal')} />
        <Button label="ConfirmDialog" variant="secondary" onPress={() => setOpen('confirm')} />
        <Button label="Drawer" variant="secondary" onPress={() => setOpen('drawer')} />
      </View>
      <View style={styles.row}>
        <Button label="modals.open" variant="ghost" onPress={openStacked} />
        <Button label="modals.confirm" variant="ghost" onPress={confirmStacked} />
      </View>

      <Modal
        open={open === 'modal'}
        onClose={close}
        title="Editar perfil"
        fullscreenOnMobile
        footer={<Button label="Salvar" size="sm" onPress={close} />}>
        Fecha pelo botão, pelo fundo, pelo Escape na web e pelo voltar do Android.
      </Modal>

      <ConfirmDialog
        open={open === 'confirm'}
        title="Excluir item?"
        description="Essa ação não pode ser desfeita."
        variant="danger"
        confirmLabel="Excluir"
        loading={loading}
        onConfirm={confirmDelete}
        onCancel={close}
      />

      <Drawer
        open={open === 'drawer'}
        onClose={close}
        title="Filtros"
        mobilePlacement="bottom"
        showHandle
        footer={<Button label="Aplicar" size="sm" onPress={close} />}>
        No celular o Drawer vira bottom sheet; em telas largas desliza da direita.
      </Drawer>
    </View>
  );
}

export function OverlayDialogsDemo() {
  return (
    <PlaygroundFrame item={ITEM}>
      <ModalsProvider>
        <OverlayDialogsStage />
      </ModalsProvider>
    </PlaygroundFrame>
  );
}
