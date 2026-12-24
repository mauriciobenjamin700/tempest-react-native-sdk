import { StatusBar } from 'expo-status-bar';
import { useRef } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemeScope } from 'tempest-react-native-sdk';
import { CameraPreview, type CameraPreviewHandle } from 'tempest-react-native-sdk/camera';

import { CameraBottomBar } from './CameraBottomBar';
import { CameraTopBar } from './CameraTopBar';
import { PhotoReview } from './PhotoReview';
import { styles } from './styles.module';
import { useCameraScreen } from './useCameraScreen';

/**
 * Full-screen camera showcase route with photo capture, flash cycle, live
 * light pill, QR scanner mode and photo review with BT.709 luminance validation.
 *
 * The screen is always black, so it runs under a dark `ThemeScope`: the
 * `CameraPreview` gate texts (checking, unavailable, permission) follow the
 * app theme and were dark-on-black in a light app.
 */
export function CameraScreen() {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraPreviewHandle>(null);
  const {
    mode,
    facing,
    flash,
    light,
    lastBarcode,
    isCapturing,
    error,
    reviewPhoto,
    lastPhoto,
    luminance,
    setLight,
    takePicture,
    retake,
    usePhoto,
    openLastPhoto,
    selectMode,
    cycleFlash,
    toggleFacing,
    handleBarcodeScanned,
    clearBarcode,
    close,
  } = useCameraScreen(cameraRef);
  const showLightPill = mode === 'photo' && flash === 'off' && light !== null;

  const overlay = (
    <View style={styles.overlay} pointerEvents="box-none">
      {showLightPill ? (
        <View style={styles.lightPill}>
          <Text style={[styles.lightPillText, light!.isLow && styles.lightPillTextLow]}>
            {light!.isLow ? 'Pouca luz' : 'Luz boa'}
          </Text>
        </View>
      ) : (
        <View />
      )}

      {mode === 'qr' ? (
        <View style={styles.qrCenter} pointerEvents="none">
          <View style={styles.qrReticle} />
          <View style={styles.hintPill}>
            <Text style={styles.hintText}>Aponte para um QR</Text>
          </View>
        </View>
      ) : (
        <View />
      )}

      <View />
    </View>
  );

  return (
    <ThemeScope mode="dark">
      <View style={styles.root}>
        <StatusBar style="light" />
        <CameraTopBar
          topInset={insets.top}
          mode={mode}
          flash={flash}
          isCapturing={isCapturing}
          onClose={close}
          onSelectMode={selectMode}
          onCycleFlash={cycleFlash}
        />
        <CameraPreview
          ref={cameraRef}
          active={reviewPhoto === null}
          facing={facing}
          flash={mode === 'photo' ? flash : 'off'}
          enableBarcodeScanner={mode === 'qr'}
          onBarcodeScanned={mode === 'qr' ? handleBarcodeScanned : undefined}
          onLightLevel={mode === 'photo' && !reviewPhoto ? setLight : undefined}
          overlay={overlay}
          style={styles.preview}
        />
        {error ? (
          <View accessible accessibilityRole="alert" style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        <CameraBottomBar
          bottomInset={insets.bottom}
          mode={mode}
          isCapturing={isCapturing}
          lastPhoto={lastPhoto}
          lastBarcode={lastBarcode}
          onTakePicture={() => void takePicture()}
          onToggleFacing={toggleFacing}
          onOpenLastPhoto={openLastPhoto}
          onClearBarcode={clearBarcode}
        />
        {reviewPhoto ? (
          <PhotoReview
            photo={reviewPhoto}
            luminance={luminance}
            topInset={insets.top}
            bottomInset={insets.bottom}
            onRetake={retake}
            onUsePhoto={usePhoto}
          />
        ) : null}
      </View>
    </ThemeScope>
  );
}
