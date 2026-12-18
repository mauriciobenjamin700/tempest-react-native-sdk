import Svg, { Path } from 'react-native-svg';

import { hiddenSvgProps } from './svgProps';

/** Props of {@link LineIcon}. */
export type LineIconProps = {
  /** SVG path data drawn on a 24×24 stroke grid (lucide geometry). */
  paths: readonly string[];
  size?: number;
  color: string;
};

/** Stroke icon geometry shared by the overlay components, ported from lucide. */
export const LINE_ICONS = {
  check: ['M20 6 9 17l-5-5'],
  refresh: [
    'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8',
    'M21 3v5h-5',
    'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16',
    'M8 16H3v5',
  ],
  upload: ['M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242', 'M12 12v9', 'm16 16-4-4-4 4'],
  cloudOff: [
    'm2 2 20 20',
    'M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193',
    'M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07',
  ],
  alert: ['m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3', 'M12 9v4', 'M12 17h.01'],
  wifi: ['M12 20h.01', 'M2 8.82a15 15 0 0 1 20 0', 'M5 12.859a10 10 0 0 1 14 0', 'M8.5 16.429a5 5 0 0 1 7 0'],
  close: ['M18 6 6 18', 'm6 6 12 12'],
  chevronLeft: ['m15 18-6-6 6-6'],
  chevronRight: ['m9 18 6-6-6-6'],
} as const;

/**
 * Decorative stroke icon drawn with `react-native-svg`, hidden from screen
 * readers: the control that holds it carries the accessible name.
 */
export function LineIcon({ paths, size = 16, color }: LineIconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...hiddenSvgProps()}>
      {paths.map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}
