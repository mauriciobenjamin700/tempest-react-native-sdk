import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, View, type ViewProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { NAVIGATION_RAIL_MESSAGES } from '../../../../services/i18n/messages/navigationRail';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { navItemLabel } from '../internal/navItemLabel';
import { themedTextWrap } from '../internal/themedTextWrap';
import { createStyles } from './styles.module';

/** One destination of a {@link NavigationRail}. Same shape as the web SDK; `K` narrows `key`. */
export type NavigationRailItem<K extends string = string> = {
  /** Unique identifier, used as key and for value matching. */
  key: K;
  /** Visible label. */
  label: ReactNode;
  /** Icon rendered above the label. */
  icon?: ReactNode;
  /** Badge content rendered over the icon. */
  badge?: ReactNode;
  /** When true, the item is not selectable. */
  disabled?: boolean;
};

export type NavigationRailLabelVisibility = 'all' | 'selected' | 'none';

/**
 * Props of {@link NavigationRail}. Same as the web SDK.
 *
 * Platform divergences: `className` becomes `style`; the landmark name is
 * `accessibilityLabel` (default `tempest.navigationRail.label`), and `locale`
 * is a native addition; the active item sets `aria-current="page"` for web
 * alongside `accessibilityState.selected` for native. Icons do not inherit a
 * color as in CSS: tint them yourself for the active state. Plain-string
 * `header`, `footer` and `icon` (an emoji) are wrapped in the theme's body text.
 */
export type NavigationRailProps<K extends string = string> = Omit<ViewProps, 'children'> & {
  items: NavigationRailItem<K>[];
  /** Key of the active item; a plain string, so `activeNavKey(pathname, keys)` fits. */
  value: string;
  /** Receives the pressed item's `key`, typed `K` (inferred from `items`). */
  onChange: (key: K) => void;
  header?: ReactNode;
  footer?: ReactNode;
  labelVisibility?: NavigationRailLabelVisibility;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Vertical, compact navigation column for tablet and desktop windows: each
 * item stacks an icon over its label, the active one is tinted with the
 * accent. `labelVisibility="selected"` shows only the active label, `"none"`
 * gives an icon-only rail (the label is still the accessible name). Keys are
 * generic (`K`): literal keys (or Expo Router typed routes) flow to `onChange`.
 *
 * @example
 * <NavigationRail
 *   items={[{ key: 'home', label: 'Início', icon: <HomeIcon /> }]}
 *   value={tab}
 *   onChange={setTab}
 * />
 */
export function NavigationRail<K extends string = string>({
  items,
  value,
  onChange,
  header,
  footer,
  labelVisibility = 'all',
  accessibilityLabel,
  locale,
  style,
  ...props
}: NavigationRailProps<K>) {
  const styles = useStyles(createStyles);
  const text = useTempestText(NAVIGATION_RAIL_MESSAGES, locale);
  const headerNode = renderTextChildren(header, themedTextWrap);
  const footerNode = renderTextChildren(footer, themedTextWrap);

  return (
    <View
      role="navigation"
      accessibilityLabel={accessibilityLabel ?? text.t('tempest.navigationRail.label')}
      style={[styles.rail, style]}
      {...props}>
      {headerNode != null ? <View style={styles.header}>{headerNode}</View> : null}
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}>
        {items.map((item) => {
          const active = item.key === value;
          const disabled = Boolean(item.disabled);
          const showLabel = labelVisibility === 'all' || (labelVisibility === 'selected' && active);
          const badgeNode = renderTextChildren(item.badge, styles.badgeText);
          const currentProps = active ? { 'aria-current': 'page' as const } : {};
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={navItemLabel(item.label, item.badge)}
              accessibilityState={{ selected: active, disabled }}
              disabled={disabled}
              onPress={() => onChange(item.key)}
              {...currentProps}
              style={({ pressed }) => [
                styles.item,
                active && styles.itemActive,
                pressed && !active && styles.itemPressed,
                disabled && styles.itemDisabled,
              ]}>
              <View style={styles.iconWrap}>
                {renderTextChildren(item.icon, themedTextWrap)}
                {badgeNode != null ? <View style={styles.badge}>{badgeNode}</View> : null}
              </View>
              {showLabel
                ? renderTextChildren(item.label, (text) => (
                    <Text numberOfLines={1} style={[styles.label, active && styles.labelActive]}>
                      {text}
                    </Text>
                  ))
                : null}
            </Pressable>
          );
        })}
      </ScrollView>
      {footerNode != null ? <View style={styles.footer}>{footerNode}</View> : null}
    </View>
  );
}
