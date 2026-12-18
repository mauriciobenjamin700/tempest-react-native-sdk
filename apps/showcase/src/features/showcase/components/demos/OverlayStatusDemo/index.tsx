import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { OfflineIndicator } from 'tempest-react-native-sdk/offline';
import {
  Button,
  Lightbox,
  RefreshIndicator,
  SegmentedControl,
  SyncStatusBadge,
  type SyncStatusBadgeTone,
  ThemedText,
  Tour,
  TourTarget,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('overlay-status')!;

const PHOTOS = [1, 2, 3].map((n) => ({
  src: `https://picsum.photos/seed/tempest-${n}/1200/800`,
  thumbnail: `https://picsum.photos/seed/tempest-${n}/120/120`,
  alt: `Foto de exemplo ${n}`,
  caption: `Legenda da foto ${n}`,
}));

const TOUR_STEPS = [
  { target: 'demo-gallery', title: 'Galeria', body: 'Abre o Lightbox em tela cheia.' },
  { target: '#demo-sync', body: 'O selo mostra o estado da sincronização.' },
];

export function OverlayStatusDemo() {
  const styles = useStyles(createStyles);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [tone, setTone] = useState<SyncStatusBadgeTone>('pending');
  const [refreshes, setRefreshes] = useState(0);

  const controls = (
    <SegmentedControl
      value={tone}
      onChange={setTone}
      options={[
        { value: 'idle', label: 'Idle' },
        { value: 'syncing', label: 'Sync' },
        { value: 'pending', label: 'Pending' },
        { value: 'offline', label: 'Offline' },
        { value: 'error', label: 'Error' },
      ]}
    />
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.row}>
          <TourTarget name="demo-gallery">
            <Button label="Abrir galeria" onPress={() => setGalleryOpen(true)} />
          </TourTarget>
          <Button label="Iniciar tour" variant="secondary" onPress={() => setTourOpen(true)} />
        </View>
        <TourTarget name="demo-sync" style={styles.row}>
          <SyncStatusBadge tone={tone} pending={3} />
          <SyncStatusBadge tone={tone} pending={3} iconOnly />
        </TourTarget>
        <View style={styles.contextArea}>
          <RefreshIndicator
            onRefresh={() => new Promise<void>((done) => setTimeout(() => {
              setRefreshes((count) => count + 1);
              done();
            }, 800))}>
            <ThemedText type="small">
              {`Puxe para atualizar (Android/iOS). Atualizações: ${refreshes}`}
            </ThemedText>
          </RefreshIndicator>
        </View>
        <ThemedText type="caption" themeColor="textMuted">
          O OfflineIndicator aparece abaixo só quando o aparelho fica sem rede.
        </ThemedText>
      </View>
      <OfflineIndicator />
      <Lightbox items={PHOTOS} open={galleryOpen} onClose={() => setGalleryOpen(false)} />
      <Tour open={tourOpen} steps={TOUR_STEPS} onClose={() => setTourOpen(false)} />
    </PlaygroundFrame>
  );
}
