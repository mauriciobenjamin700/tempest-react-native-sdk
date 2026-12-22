import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { type AudioRecording } from 'tempest-react-native-sdk/audio';
import { BarcodeScanner } from 'tempest-react-native-sdk/camera';
import { type BarcodeScanResult } from 'tempest-react-native-sdk/capture';
import { AudioPlayer, AudioRecorder, VideoPlayer } from 'tempest-react-native-sdk/media';
import { Badge, Button, Divider, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('media-capture')!;
const SAMPLE_AUDIO = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
const SAMPLE_VIDEO = 'https://d23dyxeqlo5psv.cloudfront.net/big_buck_bunny.mp4';

export function MediaCaptureDemo() {
  const styles = useStyles(createStyles);
  const [recording, setRecording] = useState<AudioRecording | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scan, setScan] = useState<BarcodeScanResult | null>(null);

  const controls = (
    <View style={styles.actionsRow}>
      <Button
        size="sm"
        variant={scanning ? 'primary' : 'secondary'}
        label={scanning ? 'Fechar leitor' : 'Abrir BarcodeScanner'}
        onPress={() => setScanning((value) => !value)}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.section}>
          <ThemedText type="smallBold">AudioPlayer</ThemedText>
          <AudioPlayer src={SAMPLE_AUDIO} />
        </View>

        <View style={styles.section}>
          <ThemedText type="smallBold">AudioRecorder</ThemedText>
          <AudioRecorder maxDurationMs={60_000} onRecorded={setRecording} footer="Máximo de 1 minuto." />
          {recording ? (
            <Badge label={`${recording.mimeType} · ${Math.round(recording.durationMs / 1000)}s`} variant="success" />
          ) : null}
        </View>

        <View style={styles.section}>
          <ThemedText type="smallBold">VideoPlayer</ThemedText>
          <VideoPlayer src={SAMPLE_VIDEO} />
        </View>

        {scanning ? (
          <>
            <Divider spacing="none" />
            <BarcodeScanner
              formats={['qr_code', 'ean_13', 'code_128']}
              onScan={setScan}
              footer="Aponte para um QR Code ou código de barras."
              unsupported={<ThemedText type="small">Câmera indisponível: digite o código.</ThemedText>}
            />
            {scan ? <Badge label={`${scan.format}: ${scan.rawValue}`} variant="success" /> : null}
          </>
        ) : null}
      </View>
    </PlaygroundFrame>
  );
}
