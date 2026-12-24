import { useRef, useState } from 'react';
import { Image, View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  CameraCaptureError,
  CameraPreview,
  type CameraBarcodeResult,
  type CameraFlashMode,
  type CameraLightReading,
  type CameraPicture,
  type CameraPreviewHandle,
} from 'tempest-react-native-sdk/camera';
import { Badge, Button, SegmentedControl, ThemedText } from 'tempest-react-native-sdk/ui';

import { createStyles } from './styles.module';

const FLASH_OPTIONS: { value: CameraFlashMode; label: string }[] = [
  { value: 'off', label: 'Flash off' },
  { value: 'on', label: 'On' },
  { value: 'auto', label: 'Auto' },
];

/**
 * Live `CameraPreview` section of the camera demo: QR reading, photo capture
 * through the preview `ref` with the chosen flash, and the periodic light
 * meter (paused by the preview while the flash is not `off`).
 */
export function LivePreviewPanel() {
  const styles = useStyles(createStyles);
  const cameraRef = useRef<CameraPreviewHandle>(null);
  const [flash, setFlash] = useState<CameraFlashMode>('off');
  const [lastBarcode, setLastBarcode] = useState<CameraBarcodeResult | null>(null);
  const [light, setLight] = useState<CameraLightReading | null>(null);
  const [picture, setPicture] = useState<CameraPicture | null>(null);
  const [error, setError] = useState<string | null>(null);

  const takePicture = async () => {
    setError(null);
    const camera = cameraRef.current;
    if (!camera) {
      return;
    }
    try {
      setPicture(await camera.takePicture({ quality: 0.8 }));
    } catch (caught) {
      setError(caught instanceof CameraCaptureError ? `${caught.code}: ${caught.message}` : String(caught));
    }
  };

  return (
    <>
      <CameraPreview
        ref={cameraRef}
        flash={flash}
        enableBarcodeScanner
        onBarcodeScanned={setLastBarcode}
        onLightLevel={setLight}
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
      <SegmentedControl options={FLASH_OPTIONS} value={flash} onChange={setFlash} />
      <View style={styles.statusRow}>
        <Button size="sm" label="Tirar foto do preview" onPress={() => void takePicture()} />
        {flash !== 'off' ? (
          <Badge label="Medidor pausado (flash)" variant="neutral" />
        ) : light ? (
          <Badge
            label={`${light.isLow ? 'Pouca luz' : 'Luz ok'} · ~${Math.round(light.lux)} lx (EV ${light.ev.toFixed(1)})`}
            tone={light.isLow ? 'warning' : 'success'}
          />
        ) : null}
      </View>
      {error ? (
        <ThemedText type="caption" style={styles.errorText}>
          {error}
        </ThemedText>
      ) : null}
      {picture ? (
        <View style={styles.captureCard} testID="camera-preview-picture">
          <Image source={{ uri: picture.uri }} style={styles.captureThumb} resizeMode="cover" />
          <View style={styles.captureMeta}>
            <ThemedText type="smallBold">Foto do preview</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {picture.width} × {picture.height}
            </ThemedText>
          </View>
        </View>
      ) : null}
      {lastBarcode ? (
        <Badge label={`QR (${lastBarcode.type}): ${lastBarcode.data}`} variant="success" />
      ) : null}
    </>
  );
}
