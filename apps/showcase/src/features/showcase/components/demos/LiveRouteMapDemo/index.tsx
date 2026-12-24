import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  bearingDeg,
  LiveRouteMap,
  LiveRouteMapLegend,
  type LiveRouteMarker,
} from 'tempest-react-native-sdk/geo';
import { Button, Switch, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('live-route-map')!;

const ROUTE = [
  { latitude: -23.5505, longitude: -46.6333 },
  { latitude: -23.5515, longitude: -46.6352 },
  { latitude: -23.553, longitude: -46.6371 },
  { latitude: -23.5542, longitude: -46.6388 },
  { latitude: -23.5558, longitude: -46.6406 },
];

const MARKERS: LiveRouteMarker[] = [
  {
    id: 'origin',
    latitude: ROUTE[0].latitude,
    longitude: ROUTE[0].longitude,
    label: 'Praça da Sé',
    kind: 'origin',
    badge: 3,
    content: <ThemedText type="small">3 passageiros embarcam aqui.</ThemedText>,
  },
  {
    id: 'stop-1',
    latitude: ROUTE[2].latitude,
    longitude: ROUTE[2].longitude,
    label: 'Seu embarque',
    kind: 'stop',
    emphasis: true,
    glyphText: '1',
    content: <ThemedText type="small">Previsão de chegada em 4 min.</ThemedText>,
  },
  {
    id: 'dest',
    latitude: ROUTE[ROUTE.length - 1].latitude,
    longitude: ROUTE[ROUTE.length - 1].longitude,
    label: 'Estação Luz',
    kind: 'destination',
    content: <ThemedText type="small">Destino final da viagem.</ThemedText>,
  },
];

/** Interactive showcase for `LiveRouteMap` and `LiveRouteMapLegend`. */
export function LiveRouteMapDemo() {
  const styles = useStyles(createStyles);
  const [step, setStep] = useState(0);
  const [follow, setFollow] = useState(true);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setStep((current) => (current + 1) % ROUTE.length);
    }, 1500);
    return () => clearInterval(timer);
  }, [running]);

  const position = ROUTE[step];
  const next = ROUTE[Math.min(step + 1, ROUTE.length - 1)];
  const heading = step < ROUTE.length - 1 ? bearingDeg(position, next) : bearingDeg(ROUTE[step - 1], position);
  const trail = ROUTE.slice(0, step + 1);
  const etaMinutes = Math.max(0, (ROUTE.length - 1 - step) * 2);

  const controls = (
    <View style={styles.controls}>
      <Switch label="Seguir veículo" checked={follow} onChange={setFollow} />
      <View style={styles.row}>
        <Button
          size="sm"
          label={running ? 'Pausar GPS' : 'Simular GPS'}
          onPress={() => setRunning((prev) => !prev)}
        />
        <Button
          size="sm"
          variant="secondary"
          label="Reiniciar rota"
          onPress={() => setStep(0)}
        />
      </View>
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <LiveRouteMap
          route={ROUTE}
          trail={trail}
          markers={MARKERS}
          vehicle={{ position, heading, label: 'Ônibus 42' }}
          follow={follow}
          height={300}
          etaLabel={`Chegada estimada em ${etaMinutes} minutos`}
        />
        <LiveRouteMapLegend />
      </View>
    </PlaygroundFrame>
  );
}
