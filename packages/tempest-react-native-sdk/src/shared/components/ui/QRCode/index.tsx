import { useMemo } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import {
  encodeQR,
  matrixToPath,
  QRCapacityError,
  type QREncodeOptions,
  type QRErrorCorrection,
  type QRMatrix,
  type QRMode,
} from './encode';

export { encodeQR, matrixToPath, QRCapacityError };
export type { QREncodeOptions, QRErrorCorrection, QRMatrix, QRMode };

/**
 * Props of {@link QRCode}. Same as the web SDK (`value`, `size`, `level`,
 * `margin`, `color`, `background`, `label`); the `<div>` HTML attributes
 * become `style`.
 */
export type QRCodeProps = {
  /** The payload. Encoded as UTF-8 when it is not plain digits or upper-case text. */
  value: string;
  /** Rendered side in px, quiet zone included. Default `160`. */
  size?: number;
  /** Error correction level. Default `"M"`. */
  level?: QRErrorCorrection;
  /** Quiet zone in modules. The standard asks for 4; below that, scanners start to miss. */
  margin?: number;
  /** Module color. Defaults to black — see the note on dark mode below. */
  color?: string;
  /** Background color. Defaults to white. */
  background?: string;
  /**
   * Accessible name. Defaults to naming the payload, because a screen reader
   * user cannot scan the symbol: the content has to reach them as text.
   */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

const BLACK = '#000000';
const WHITE = '#ffffff';

/**
 * A QR symbol, encoded on the device and drawn with `react-native-svg`.
 *
 * No dependency and no network round trip: the ISO/IEC 18004 encoder is ported
 * from the web SDK (byte-identical output). Everything is one path with
 * horizontal runs merged, so even large versions stay cheap to draw. The
 * encode and the path are memoized on `value`/`level`/`margin`, like the web
 * SDK's `useMemo`, so a re-render that only changes colors or size does not
 * re-run the encoder.
 *
 * The colors are **black on white in both themes, on purpose** — the one part
 * of the SDK that ignores the theme. Scanners expect dark-on-light; a symbol
 * flipped for dark mode scans slowly or not at all. Override `color` and
 * `background` only with a scanner in hand.
 *
 * Platform divergence: `react-native-svg` has no `shapeRendering="crispEdges"`,
 * so at a `size` that is not a multiple of the module count the edges are
 * anti-aliased; pick a `size` divisible by the symbol side for the sharpest
 * result.
 *
 * @throws {QRCapacityError} When the payload is too long for a version-40
 * symbol at the chosen level — a programming error, not a state to render.
 *
 * @example
 * <QRCode value="https://tempest.dev" />
 * <QRCode value={pixPayload} level="H" size={220} label="QR do Pix" />
 */
export function QRCode({
  value,
  size = 160,
  level = 'M',
  margin = 4,
  color = BLACK,
  background = WHITE,
  label,
  style,
}: QRCodeProps) {
  const matrix = useMemo(() => encodeQR(value, { level }), [value, level]);
  const path = useMemo(() => matrixToPath(matrix, margin), [matrix, margin]);
  const side = matrix.size + margin * 2;

  return (
    <View
      style={[{ width: size, height: size }, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label ?? `QR code: ${value}`}>
      <Svg width={size} height={size} viewBox={`0 0 ${side} ${side}`}>
        <Rect width={side} height={side} fill={background} />
        <Path d={path} fill={color} />
      </Svg>
    </View>
  );
}
