import { createElement, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { normalizeIconName, type IconName } from '../../../../services/icons/names';
import { useIcon } from '../../../../services/icons/useIcon';
import { useIconContext } from '../../../../services/icons/IconProvider';
import { type IconComponent } from '../../../../services/icons/types';
import { useTheme } from '../../../hooks/useTheme';

import { hiddenSvgProps, labelledSvgProps } from '../internal/svgProps';

type IconBaseProps = {
  /** Width and height in px. Defaults to the provider's value, then `24`. */
  size?: number;
  /** Stroke width. Defaults to the provider's value, then the icon set's. */
  strokeWidth?: number;
  /** Glyph color. Defaults to the theme's `text` color. */
  color?: string;
  /** Rendered for a slug that resolves to nothing. Defaults to nothing. */
  fallback?: ReactNode;
  /**
   * Clean up `name` before looking it up (`shopping_cart`, `" Save"`, a
   * deprecated lucide slug). Default `true`. Ignored with `icon`.
   */
  normalize?: boolean;
  /**
   * Accessible name. Without it the icon is decorative and hidden from screen
   * readers, the same as `aria-hidden` SVGs on web.
   */
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

type IconByNameProps = IconBaseProps & { name: IconName | (string & {}); icon?: never };

type IconByComponentProps = IconBaseProps & { icon: IconComponent; name?: never };

/** Props of {@link Icon}: address the glyph by slug or by component. */
export type IconProps = IconByNameProps | IconByComponentProps;

const warnedSlugs = new Set<string>();

function warnUnknownIcon(name: string): void {
  if (!__DEV__ || warnedSlugs.has(name)) return;
  warnedSlugs.add(name);
  console.warn(
    `[tempest-react-native-sdk] <Icon name="${name}" /> — no icon for this slug. ` +
      'Use a built-in slug (see `iconNames`) or add one with `registerIcons`.'
  );
}

/**
 * Render an icon by lucide slug, the same addressing as `tempest-react-sdk`.
 *
 * Divergence: the web SDK reaches all ~2000 lucide icons; here the slugs in
 * `iconNames` are drawn with Solar glyphs out of the box, and any other slug
 * renders once the app registers a component for it (`registerIcons` or
 * `<IconProvider registry>`). An unknown slug renders `fallback` and warns once
 * in development; it never throws. `size` is numeric only. The accessibility
 * props sent to the glyph follow the platform: `aria-hidden` / `role="img"` on
 * web, the native `accessible` family on Android and iOS (see `svgProps`).
 *
 * @example
 * <Icon name="search" size={18} />
 * <Icon name={row.iconSlug} fallback={<Skeleton width={24} height={24} />} />
 * <Icon icon={RocketIcon} accessibilityLabel="Lançar" />
 */
export function Icon({
  name,
  icon,
  size,
  strokeWidth,
  color,
  fallback = null,
  normalize = true,
  accessibilityLabel,
  testID,
  style,
}: IconProps) {
  const theme = useTheme();
  const context = useIconContext();
  const slug = name === undefined ? undefined : normalize ? normalizeIconName(name) : name;
  const fromSlug = useIcon(slug);
  const Resolved = icon ?? fromSlug;

  if (!Resolved) {
    if (name !== undefined) warnUnknownIcon(name);
    return <>{fallback}</>;
  }

  const sizeValue = size ?? context?.size ?? 24;
  const stroke = strokeWidth ?? context?.strokeWidth;
  const svgProps = {
    size: sizeValue,
    color: color ?? theme.colors.text,
    ...(stroke !== undefined ? { strokeWidth: stroke } : null),
    ...(accessibilityLabel ? labelledSvgProps(accessibilityLabel) : hiddenSvgProps()),
    testID,
    style,
  };
  return createElement(Resolved, svgProps);
}
