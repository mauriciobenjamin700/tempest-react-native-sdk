import { contrastRatio } from '../../../../styles/color';
import { AA_TEXT_CONTRAST, INDICATOR_CONTRAST } from '../../../../styles/tempestColors';
import { resolveLiveRouteColors } from '../../../../services/geo/LiveRouteMap/glyphs';
import { createTheme, darkTheme, lightTheme, type AppTheme } from '../../../../styles/theme';
import { themePresets, type ThemePresetName } from '../../../../styles/themePresets';

import { getAppBarToneColors } from '../AppBar/styles.module';
import { createStyles as authPageStyles } from '../AuthPage/styles.module';
import { createStyles as audioPlayerStyles } from '../AudioPlayer/styles.module';
import { createStyles as audioRecorderStyles } from '../AudioRecorder/styles.module';
import { getAlertToneStyles } from '../Alert/styles.module';
import type { AlertAppearance, AlertVariant } from '../Alert';
import { badgePaint } from '../Badge/paint';
import type { BadgeAppearance, BadgeVariant } from '../Badge';
import { buttonForegroundColor, createStyles as createButtonStyles } from '../Button/styles.module';
import type { ButtonVariant } from '../Button';
import { createStyles as chatStyles } from '../Chat/styles.module';
import { createStyles as checkboxStyles } from '../Checkbox/styles.module';
import { createStyles as copyButtonStyles } from '../CopyButton/styles.module';
import { createStyles as datePickerStyles } from '../DatePicker/styles.module';
import { createStyles as dateRangePickerStyles } from '../DateRangePicker/styles.module';
import { createStyles as fabStyles } from '../FloatingActionButton/styles.module';
import { createStyles as googleSignInStyles } from '../GoogleSignIn/styles.module';
import { createMonthGridStyles } from '../internal/monthGrid.styles';
import { createStyles as navigationRailStyles } from '../NavigationRail/styles.module';
import { createStyles as paginationStyles } from '../Pagination/styles.module';
import { createStyles as schedulerStyles } from '../Scheduler/styles.module';
import { createStyles as stepperStyles } from '../Stepper/styles.module';
import { createStyles as tagStyles } from '../Tag/styles.module';
import { createStyles as timelineStyles } from '../Timeline/styles.module';
import type { TimelineMarker } from '../Timeline';
import { toastToneColor } from '../Toast/styles.module';
import { createStyles as timePickerStyles } from '../TimePicker/styles.module';
import { createStyles as tourStyles } from '../Tour/styles.module';
import { createStyles as videoPlayerStyles } from '../VideoPlayer/styles.module';
import { createStyles as bottomNavigationStyles } from '../BottomNavigation/styles.module';

type Pair = { fg: unknown; bg: unknown };

function pair(styles: object, fill: string, ink: string, inkKey: 'color' | 'borderColor' = 'color'): Pair {
  const bag = styles as Record<string, Record<string, unknown>>;
  return { bg: bag[fill].backgroundColor, fg: bag[ink][inkKey] };
}

/**
 * Text or glyph that sits on an accent or danger fill, per component, as
 * `[name, (theme) => { fg, bg }]`. Icons painted in `index.tsx` read the same
 * `*OnSolid` token as the label next to them.
 */
