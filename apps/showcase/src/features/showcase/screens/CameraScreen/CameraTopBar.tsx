import { BoltIcon } from '@solar-icons/react-native/bold/bolt';
import { CloseIcon } from '@solar-icons/react-native/bold/close';
import { QrCodeIcon } from '@solar-icons/react-native/bold/qr-code';
import { Pressable, Text, View } from 'react-native';

import type { CameraFlashMode } from 'tempest-react-native-sdk/camera';

import { CAMERA_BLACK, CAMERA_WHITE, styles } from './styles.module';
import type { CameraMode } from './useCameraScreen';

const FLASH_LABELS: Record<CameraFlashMode, string> = {
  off: 'Flash: desligado',
  on: 'Flash: ligado',
  auto: 'Flash: automático',
};

const FLASH_BADGE: Record<CameraFlashMode, string> = {
  off: 'OFF',
  on: 'ON',
  auto: 'AUTO',
};

export interface CameraTopBarProps {
  topInset: number;
  mode: CameraMode;
  flash: CameraFlashMode;
  isCapturing: boolean;
  onClose: () => void;
  onSelectMode: (mode: CameraMode) => void;
  onCycleFlash: () => void;
}

export function CameraTopBar({
  topInset,
  mode,
  flash,
  isCapturing,
  onClose,
  onSelectMode,
  onCycleFlash,
}: CameraTopBarProps) {
  const isQr = mode === 'qr';

  return (
    <View style={[styles.topBar, { paddingTop: topInset + 8 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fechar câmera"
        style={styles.iconButton}
        onPress={onClose}>
        <CloseIcon size={22} color={CAMERA_WHITE} />
      </Pressable>

      <View style={styles.modeSwitch}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: !isQr, disabled: isCapturing }}
          disabled={isCapturing}
          style={[styles.modeTab, !isQr && styles.modeTabActive, isCapturing && styles.controlDisabled]}
          onPress={() => onSelectMode('photo')}>
          <Text style={[styles.modeLabel, !isQr && styles.modeLabelActive]}>Foto</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: isQr, disabled: isCapturing }}
          disabled={isCapturing}
          style={[styles.modeTab, isQr && styles.modeTabActive, isCapturing && styles.controlDisabled]}
          onPress={() => onSelectMode('qr')}>
          <QrCodeIcon size={16} color={isQr ? CAMERA_BLACK : CAMERA_WHITE} />
          <Text style={[styles.modeLabel, isQr && styles.modeLabelActive]}>QR</Text>
        </Pressable>
      </View>

      {isQr ? (
        <View style={styles.sideSpacer} />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={FLASH_LABELS[flash]}
          accessibilityState={{ disabled: isCapturing }}
          disabled={isCapturing}
          style={[styles.iconButton, isCapturing && styles.controlDisabled]}
          onPress={onCycleFlash}>
          <View style={styles.flashButtonInner}>
            <BoltIcon size={18} color={flash === 'off' ? 'rgba(255,255,255,0.55)' : CAMERA_WHITE} />
            <Text style={styles.flashBadgeText}>{FLASH_BADGE[flash]}</Text>
          </View>
        </Pressable>
      )}
    </View>
  );
}
