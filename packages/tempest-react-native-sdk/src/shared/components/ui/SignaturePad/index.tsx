import { type Ref, useState } from 'react';
import { type LayoutChangeEvent, type StyleProp, View, type ViewStyle } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Svg, { Path } from 'react-native-svg';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { SIGNATURE_PAD_MESSAGES } from '../../../../services/i18n/messages/signaturePad';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { Button } from '../Button';
import { strokeToPath } from './signatureSvg';
import { createStyles } from './styles.module';
import { type SignaturePadHandle, useSignatureStrokes } from './useSignatureStrokes';

export type { SignaturePadHandle };

/**
 * Props of {@link SignaturePad}. Mirrors the web SDK `SignaturePadProps`;
 * `className` becomes `style`. Drawing is a `react-native-gesture-handler`
 * pan, so the app must be wrapped in `GestureHandlerRootView` (the
 * `TempestProvider` does it); inside a `ScrollView` the pan wins over the
 * scroll once it starts.
 *
 * Divergence: `width` defaults to the available width (measured on layout)
 * instead of `400`, which overflows most phones. The exported SVG uses the
 * measured size.
 */
export type SignaturePadProps = {
  /** Surface width. Defaults to the full available width. */
  width?: number;
  /** Surface height. Default `160`. */
  height?: number;
  /** Stroke colour. Defaults to the theme `text` colour. */
  penColor?: string;
  /** Stroke width. Default `2`. */
  penWidth?: number;
  /** Blocks drawing and dims the surface. */
  disabled?: boolean;
  /** Accessible name of the surface. Default `tempest.signaturePad.label` (`"Assinatura"`). */
  label?: string;
  /** Called when a stroke starts. */
  onBegin?: () => void;
  /** Called when a stroke ends, with the signature as an SVG data URL. */
  onEnd?: (dataUrl: string) => void;
  /** Called whenever the emptiness changes. */
  onEmptyChange?: (isEmpty: boolean) => void;
  /** Renders the Clear/Undo buttons. Default `true`. */
  showActions?: boolean;
  /** Clear button. Default `tempest.signaturePad.clear` (`"Limpar"`). */
  clearLabel?: string;
  /** Undo button. Default `tempest.signaturePad.undo` (`"Desfazer"`). */
  undoLabel?: string;
  /** Language of the built-in labels; a native addition. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
  ref?: Ref<SignaturePadHandle>;
  style?: StyleProp<ViewStyle>;
};

/**
 * Signature capture — the "sign here" field of a delivery receipt or a term
 * of acceptance. Strokes are kept as point lists and drawn as SVG paths, so
 * `undo` replays the rest and the export stays vector.
 *
 * @example
 * const pad = useRef<SignaturePadHandle>(null);
 * <SignaturePad ref={pad} label="Assinatura do cliente" onEmptyChange={setEmpty} />
 */
export function SignaturePad({
  width,
  height = 160,
  penColor,
  penWidth = 2,
  disabled = false,
  label,
  onBegin,
  onEnd,
  onEmptyChange,
  showActions = true,
  clearLabel,
  undoLabel,
  locale,
  ref,
  style,
}: SignaturePadProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const text = useTempestText(SIGNATURE_PAD_MESSAGES, locale);
  const color = penColor ?? theme.colors.text;
  const [measured, setMeasured] = useState(0);
  const surfaceWidth = width ?? measured;
  const handleLayout = (event: LayoutChangeEvent): void => setMeasured(event.nativeEvent.layout.width);
  const pad = useSignatureStrokes({
    width: surfaceWidth,
    height,
    penColor: color,
    penWidth,
    disabled,
    ref,
    onBegin,
    onEnd,
    onEmptyChange,
  });
  const empty = pad.strokes.length === 0;

  return (
    <View style={[styles.wrapper, width === undefined && styles.fluid, style]}>
      <GestureDetector gesture={pad.gesture}>
        <View
          role="img"
          accessibilityLabel={label ?? text.t('tempest.signaturePad.label')}
          accessibilityState={{ disabled }}
          onLayout={width === undefined ? handleLayout : undefined}
          style={[styles.surface, { width: width ?? '100%', height }, disabled && styles.disabled]}>
          <Svg width={surfaceWidth} height={height} pointerEvents="none">
            {pad.strokes.map((stroke, index) => (
              <Path
                key={index}
                d={strokeToPath(stroke)}
                fill="none"
                stroke={color}
                strokeWidth={penWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </Svg>
        </View>
      </GestureDetector>
      {showActions ? (
        <View style={styles.actions}>
          <Button size="sm" variant="ghost" label={undoLabel ?? text.t('tempest.signaturePad.undo')} disabled={disabled || empty} onPress={pad.undo} />
          <Button size="sm" variant="secondary" label={clearLabel ?? text.t('tempest.signaturePad.clear')} disabled={disabled || empty} onPress={pad.clear} />
        </View>
      ) : null}
    </View>
  );
}
