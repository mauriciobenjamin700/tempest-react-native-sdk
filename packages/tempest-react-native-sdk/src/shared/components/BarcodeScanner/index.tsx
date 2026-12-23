import { type ReactNode, useMemo, useRef, useState } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewProps, type ViewStyle } from 'react-native';

import {
  type BarcodeFormat,
  DEFAULT_BARCODE_FORMATS,
  toExpoBarcodeTypes,
} from '../../../services/media/barcodeFormat';
import { BARCODE_SCANNER_MESSAGES } from '../../../services/i18n/messages/barcodeScanner';
import { formatMessage, type TempestLocale } from '../../../services/i18n/tempestLocale';
import { type CameraBarcodeResult, CameraPreview } from '../CameraPreview';
import { useStyles } from '../../hooks/useStyles';
import { useTheme } from '../../hooks/useTheme';
import { renderTextChildren } from '../../utils/renderTextChildren';

import { MediaIcon } from '../ui/internal/MediaIcon';
import type { BarcodeScannerLabels } from '../ui/internal/mediaLabels';
import { useMediaLabels } from '../ui/internal/mediaLocale';
import { type BarcodePoint, type BarcodeScanResult, toBarcodeScanResult } from './scanResult';
import { createStyles } from './styles.module';

export type { BarcodeFormat, BarcodePoint, BarcodeScannerLabels, BarcodeScanResult };

/**
 * Props of {@link BarcodeScanner}. Mirrors the web SDK `BarcodeScannerProps`.
 *
 * Platform divergences: decoding is done by `expo-camera` (ML Kit / Vision),
 * so `detector` and `intervalMs` are dropped — the native scanner pushes
 * reads instead of being polled — and `onError` is dropped (no per-frame
 * decode errors are reported). Reads are also throttled to one per 800 ms by
 * `CameraPreview`. The torch toggle is offered whenever `torch` is `true`,
 * since `expo-camera` cannot tell whether the lens has a lamp. `className`
 * becomes `style`.
 */
export type BarcodeScannerProps = Omit<ViewProps, 'style' | 'children'> & {
  /** Called for every accepted read — repeats of the same value are suppressed. */
  onScan: (result: BarcodeScanResult) => void;
  /** Symbologies to look for. Defaults to QR + EAN-13 + Code 128. */
  formats?: readonly BarcodeFormat[];
  /** Stop reading without releasing the camera. */
  paused?: boolean;
  /** Ignore the same value again for this long, in ms. Default `2500`. */
  repeatDelayMs?: number;
  /** Offer the torch toggle. Default `true`. */
  torch?: boolean;
  /** Viewport aspect ratio, `width / height`. Default `4 / 3`. */
  aspectRatio?: number;
  /** Language of the labels, also handed to the inner `CameraPreview`. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  /** Overrides for the labels; they win over the catalog. */
  labels?: Partial<BarcodeScannerLabels>;
  /** Under the viewport. Text is wrapped in `Text`. */
  footer?: ReactNode;
  /** Rendered instead of the camera when there is none (web without camera, simulator). */
  unsupported?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Points the camera at a barcode and returns its value, on top of
 * `CameraPreview` (which owns the permission flow and AppState pausing).
 * Mount it when the user asks to scan, never on a screen that merely contains
 * it: mounting asks for the camera.
 *
 * The native barcode types are memoized on the formats' content, so an
 * inline `formats` array does not resend the scanner settings to the camera
 * on every render (each read re-renders to show the value).
 *
 * @example
 * <BarcodeScanner formats={['ean_13']} onScan={({ rawValue }) => addToCart(rawValue)} />
 */
export function BarcodeScanner({
  onScan,
  formats = DEFAULT_BARCODE_FORMATS,
  paused = false,
  repeatDelayMs = 2500,
  torch = true,
  aspectRatio = 4 / 3,
  locale,
  labels,
  footer,
  unsupported,
  style,
  ...rest
}: BarcodeScannerProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const strings = useMediaLabels<BarcodeScannerLabels>(BARCODE_SCANNER_MESSAGES, 'tempest.barcodeScanner.', locale, labels).labels;
  const [torchOn, setTorchOn] = useState(false);
  const [lastValue, setLastValue] = useState<string | null>(null);
  const lastRead = useRef<{ value: string; at: number } | null>(null);
  const formatsKey = formats.join(',');
  const barcodeTypes = useMemo(
    () => toExpoBarcodeTypes(formatsKey ? (formatsKey.split(',') as BarcodeFormat[]) : []),
    [formatsKey]
  );

  const handleScan = (raw: CameraBarcodeResult): void => {
    const now = Date.now();
    const previous = lastRead.current;
    if (paused || (previous && previous.value === raw.data && now - previous.at < repeatDelayMs)) {
      return;
    }
    lastRead.current = { value: raw.data, at: now };
    setLastValue(raw.data);
    onScan(toBarcodeScanResult(raw));
  };

  const torchLabel = torchOn ? strings.torchOn : strings.torchOff;
  const overlay = torch ? (
    <View style={styles.overlay} pointerEvents="box-none">
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={torchLabel}
        accessibilityState={{ checked: torchOn }}
        onPress={() => setTorchOn((value) => !value)}
        style={({ pressed }) => [styles.torch, torchOn && styles.torchOn, pressed && styles.pressed]}>
        <MediaIcon name="torch" color={torchOn ? theme.colors.primaryOnSolid : theme.colors.text} />
      </Pressable>
    </View>
  ) : null;

  const status = paused
    ? strings.paused
    : lastValue !== null
      ? formatMessage(strings.found, { value: lastValue })
      : strings.hint;

  return (
    <View style={[styles.scanner, style]} {...rest}>
      <CameraPreview
        enableBarcodeScanner={!paused}
        barcodeTypes={barcodeTypes}
        onBarcodeScanned={handleScan}
        enableTorch={torch && torchOn}
        overlay={overlay}
        fallback={unsupported}
        locale={locale}
        style={[styles.viewport, { aspectRatio }]}
      />
      <Text role="status" accessibilityLiveRegion="polite" style={styles.status}>
        {status}
      </Text>
      {renderTextChildren(footer, styles.status)}
    </View>
  );
}
