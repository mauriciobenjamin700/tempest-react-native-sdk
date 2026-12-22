import type { Ref } from 'react';
import { type AccessibilityActionEvent, Image, type StyleProp, Text, View, type ViewStyle } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import type { CropOffset } from '../../../../services/media/cropGeometry';
import { useStyles } from '../../../hooks/useStyles';
import { IMAGE_CROPPER_MESSAGES } from '../../../../services/i18n/messages/imageCropper';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { Button } from '../Button';
import type { ImageCropResult } from './cropExport';
import { createStyles } from './styles.module';
import { type ImageCropperHandle, useCropState } from './useCropState';

export type { CropOffset, ImageCropperHandle, ImageCropResult };

/**
 * Props of {@link ImageCropper}. Mirrors the web SDK `ImageCropperProps`.
 *
 * Platform divergences: `src` is an image URI (a picked photo's `uri`)
 * rather than a `File`/`Blob`; `crop()` writes a file with
 * `expo-image-manipulator` and resolves `{ uri, width, height }`.
 * `outputType` accepts `image/png`, `image/jpeg` and `image/webp`. Pan is a
 * `react-native-gesture-handler` drag (the app must be inside
 * `GestureHandlerRootView`, which `TempestProvider` provides); zoom is by the
 * − / + buttons and the accessibility increment and decrement actions (no
 * pinch or wheel). `className` becomes `style`. `locale` is a native addition.
 */
export type ImageCropperProps = {
  /** The image to crop: a local or remote URI. */
  src: string;
  /** Crop aspect ratio as `width / height`. Default `1`. */
  aspect?: number;
  /** Maximum zoom over the cover scale. Default `4`. */
  maxZoom?: number;
  /** Cap on the longest edge of the exported image, in px. */
  maxSize?: number;
  /** Output MIME type. Default `"image/png"`. */
  outputType?: string;
  /** Output quality for lossy types, `0`–`1`. Default `0.92`. */
  outputQuality?: number;
  /** Overlay shape. Default `"rect"`. */
  shape?: 'rect' | 'circle';
  /** Called whenever the crop changes. */
  onCropChange?: (state: { zoom: number; offset: CropOffset }) => void;
  /** Accessible name of the crop area. Default `tempest.imageCropper.label` (`"Área de recorte"`). */
  label?: string;
  /** Language of the built-in labels (`tempest.imageCropper.*`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  ref?: Ref<ImageCropperHandle>;
  style?: StyleProp<ViewStyle>;
};

const ZOOM_STEP = 0.15;

/**
 * Crops an image to a fixed aspect ratio: the frame stays put and the image
 * pans and zooms behind it, always covering the frame. The export reads the
 * natural pixels, so a 4000 px photo is not downsampled to the preview size.
 *
 * @example
 * const cropper = useRef<ImageCropperHandle>(null);
 * <ImageCropper ref={cropper} src={photo.uri} shape="circle" maxSize={512} />
 */
export function ImageCropper({
  src,
  aspect = 1,
  maxZoom = 4,
  maxSize,
  outputType = 'image/png',
  outputQuality = 0.92,
  shape = 'rect',
  onCropChange,
  label,
  locale,
  ref,
  style,
}: ImageCropperProps) {
  const styles = useStyles(createStyles);
  const text = useTempestText(IMAGE_CROPPER_MESSAGES, locale);
  const crop = useCropState({ src, maxZoom, maxSize, outputType, outputQuality, onCropChange, ref });
  const zoomBy = (delta: number): void => crop.update(crop.zoom + delta, crop.offset);
  const handleAction = (event: AccessibilityActionEvent): void =>
    zoomBy(event.nativeEvent.actionName === 'increment' ? ZOOM_STEP : -ZOOM_STEP);
  const zoomText = `${Math.round(crop.zoom * 100)}%`;

  return (
    <View style={[styles.wrapper, style]}>
      <GestureDetector gesture={crop.gesture}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label ?? text.t('tempest.imageCropper.label')}
          accessibilityValue={{ text: zoomText }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={handleAction}
          onLayout={crop.onLayout}
          style={[styles.frame, { aspectRatio: aspect }]}>
          <Image
            source={{ uri: src }}
            style={[
              styles.image,
              {
                width: crop.size.width,
                height: crop.size.height,
                left: (crop.frame.width - crop.size.width) / 2 + crop.offset.x,
                top: (crop.frame.height - crop.size.height) / 2 + crop.offset.y,
              },
            ]}
          />
          <View pointerEvents="none" style={[styles.outline, shape === 'circle' && styles.circle]} />
        </View>
      </GestureDetector>
      <View style={styles.controls}>
        <Button size="sm" variant="secondary" label="−" accessibilityLabel={text.t('tempest.imageCropper.zoomOut')} onPress={() => zoomBy(-ZOOM_STEP)} />
        <Text style={styles.zoom}>{zoomText}</Text>
        <Button size="sm" variant="secondary" label="+" accessibilityLabel={text.t('tempest.imageCropper.zoomIn')} onPress={() => zoomBy(ZOOM_STEP)} />
        <Button size="sm" variant="ghost" label={text.t('tempest.imageCropper.reset')} onPress={crop.reset} />
      </View>
    </View>
  );
}
