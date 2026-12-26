import { CameraRotateIcon } from '@solar-icons/react-native/bold/camera-rotate';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';

import type { CameraBarcodeResult, CameraPicture } from 'tempest-react-native-sdk/camera';

import { CAMERA_BLACK, CAMERA_WHITE, styles } from './styles.module';
import type { CameraMode } from './useCameraScreen';

export interface CameraBottomBarProps {
  bottomInset: number;
  mode: CameraMode;
  isCapturing: boolean;
  lastPhoto: CameraPicture | null;
  lastBarcode: CameraBarcodeResult | null;
  onTakePicture: () => void;
  onToggleFacing: () => void;
  onOpenLastPhoto: () => void;
  onClearBarcode: () => void;
}

export function CameraBottomBar({
  bottomInset,
  mode,
  isCapturing,
  lastPhoto,
  lastBarcode,
  onTakePicture,
  onToggleFacing,
  onOpenLastPhoto,
  onClearBarcode,
}: CameraBottomBarProps) {
  return (
    <View style={[styles.bottomBar, { paddingBottom: bottomInset + 16 }]}>
      {mode === 'qr' ? (
        <>
          {lastBarcode ? (
            <View style={styles.qrResultCard}>
              <View style={styles.qrResultBody}>
                <Text style={styles.qrResultLabel}>QR lido</Text>
                <Text style={styles.qrResultValue} numberOfLines={2}>
                  {lastBarcode.data}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                style={styles.pillAction}
                onPress={onClearBarcode}>
                <Text style={styles.pillActionText}>Ler outro</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.sideSpacer} />
          )}
        </>
      ) : (
        <>
          {lastPhoto ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ver última foto"
              style={styles.thumbButton}
              onPress={onOpenLastPhoto}>
              <Image
                source={{ uri: lastPhoto.uri }}
                style={styles.thumbImage}
                resizeMode="cover"
              />
            </Pressable>
          ) : (
            <View style={styles.sideSpacer} />
          )}

          <View style={styles.shutterRing}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tirar foto"
              accessibilityState={{ busy: isCapturing, disabled: isCapturing }}
              disabled={isCapturing}
              style={[styles.shutterButton, isCapturing && styles.shutterDisabled]}
              onPress={onTakePicture}>
              {isCapturing ? <ActivityIndicator color={CAMERA_BLACK} /> : null}
            </Pressable>
          </View>
        </>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Virar câmera"
        accessibilityState={{ disabled: isCapturing }}
        disabled={isCapturing}
        style={[styles.iconButton, isCapturing && styles.controlDisabled]}
        onPress={onToggleFacing}>
        <CameraRotateIcon size={22} color={CAMERA_WHITE} />
      </Pressable>
    </View>
  );
}
