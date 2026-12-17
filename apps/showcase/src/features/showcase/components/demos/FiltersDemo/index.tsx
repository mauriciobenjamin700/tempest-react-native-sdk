import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  applyFilters,
  DataList,
  type Filter,
  FilterBar,
  type FilterField,
  FilterPanel,
  Input,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('filters')!;

const FIELDS: FilterField[] = [
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'paid', label: 'Pago' },
      { value: 'sent', label: 'Enviado' },
      { value: 'late', label: 'Atrasado' },
    ],
  },
  { name: 'total', label: 'Total', type: 'number' },
  { name: 'cliente', label: 'Cliente', type: 'text' },
];

const ORDERS = [
  { id: '1', cliente: 'Ada', status: 'paid', total: 120 },
  { id: '2', cliente: 'Grace', status: 'sent', total: 89 },
  { id: '3', cliente: 'Alan', status: 'late', total: 310 },
  { id: '4', cliente: 'Barbara', status: 'paid', total: 45 },
];

const EMPTY_DRAFT = { cliente: '', minimo: '' };

/** Showcase demo for FilterBar, applyFilters and FilterPanel. */
export function FiltersDemo() {
  const styles = useStyles(createStyles);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [applied, setApplied] = useState(EMPTY_DRAFT);

  const panelFilters: Filter[] = [
    { field: 'cliente', operator: 'contains', value: applied.cliente },
    { field: 'total', operator: 'gte', value: applied.minimo },
  ];
  const visible = applyFilters(ORDERS, [...filters, ...panelFilters]);
  const dirty = draft.cliente !== applied.cliente || draft.minimo !== applied.minimo;

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stack}>
        <FilterBar fields={FIELDS} value={filters} onChange={setFilters} />
        <FilterPanel
          onApply={() => setApplied(draft)}
          onClear={() => {
            setDraft(EMPTY_DRAFT);
            setApplied(EMPTY_DRAFT);
          }}
          applyDisabled={!dirty}
          minFieldWidth={160}>
          <Input
            label="Cliente"
            accessibilityLabel="Cliente"
            value={draft.cliente}
            onChangeText={(cliente) => setDraft((current) => ({ ...current, cliente }))}
            onSubmitEditing={() => setApplied(draft)}
          />
          <Input
            label="Total mínimo"
            accessibilityLabel="Total mínimo"
            keyboardType="numeric"
            value={draft.minimo}
            onChangeText={(minimo) => setDraft((current) => ({ ...current, minimo }))}
            onSubmitEditing={() => setApplied(draft)}
          />
        </FilterPanel>
        <View style={styles.result}>
          <ThemedText type="caption" themeColor="textMuted">
            {visible.length} de {ORDERS.length} pedidos
          </ThemedText>
          <DataList
            items={visible}
            keyExtractor={(order) => order.id}
            renderItem={(order) => `${order.cliente} · ${order.status} · R$ ${order.total}`}
            empty="Nenhum pedido corresponde aos filtros."
          />
        </View>
      </View>
    </PlaygroundFrame>
  );
}
