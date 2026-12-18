import { useState } from 'react';
import { Image, View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { CameraPreview, type CameraBarcodeResult } from 'tempest-react-native-sdk/camera';
import { useCamera } from 'tempest-react-native-sdk/hooks';
import { Badge, type BadgeTone, Button, Divider, ThemedText } from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const STATUS_TONE: Record<string, BadgeTone> = {
  granted: 'success',
  denied: 'warning',
  blocked: 'danger',
  undetermined: 'neutral',
};

const ITEM = findShowcaseItem('camera')!;

export function CameraDemo() {
  const camera = useCamera();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [lastBarcode, setLastBarcode] = useState<CameraBarcodeResult | null>(null);
  const styles = useStyles(createStyles);

  const controls = (
    <View style={styles.actionsRow}>
      <Button
        size="sm"
        variant="secondary"
        label="Solicitar permissão"
        onPress={() => void camera.requestPermission()}
      />
      <Button
        size="sm"
        variant="secondary"
        label="Configurações"
        onPress={() => void camera.openSettings()}
      />
      <Button
        size="sm"
        variant={previewOpen ? 'primary' : 'secondary'}
        label={previewOpen ? 'Pausar CameraPreview' : 'Ativar CameraPreview'}
        onPress={() => setPreviewOpen((prev) => !prev)}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.stack}>
        <View style={styles.statusRow}>
          <Badge
            label={`Permissão: ${camera.status}`}
            tone={STATUS_TONE[camera.status] ?? 'neutral'}
          />
          <Badge
            label={camera.isAvailable ? 'Adapter disponível' : 'Adapter indisponível'}
            tone={camera.isAvailable ? 'accent' : 'neutral'}
          />
        </View>

        <View style={styles.actionsRow}>
          <Button
            size="sm"
            label={camera.isCapturing ? 'Capturando...' : 'Capturar foto'}
            disabled={camera.isCapturing}
            onPress={() => void camera.capturePhoto()}
          />
          <Button
            size="sm"
            variant="secondary"
            label="Abrir galeria"
            disabled={camera.isCapturing}
            onPress={() => void camera.pickFromLibrary()}
          />
        </View>

        {camera.error ? (
          <ThemedText type="caption" style={styles.errorText}>
            {camera.error}
          </ThemedText>
        ) : null}

        {camera.lastCapture ? (
          <View style={styles.captureCard} testID="camera-capture-preview">
            <Image
              source={{ uri: camera.lastCapture.uri }}
              style={styles.captureThumb}
              resizeMode="cover"
            />
            <View style={styles.captureMeta}>
              <ThemedText type="smallBold">Última captura</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                {camera.lastCapture.uri}
              </ThemedText>
            </View>
            <Button
              size="sm"
              variant="ghost"
              label="Limpar"
              onPress={camera.clearCapture}
            />
          </View>
        ) : null}

        {previewOpen ? (
          <>
            <Divider spacing="none" />
            <CameraPreview
              active={previewOpen}
              enableBarcodeScanner
              onBarcodeScanned={setLastBarcode}
              style={styles.previewFrame}
              overlay={
                <View style={styles.qrOverlay}>
                  <View style={styles.qrReticle} />
                  <View style={styles.qrHintPill}>
                    <ThemedText type="caption">Aponte para um QR Code</ThemedText>
                  </View>
                </View>
              }
            />
            {lastBarcode ? (
              <Badge
                label={`QR (${lastBarcode.type}): ${lastBarcode.data}`}
                tone="success"
              />
            ) : null}
          </>
        ) : null}
      </View>
    </PlaygroundFrame>
  );
}
