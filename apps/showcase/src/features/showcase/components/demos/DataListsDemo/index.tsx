import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  DataList,
  type DataListKey,
  DescriptionList,
  formatCell,
  Masonry,
  SegmentedControl,
  ThemedText,
  Timeline,
  VirtualList,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('data-lists')!;

const ORDERS = [
  { id: 'p1', label: 'Pedido #1042 · R$ 120,00', latencyMs: 143, ratio: 0.992 },
  { id: 'p2', label: 'Pedido #1043 · R$ 89,90', latencyMs: 4321, ratio: 0.875 },
  { id: 'p3', label: 'Pedido #1044 · R$ 310,50', latencyMs: 180000, ratio: 0.941 },
];

const LOGS = Array.from({ length: 5000 }, (_, index) => ({
  id: `log-${index}`,
  text: `Evento ${index + 1}`,
}));

const CARDS = [
  'Curto',
  'Um cartão um pouco mais longo, com duas linhas de texto.',
  'Médio, com uma linha extra.',
  'Bem longo: masonry põe cada cartão na coluna mais curta para manter a base alinhada.',
  'Curto',
  'Outro cartão médio.',
];

/** Showcase demo for DataList, VirtualList, Masonry, DescriptionList and Timeline. */
export function DataListsDemo() {
  const styles = useStyles(createStyles);
  const [columns, setColumns] = useState('2');
  const [connector, setConnector] = useState('on');
  const [expandedKeys, setExpandedKeys] = useState<DataListKey[]>(['p1']);
  const renderLog = useCallback(
    (log: { text: string }) => (
      <View style={styles.virtualRow}>
        <ThemedText type="small">{log.text}</ThemedText>
      </View>
    ),
    [styles.virtualRow]
  );

  const controls = (
    <View style={styles.controlGroup}>
      <ThemedText type="caption" themeColor="textMuted">
        Colunas do Masonry
      </ThemedText>
      <SegmentedControl
        value={columns}
        onChange={setColumns}
        options={[
          { value: '1', label: '1' },
          { value: '2', label: '2' },
          { value: '3', label: '3' },
        ]}
      />
      <ThemedText type="caption" themeColor="textMuted">
        Conector da Timeline
      </ThemedText>
      <SegmentedControl
        value={connector}
        onChange={setConnector}
        options={[
          { value: 'on', label: 'Com linha' },
          { value: 'off', label: 'Sem linha' },
        ]}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <ThemedText type="caption" themeColor="textMuted">
          DataList não controlada com formatCell
        </ThemedText>
        <DataList
          items={ORDERS}
          keyExtractor={(order) => order.id}
          itemStyle={styles.row}
          renderItem={(order) => `${order.label} · ${String(formatCell(order.latencyMs, 'duration-ms', 'pt-BR'))}`}
          renderExpanded={(order) => <ThemedText type="small">{`Confiabilidade: ${String(formatCell(order.ratio, 'percent', 'pt-BR'))}`}</ThemedText>}
        />
        <ThemedText type="caption" themeColor="textMuted">DataList controlada</ThemedText>
        <DataList
          items={ORDERS}
          keyExtractor={(order) => order.id}
          expandedKeys={expandedKeys}
          onExpandedChange={setExpandedKeys}
          itemStyle={styles.row}
          renderItem={(order) => order.label}
          renderExpanded={(order) => <ThemedText type="small">{`Latência: ${String(formatCell(order.latencyMs, 'duration-ms', 'pt-BR'))}`}</ThemedText>}
        />
        <View style={styles.virtualFrame}>
          <VirtualList
            items={LOGS}
            itemHeight={44}
            height={220}
            label="Eventos"
            getKey={(log) => log.id}
            renderItem={renderLog}
          />
        </View>
        <Masonry items={CARDS} columns={Number(columns)} gap={8}>
          {(card) => (
            <View style={styles.card}>
              <ThemedText type="small">{card}</ThemedText>
            </View>
          )}
        </Masonry>
        <DescriptionList
          items={[
            { term: 'Cliente', description: 'Ada Lovelace' },
            { term: 'Plano', description: 'Pro anual' },
            { term: 'Desde', description: 'março de 2024' },
          ]}
        />
        <Timeline
          connector={connector === 'on'}
          items={[
            { id: '1', title: 'Pedido criado', meta: '10:24' },
            { id: '2', title: 'Pagamento aprovado', meta: '10:25', marker: 'success', icon: '✓' },
            { id: '3', title: 'Saiu para entrega', description: 'Previsão: 14h', meta: '11:00', marker: 'warning', icon: '!' },
            { id: '4', title: 'Tentativa falhou', meta: '12:10', marker: 'danger', icon: '×' },
            { id: '5', title: 'Arquivado', meta: '18:00', marker: 'neutral', icon: '·' },
          ]}
        />
      </View>
    </PlaygroundFrame>
  );
}
