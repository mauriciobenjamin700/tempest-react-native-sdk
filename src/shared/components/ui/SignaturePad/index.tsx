import type { Ref } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStyles, useTheme } from '@/shared/hooks';

import { Button } from '../Button';
import { strokeToPath } from './signatureSvg';
import { createStyles } from './styles.module';
import { type SignaturePadHandle, useSignatureStrokes } from './useSignatureStrokes';

export type { SignaturePadHandle };

/**
 * Props of {@link SignaturePad}. Mirrors the web SDK `SignaturePadProps`;
 * `className` becomes `style`. Drawing uses the React Native responder
 * system, which behaves the same on Android, iOS and web.
 */
export type SignaturePadProps = {
  /** Surface width. Default `400`. */
  width?: number;
  /** Surface height. Default `160`. */
  height?: number;
  /** Stroke colour. Defaults to the theme `text` colour. */
  penColor?: string;
  /** Stroke width. Default `2`. */
  penWidth?: number;
  /** Blocks drawing and dims the surface. */
  disabled?: boolean;
  /** Accessible name of the surface. Default `"Assinatura"`. */
  label?: string;
  /** Called when a stroke starts. */
  onBegin?: () => void;
  /** Called when a stroke ends, with the signature as an SVG data URL. */
  onEnd?: (dataUrl: string) => void;
  /** Called whenever the emptiness changes. */
  onEmptyChange?: (isEmpty: boolean) => void;
  /** Renders the Clear/Undo buttons. Default `true`. */
  showActions?: boolean;
  /** Clear button. Default `"Limpar"`. */
  clearLabel?: string;
  /** Undo button. Default `"Desfazer"`. */
  undoLabel?: string;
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
  width = 400,
  height = 160,
  penColor,
  penWidth = 2,
  disabled = false,
  label = 'Assinatura',
  onBegin,
  onEnd,
  onEmptyChange,
  showActions = true,
  clearLabel = 'Limpar',
  undoLabel = 'Desfazer',
  ref,
  style,
}: SignaturePadProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const color = penColor ?? theme.colors.text;
  const pad = useSignatureStrokes({ width, height, penColor: color, penWidth, disabled, ref, onBegin, onEnd, onEmptyChange });
  const empty = pad.strokes.length === 0;

  return (
    <View style={[styles.wrapper, style]}>
      <View
        role="img"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        {...pad.responder}
        style={[styles.surface, { width, height }, disabled && styles.disabled]}>
        <Svg width={width} height={height} pointerEvents="none">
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
      {showActions ? (
        <View style={styles.actions}>
          <Button size="sm" variant="ghost" label={undoLabel} disabled={disabled || empty} onPress={pad.undo} />
          <Button size="sm" variant="secondary" label={clearLabel} disabled={disabled || empty} onPress={pad.clear} />
        </View>
      ) : null}
    </View>
  );
}
