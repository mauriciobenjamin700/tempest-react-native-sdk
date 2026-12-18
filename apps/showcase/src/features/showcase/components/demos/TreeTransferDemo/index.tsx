import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  SegmentedControl,
  ThemedText,
  Transfer,
  type TransferItem,
  type TreeNode,
  TreeView,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('tree-transfer')!;

const NODES: TreeNode[] = [
  {
    id: 'vendas',
    label: 'Vendas',
    children: [
      { id: 'vendas.ler', label: 'Ler pedidos' },
      { id: 'vendas.editar', label: 'Editar pedidos' },
      { id: 'vendas.cancelar', label: 'Cancelar pedidos', disabled: true },
    ],
  },
  {
    id: 'config',
    label: 'Configurações',
    children: [{ id: 'config.usuarios', label: 'Usuários', children: [] }],
  },
];

const ROLES: TransferItem[] = [
  { id: 'admin', label: 'Administrador' },
  { id: 'finance', label: 'Financeiro' },
  { id: 'support', label: 'Suporte' },
  { id: 'sales', label: 'Vendas' },
  { id: 'owner', label: 'Proprietário', disabled: true },
  { id: 'audit', label: 'Auditoria' },
  { id: 'ops', label: 'Operações' },
  { id: 'logistics', label: 'Logística' },
  { id: 'marketing', label: 'Marketing' },
];

/** Showcase demo for TreeView and Transfer. */
export function TreeTransferDemo() {
  const styles = useStyles(createStyles);
  const [selected, setSelected] = useState<string | null>(null);
  const [toggleOnSelect, setToggleOnSelect] = useState('yes');
  const [roles, setRoles] = useState<string[]>(['owner']);
  const [locale, setLocale] = useState<'pt-BR' | 'en'>('pt-BR');

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Selecionar também expande
      </ThemedText>
      <SegmentedControl
        value={toggleOnSelect}
        onChange={setToggleOnSelect}
        options={[
          { value: 'yes', label: 'Sim' },
          { value: 'no', label: 'Não' },
        ]}
      />
      <ThemedText type="caption" themeColor="textMuted">
        Idioma do Transfer
      </ThemedText>
      <SegmentedControl
        value={locale}
        onChange={setLocale}
        options={[
          { value: 'pt-BR', label: 'PT-BR' },
          { value: 'en', label: 'EN' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <TreeView
          nodes={NODES}
          label="Permissões"
          defaultExpandedIds={['vendas']}
          selectedId={selected}
          toggleOnSelect={toggleOnSelect === 'yes'}
          onSelect={(node) => setSelected(node.id)}
        />
        <ThemedText type="caption" themeColor="textMuted">
          Selecionado: {selected ?? 'nenhum'}
        </ThemedText>
        <Transfer
          items={ROLES}
          value={roles}
          onChange={setRoles}
          locale={locale}
          height={180}
        />
      </View>
    </PlaygroundFrame>
  );
}