const COMPONENT_PAIRS: readonly [string, (theme: AppTheme) => Pair][] = [
  ['AppBar primary', (t) => {
    const tone = getAppBarToneColors(t).primary;
    return { bg: tone.background, fg: tone.ink };
  }],
  ['AuthPage aside', (t) => pair(authPageStyles(t), 'aside', 'asideText')],
  ['AudioPlayer transport', (t) => ({ bg: audioPlayerStyles(t).transport.backgroundColor, fg: t.colors.primaryOnSolid })],
  ['AudioRecorder start', (t) => pair(audioRecorderStyles(t), 'button', 'buttonText')],
  ['AudioRecorder stop', (t) => pair(audioRecorderStyles(t), 'stop', 'stopText')],
  ['Badge primary solid', (t) => {
    const paint = badgePaint(t, 'primary', 'solid');
    return { bg: paint.box.backgroundColor, fg: paint.text.color };
  }],
  ['Badge danger solid', (t) => {
    const paint = badgePaint(t, 'danger', 'solid');
    return { bg: paint.box.backgroundColor, fg: paint.text.color };
  }],
  ['BottomNavigation badge', (t) => pair(bottomNavigationStyles(t), 'badge', 'badgeText')],
  ['Chat own bubble', (t) => pair(chatStyles(t), 'ownBubble', 'ownBodyText')],
  ['Checkbox checkmark', (t) => pair(checkboxStyles(t), 'boxActive', 'check', 'borderColor')],
  ['CopyButton copied', (t) => pair(copyButtonStyles(t), 'copied', 'labelCopied')],
  ['DatePicker month', (t) => pair(datePickerStyles(t), 'monthCellActive', 'monthTextActive')],
  ['DateRangePicker preset', (t) => pair(dateRangePickerStyles(t), 'presetChipActive', 'presetLabelActive')],
  ['FloatingActionButton primary', (t) => pair(fabStyles(t), 'variant_primary', 'label_primary')],
  ['GoogleSignIn filled_blue', (t) => pair(googleSignInStyles(t), 'theme_filled_blue', 'text_filled_blue')],
  ['month grid selected day', (t) => pair(createMonthGridStyles(t), 'daySelected', 'dayTextSelected')],
  ['NavigationRail badge', (t) => pair(navigationRailStyles(t), 'badge', 'badgeText')],
  ['Pagination current page', (t) => pair(paginationStyles(t), 'pageActive', 'pageTextActive')],
  ['Scheduler event', (t) => pair(schedulerStyles(t), 'event', 'eventText')],
  ['Scheduler all-day event', (t) => pair(schedulerStyles(t), 'allDayEvent', 'eventText')],
  ['Stepper completed dot', (t) => pair(stepperStyles(t), 'dotCompleted', 'dotTextCompleted')],
  ['TimePicker cell', (t) => pair(timePickerStyles(t), 'cellActive', 'cellTextActive')],
  ['Tour primary', (t) => pair(tourStyles(t), 'primary', 'primaryText')],
  ['VideoPlayer primary control', (t) => ({ bg: videoPlayerStyles(t).primary.backgroundColor, fg: t.colors.primaryOnSolid })],
];

const SOLID_BUTTON_VARIANTS: readonly ButtonVariant[] = ['primary', 'danger', 'success', 'secondary', 'soft'];

const THEMES: readonly [string, AppTheme][] = [
  ['default light', lightTheme],
  ['default dark', darkTheme],
  ...(Object.keys(themePresets) as ThemePresetName[]).flatMap((name): [string, AppTheme][] => [
    [`${name} light`, createTheme('light', themePresets[name])],
    [`${name} dark`, createTheme('dark', themePresets[name])],
  ]),
];

function ratio(foreground: unknown, background: unknown): number {
  return contrastRatio(String(background), String(foreground));
}

function pairRatio({ fg, bg }: Pair): number {
  return ratio(fg, bg);
}

describe.each(THEMES)('solid fills in %s', (_label, theme) => {
  test('primarySolid / primaryOnSolid clear AA', () => {
    expect(ratio(theme.colors.primaryOnSolid, theme.colors.primarySolid)).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });

  test('dangerSolid / dangerOnSolid clear AA', () => {
    expect(ratio(theme.colors.dangerOnSolid, theme.colors.dangerSolid)).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });

  test.each(SOLID_BUTTON_VARIANTS)('Button %s label clears AA over its fill', (variant) => {
    const styles = createButtonStyles(theme);
    const background = styles[`variant_${variant}`].backgroundColor;
    expect(ratio(buttonForegroundColor(theme, variant), background)).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });
});

describe.each(THEMES)('components with text on a solid fill in %s', (_label, theme) => {
  test.each(COMPONENT_PAIRS)('%s clears AA', (_name, read) => {
    const { fg, bg } = read(theme);
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });
});

describe.each(['#facc15', '#22d3ee', '#84cc16', '#777777', '#5b7cfa', '#000000', '#ffffff'])(
  'createTheme with primary %s',
  (primary) => {
    test.each(['light', 'dark'] as const)('derives a readable primary solid pair in %s', (mode) => {
      const { colors } = createTheme(mode, { primary });
      expect(['#ffffff', '#1f0606']).toContain(colors.primaryOnSolid);
      expect(ratio(colors.primaryOnSolid, colors.primarySolid)).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
    });
  }
);

const BADGE_VARIANTS: readonly BadgeVariant[] = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'];
const APPEARANCES: readonly BadgeAppearance[] = ['soft', 'solid', 'outline'];
const ALERT_VARIANTS: readonly AlertVariant[] = ['neutral', 'info', 'success', 'warning', 'danger'];
const TAG_VARIANTS = ['neutral', 'primary', 'success', 'warning', 'danger', 'info'] as const;
const TIMELINE_MARKERS: readonly TimelineMarker[] = ['primary', 'success', 'warning', 'danger', 'neutral'];
const MAP_FILLS = ['origin', 'stop', 'destination', 'visited'] as const;

/**
 * Backgrounds an `outline` (transparent) element can sit on: the page and the
 * two surfaces a card or list paints.
 */
