import { type ReactNode, useContext } from 'react';
import { Pressable, Text, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';
import { BOTTOM_NAVIGATION_MESSAGES } from '../../../../services/i18n/messages/bottomNavigation';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { BottomNavSlotContext } from '../AppShell/landmark';
import { navItemLabel } from '../internal/navItemLabel';
import { themedTextWrap } from '../internal/themedTextWrap';
import { resolveActiveKey } from '../Sidebar/resolve';
import { useTabKeyboard } from '../Tabs/useTabKeyboard';
import { createStyles } from './styles.module';

/** One destination of a {@link BottomNavigation}. Same shape as the web SDK; `K` narrows `key`. */
export type BottomNavigationItem<K extends string = string> = {
  /** Unique identifier, used as key and for value matching. */
  key: K;
  /** Visible label, also the accessible name. */
  label: ReactNode;
  /** Icon rendered above the label. */
  icon?: ReactNode;
  /** Badge content rendered over the icon (`0` included). */
  badge?: ReactNode;
  /** When true, the item is not selectable. */
  disabled?: boolean;
  /** Route of the item. Not rendered as a link: it only feeds `match="route"`, as in `Sidebar`. */
  href?: string;
};

/**
 * Props of {@link BottomNavigation}. Same as the web SDK.
 *
 * Platform divergences: `className` becomes `style`; the bar is a `tablist`
 * of `tab`s with `accessibilityState.selected` (the web SDK renders a `nav`
 * of links with `aria-current`), named by `accessibilityLabel` (default
 * `tempest.bottomNavigation.label`); `href` does not render a link, so
 * navigate from `onChange`; `locale` is a native addition. Icons do not
 * inherit a color as in CSS: tint them yourself for the active state.
 */
export type BottomNavigationProps<K extends string = string> = Omit<ViewProps, 'children'> & {
  items: BottomNavigationItem<K>[];
  /** The active item: its `key`, or the current route with `match="route"`. */
  value?: string;
  /** `'key'` (default) compares `value` with `key`; `'route'` lights the longest `href` covering it. */
  match?: 'key' | 'route';
  /** Receives the pressed item's `key`, typed `K` (inferred from `items`). */
  onChange?: (key: K) => void;
  /** Show the label below each icon. Default `true`; the label stays the accessible name. */
  showLabels?: boolean;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Bottom tab bar for phone windows, made for the `bottomNav` slot of
 * `AppShell`. 3–5 items recommended; each stacks an icon over its label and
 * the active one is tinted with the accent. Pads the bottom and side
 * safe-area insets itself, except inside `AppShell`, whose slot already does.
 * Takes the same item contract as `Sidebar` (`href` + `match="route"`), so
 * one list feeds both. On the web, arrow keys, `Home` and `End` move the
 * focus between tabs.
 *
 * @example
 * <AppShell
 *   sidebar={<Sidebar items={items} value={pathname} match="route" />}
 *   bottomNav={
 *     <BottomNavigation items={items} value={pathname} match="route" onChange={router.navigate} />
 *   }>
 *   {content}
 * </AppShell>
 */
export function BottomNavigation<K extends string = string>({
  items,
  value,
  match = 'key',
  onChange,
  showLabels = true,
  accessibilityLabel,
  locale,
  style,
  ...props
}: BottomNavigationProps<K>) {
  const styles = useStyles(createStyles);
  const text = useTempestText(BOTTOM_NAVIGATION_MESSAGES, locale);
  const inShellSlot = useContext(BottomNavSlotContext);
  const activeKey = resolveActiveKey(items, value, match);
  const keyboardProps = useTabKeyboard({
    items: items.map((item) => ({ id: item.key, disabled: item.disabled })),
    activeId: activeKey,
    activation: 'manual',
    onActivate: (key) => onChange?.(key as K),
    reveal: () => undefined,
  });

  const bar = (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel ?? text.t('tempest.bottomNavigation.label')}
      style={[styles.bar, inShellSlot ? style : null]}
      {...props}>
      {items.map((item, index) => {
        const active = item.key === activeKey;
        const disabled = Boolean(item.disabled);
        const badgeNode = renderTextChildren(item.badge, styles.badgeText);
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={navItemLabel(item.label, item.badge)}
            accessibilityState={{ selected: active, disabled }}
            aria-selected={active}
            disabled={disabled}
            onPress={() => onChange?.(item.key)}
            {...keyboardProps(index, item.key)}
            style={({ pressed }) => [
              styles.item,
              pressed && !active && styles.itemPressed,
              disabled && styles.itemDisabled,
            ]}>
            <View style={styles.iconWrap}>
              {renderTextChildren(item.icon, themedTextWrap)}
              {badgeNode != null ? <View style={styles.badge}>{badgeNode}</View> : null}
            </View>
            {showLabels
              ? renderTextChildren(item.label, (label) => (
                  <Text numberOfLines={1} style={[styles.label, active && styles.labelActive]}>
                    {label}
                  </Text>
                ))
              : null}
          </Pressable>
        );
      })}
    </View>
  );

  if (inShellSlot) return bar;
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={[styles.barFramed, style]}>
      {bar}
    </SafeAreaView>
  );
}
