import Svg, { Path } from 'react-native-svg';

const PATHS = {
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M7 4h3.5v16H7zM13.5 4H17v16h-3.5z',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  stop: 'M6 6h12v12H6z',
  retake: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4',
  share: 'M18 8a3 3 0 1 0-3-3M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  message: 'M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  upload: 'M12 16V4m0 0L8 8m4-4l4 4M4 20h16',
  close: 'M6 6l12 12M18 6L6 18',
  torch: 'M9 2h6l-1 7h-4zM10 9h4v13h-4z',
  fullscreen: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  volume: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6',
  muted: 'M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6',
  scan: 'M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M7 12h10',
} as const;

/** Name of a glyph drawn by {@link MediaIcon}. */
export type MediaIconName = keyof typeof PATHS;

const FILLED: ReadonlySet<MediaIconName> = new Set<MediaIconName>(['play', 'pause', 'stop']);

/**
 * Small stroke icon set shared by the media, upload and share components.
 * Drawn with `react-native-svg` so it renders the same on Android, iOS and
 * web and takes its colour from the caller's theme token. Always hidden from
 * assistive technology: the surrounding control carries the accessible name.
 */
export function MediaIcon({
  name,
  color,
  size = 18,
}: {
  name: MediaIconName;
  color: string;
  size?: number;
}) {
  const filled = FILLED.has(name);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden>
      <Path
        d={PATHS[name]}
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth={filled ? 0 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
