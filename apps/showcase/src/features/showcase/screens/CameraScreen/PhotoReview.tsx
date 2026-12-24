import { Image, Pressable, Text, View } from 'react-native';

import type { CameraPicture } from 'tempest-react-native-sdk/camera';
import { isLuminanceAcceptable } from 'tempest-react-native-sdk/capture';

import { styles } from './styles.module';
import { MIN_PHOTO_LUMINANCE, type LuminanceState } from './useCameraScreen';

export interface PhotoReviewProps {
  photo: CameraPicture;
  luminance: LuminanceState;
  topInset: number;
  bottomInset: number;
  onRetake: () => void;
  onUsePhoto: () => void;
}

export function PhotoReview({
  photo,
  luminance,
  topInset,
  bottomInset,
  onRetake,
  onUsePhoto,
}: PhotoReviewProps) {
  const rounded = luminance.status === 'done' ? Math.round(luminance.value) : null;
  const acceptable =
    luminance.status === 'done' && isLuminanceAcceptable(luminance.value, MIN_PHOTO_LUMINANCE);
  const isLow = luminance.status === 'done' && !acceptable;

  const statusText =
    luminance.status === 'measuring'
      ? 'Medindo a luz...'
      : luminance.status === 'error'
        ? 'Não foi possível medir a luz.'
        : isLow
          ? `Foto escura (${rounded} de 255). Procure mais luz e tire outra.`
          : luminance.status === 'done'
            ? `Luz boa (${rounded} de 255)`
            : null;

  return (
    <View
      testID="camera-photo-review"
      accessibilityViewIsModal
      style={[styles.reviewRoot, { paddingTop: topInset }]}>
      <Image
        source={{ uri: photo.uri }}
        style={styles.reviewImage}
        resizeMode="contain"
      />
      <View style={[styles.reviewFooter, { paddingBottom: bottomInset + 16 }]}>
        <View style={styles.reviewMetaRow}>
          <Text style={styles.reviewDims}>
            {photo.width} × {photo.height}
          </Text>
        </View>

        {statusText ? (
          <View
            style={[
              styles.statusBanner,
              isLow && styles.statusBannerLow,
              acceptable && styles.statusBannerGood,
            ]}>
            <Text
              style={[
                styles.statusBannerText,
                isLow && styles.statusBannerTextLow,
                acceptable && styles.statusBannerTextGood,
              ]}>
              {statusText}
            </Text>
          </View>
        ) : null}

        <View style={styles.reviewActions}>
          <Pressable
            accessibilityRole="button"
            style={[styles.reviewButton, styles.reviewButtonSecondary]}
            onPress={onRetake}>
            <Text style={styles.reviewButtonSecondaryText}>Tirar outra</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={[styles.reviewButton, styles.reviewButtonPrimary]}
            onPress={onUsePhoto}>
            <Text style={styles.reviewButtonPrimaryText}>Usar foto</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
