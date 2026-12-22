import { useState } from 'react';
import { Text, View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Button,
  ContextMenu,
  DropdownMenu,
  type DropdownMenuEntry,
  FloatingActionButton,
  Popover,
  ThemedText,
  Tooltip,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('overlay-popovers')!;

export function OverlayPopoversDemo() {
  const styles = useStyles(createStyles);
  const [lastAction, setLastAction] = useState('nenhuma');
  const [pinned, setPinned] = useState(false);
  const [fabCount, setFabCount] = useState(0);
  const orderActions: DropdownMenuEntry[] = [
    { type: 'label', id: 'title', label: 'Pedido #42' },
    { type: 'item', id: 'edit', label: 'Editar', onSelect: () => setLastAction('editar') },
    { type: 'item', id: 'share', label: 'Compartilhar', onSelect: () => setLastAction('compartilhar') },
    { type: 'checkbox', id: 'pin', label: 'Fixar no topo', checked: pinned, onSelect: () => setPinned(!pinned) },
    { type: 'separator', id: 'sep' },
    { type: 'item', id: 'delete', label: 'Excluir', danger: true, onSelect: () => setLastAction('excluir') },
  ];

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stack}>
        <ThemedText type="small" themeColor="textSecondary">
          {`Última ação: ${lastAction}`}
        </ThemedText>
        <View style={styles.row}>
          <Popover trigger={<Button label="Popover" variant="secondary" />}>
            Painel ancorado ao gatilho. Toque fora, Esc ou voltar fecham.
          </Popover>
          <Tooltip content="Segure no celular, passe o mouse na web">
            <Button label="Tooltip" variant="ghost" />
          </Tooltip>
          <DropdownMenu trigger={<Button label="Ações" />} items={orderActions} />
        </View>
        <ContextMenu
          items={[
            { label: 'Responder', onSelect: () => setLastAction('responder') },
            { label: 'Copiar texto', onSelect: () => setLastAction('copiar') },
            { separator: true },
            { label: 'Apagar mensagem', danger: true, onSelect: () => setLastAction('apagar') },
          ]}>
          <View style={styles.contextArea}>
            <ThemedText type="small">
              Segure aqui (ou clique com o botão direito na web) para abrir o ContextMenu.
            </ThemedText>
          </View>
        </ContextMenu>
        <ContextMenu items={orderActions}>
          <View style={styles.contextArea}>
            <ThemedText type="small">
              Mesma lista do menu “Ações”: o ContextMenu aceita as entradas do DropdownMenu.
            </ThemedText>
          </View>
        </ContextMenu>
        <View style={styles.row}>
          <FloatingActionButton
            position="none"
            icon={<Text style={styles.plus}>+</Text>}
            aria-label="Adicionar"
            onPress={() => setFabCount(fabCount + 1)}
          />
          <FloatingActionButton
            position="none"
            variant="surface"
            size="sm"
            icon={<Text>✎</Text>}
            label={`Novo (${fabCount})`}
            onPress={() => setFabCount(fabCount + 1)}
          />
        </View>
      </View>
    </PlaygroundFrame>
  );
}
