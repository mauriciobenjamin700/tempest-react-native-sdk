import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  applyKanbanMove,
  Kanban,
  type KanbanColumn,
  Scheduler,
  type SchedulerEvent,
  ThemedText,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('planning')!;

const BOARD: KanbanColumn[] = [
  { id: 'todo', title: 'A fazer', cards: [{ id: '1', content: 'Corrigir login' }, { id: '2', content: 'Tela de perfil' }] },
  { id: 'doing', title: 'Fazendo', cards: [{ id: '3', content: 'Gráficos em SVG' }] },
  { id: 'done', title: 'Feito', cards: [], locked: true },
];

/**
 * Builds today's sample agenda relative to the current day, so the demo
 * always shows events on screen.
 */
function sampleEvents(): SchedulerEvent[] {
  const at = (dayOffset: number, hour: number, minute = 0) => {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    date.setHours(hour, minute, 0, 0);
    return date;
  };
  return [
    { id: 'a', title: 'Daily', start: at(0, 9), end: at(0, 9, 30) },
    { id: 'b', title: 'Revisão de PR', start: at(0, 9, 15), end: at(0, 10, 30) },
    { id: 'c', title: 'Almoço', start: at(1, 12), end: at(1, 13) },
    { id: 'd', title: 'Feriado', start: at(2, 0), end: at(3, 0), allDay: true },
  ];
}

/** Showcase for Kanban and Scheduler. */
export function PlanningDemo() {
  const styles = useStyles(createStyles);
  const [columns, setColumns] = useState(BOARD);
  const [events, setEvents] = useState(sampleEvents);
  const [last, setLast] = useState('Toque em um evento ou num horário livre.');

  return (
    <PlaygroundFrame item={ITEM}>
      <View style={styles.stack}>
        <ThemedText type="caption" themeColor="textMuted">
          Segure um card para arrastar, ou use as ações do leitor de tela.
        </ThemedText>
        <Kanban columns={columns} onMove={(move) => setColumns((current) => applyKanbanMove(current, move))} />
        <ThemedText type="small" themeColor="textSecondary">
          {last}
        </ThemedText>
        <Scheduler
          events={events}
          days={3}
          startHour={8}
          endHour={18}
          maxHeight={360}
          onEventClick={(event) => setLast(`Evento: ${event.title}`)}
          onSlotClick={(start) => {
            const end = new Date(start.getTime() + 30 * 60_000);
            setEvents((current) => [...current, { id: String(current.length + 1), title: 'Novo', start, end }]);
            setLast(`Criado às ${start.getHours()}h${String(start.getMinutes()).padStart(2, '0')}`);
          }}
        />
      </View>
    </PlaygroundFrame>
  );
}
