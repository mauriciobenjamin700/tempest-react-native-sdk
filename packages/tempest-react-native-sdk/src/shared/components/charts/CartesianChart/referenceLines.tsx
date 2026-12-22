import { Line, Text as SvgText } from 'react-native-svg';

import type { PlotBox } from '../geometry';
import type { ChartReferenceLine } from '../types';

/** Props of {@link ReferenceLines}. */
export type ReferenceLinesProps = {
  lines?: readonly ChartReferenceLine[];
  box: PlotBox;
  y: (value: number) => number;
  axisColor: string;
};

/** Horizontal reference lines and optional right-aligned labels. */
export function ReferenceLines({ lines, box, y, axisColor }: ReferenceLinesProps) {
  if (!lines || lines.length === 0) return null;
  return (
    <>
      {lines.map((refLine, refIndex) => {
        const refY = y(refLine.y);
        const refColor = refLine.color ?? axisColor;
        const refDash = refLine.dashed === false ? undefined : '4 4';
        return (
          <Line
            key={`ref-line-${refIndex}`}
            x1={box.left}
            x2={box.left + box.width}
            y1={refY}
            y2={refY}
            stroke={refColor}
            strokeWidth={1.5}
            strokeDasharray={refDash}
          />
        );
      })}
      {lines.map((refLine, refIndex) =>
        refLine.label ? (
          <SvgText
            key={`ref-label-${refIndex}`}
            x={box.left + box.width - 4}
            y={Math.max(12, y(refLine.y) - 4)}
            textAnchor="end"
            fontSize={10}
            fill={refLine.color ?? axisColor}>
            {refLine.label}
          </SvgText>
        ) : null,
      )}
    </>
  );
}