function surfaces(theme: AppTheme): string[] {
  return [theme.colors.background, theme.colors.surface, theme.colors.surfaceSubtle];
}

/**
 * Worst contrast of `ink` over what an appearance paints behind it: the box
 * fill for `soft` / `solid`, every surface for `outline`.
 */
function worstOver(theme: AppTheme, ink: unknown, fill: unknown, appearance: AlertAppearance): number {
  const backgrounds = appearance === 'outline' ? surfaces(theme) : [String(fill)];
  return Math.min(...backgrounds.map((background) => ratio(ink, background)));
}

describe.each(THEMES)('status text on tints, outlines and markers in %s', (_label, theme) => {
  test.each(BADGE_VARIANTS.flatMap((v) => APPEARANCES.map((a) => [v, a] as const)))(
    'Badge %s %s text clears AA',
    (variant, appearance) => {
      const paint = badgePaint(theme, variant, appearance);
      expect(worstOver(theme, paint.text.color, paint.box.backgroundColor, appearance)).toBeGreaterThanOrEqual(
        AA_TEXT_CONTRAST
      );
    }
  );

  test.each(TAG_VARIANTS)('Tag %s label clears AA over its tint', (variant) => {
    expect(pairRatio(pair(tagStyles(theme), `variant_${variant}`, `text_${variant}`))).toBeGreaterThanOrEqual(
      AA_TEXT_CONTRAST
    );
  });

  test.each(ALERT_VARIANTS.flatMap((v) => APPEARANCES.map((a) => [v, a] as const)))(
    'Alert / Banner %s %s text clears AA',
    (variant, appearance) => {
      const tone = getAlertToneStyles(theme, variant, appearance);
      expect(worstOver(theme, tone.text.color, tone.container.backgroundColor, appearance)).toBeGreaterThanOrEqual(
        AA_TEXT_CONTRAST
      );
    }
  );

  test.each(['success', 'warning', 'danger', 'info'] as const)('Toast %s accent border clears 3:1', (variant) => {
    expect(ratio(toastToneColor(theme, variant), theme.colors.surface)).toBeGreaterThanOrEqual(INDICATOR_CONTRAST);
  });

  test.each(TIMELINE_MARKERS)('Timeline %s marker icon clears 3:1', (marker) => {
    expect(pairRatio(pair(timelineStyles(theme), `marker_${marker}`, `markerIcon_${marker}`))).toBeGreaterThanOrEqual(
      INDICATOR_CONTRAST
    );
  });

  test.each(MAP_FILLS)('LiveRouteMap %s glyph text clears AA over its fill', (kind) => {
    const colors = resolveLiveRouteColors(theme);
    expect(ratio(colors.ink[kind], colors[kind])).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });

  test('LiveRouteMap badge count clears AA over its fill', () => {
    const colors = resolveLiveRouteColors(theme);
    expect(ratio(colors.badgeInk, colors.badge)).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
  });
});

describe.each(['#facc15', '#22d3ee', '#84cc16', '#777777', '#5b7cfa', '#000000', '#ffffff'])(
  'createTheme with primary %s, primary tints',
  (primary) => {
    test.each(['light', 'dark'] as const)('Badge and Tag primary text clear AA in %s', (mode) => {
      const theme = createTheme(mode, { primary });
      for (const appearance of APPEARANCES) {
        const paint = badgePaint(theme, 'primary', appearance);
        expect(worstOver(theme, paint.text.color, paint.box.backgroundColor, appearance)).toBeGreaterThanOrEqual(
          AA_TEXT_CONTRAST
        );
      }
      expect(pairRatio(pair(tagStyles(theme), 'variant_primary', 'text_primary'))).toBeGreaterThanOrEqual(
        AA_TEXT_CONTRAST
      );
    });
  }
);

describe('default solid tokens keep the base colors', () => {
  test('accent and danger are untouched', () => {
    expect(lightTheme.colors.accent).toBe('#4F6EF7');
    expect(darkTheme.colors.accent).toBe('#6E89FF');
    expect(lightTheme.colors.danger).toBe('#DC2626');
    expect(darkTheme.colors.danger).toBe('#F87171');
  });

  test('neutralSolid is the web gray-700 in both schemes and follows a custom gray ramp', () => {
    expect(lightTheme.colors.neutralSolid).toBe('#344054');
    expect(darkTheme.colors.neutralSolid).toBe('#344054');
    for (const mode of ['light', 'dark'] as const) {
      const { colors } = createTheme(mode, { gray: '#64748b' });
      expect(ratio(colors.neutralOnSolid, colors.neutralSolid)).toBeGreaterThanOrEqual(AA_TEXT_CONTRAST);
    }
  });
});
