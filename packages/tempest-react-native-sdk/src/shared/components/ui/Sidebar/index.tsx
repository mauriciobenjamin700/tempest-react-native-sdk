import type { ReactNode } from 'react';
import { ScrollView, Text, View, type ViewProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren, textOf } from '../../../utils/renderTextChildren';
import { SIDEBAR_MESSAGES } from '../../../../services/i18n/messages/sidebar';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { themedTextWrap } from '../internal/themedTextWrap';
import { SidebarEntry as SidebarRow } from './SidebarEntry';
import { resolveActiveKey, toDimension } from './resolve';
import { createStyles } from './styles.module';
import { type SidebarEntry, type SidebarItem, toBlocks } from './types';

export { activeNavKey } from './activeNavKey';
export type { SidebarEntry, SidebarItem, SidebarSection, SidebarSeparator } from './types';

/**
 * Props of {@link Sidebar}. Same as the web SDK.
 *
 * Platform divergences: `className` becomes `style`; `width` strings accept
 * `"240px"` or a percentage (other CSS lengths are not understood by React
 * Native); `href` only feeds `match="route"` (see `SidebarItem`); the
 * landmark name is `accessibilityLabel` (default `tempest.sidebar.label`),
 * and `locale` is a native addition. The item list is a vertical `ScrollView` (the web `.nav` has
 * `overflow-y: auto`) while `header` and `footer` stay pinned; plain-string
 * `header`/`footer` are wrapped in the theme's body text.
 */
export type SidebarProps<K extends string = string> = Omit<ViewProps, 'children'> & {
  header?: ReactNode;
  items: SidebarEntry<K>[];
  value?: string;
  match?: 'key' | 'route';
  /** Receives the pressed item's `key`, typed `K` (inferred from `items`, e.g. Expo Router routes). */
  onChange?: (key: K) => void;
  footer?: ReactNode;
  collapsed?: boolean;
  width?: number | string;
  collapsedWidth?: number | string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * Side navigation for tablet and desktop windows (pair with `<Show above="md">`
 * or put it in `AppShell`'s `sidebar` slot). `items` takes section headings
 * (announced as labelled groups) and separators; `match="route"` lights the
 * item whose `href`/`key` is the longest path covering `value`, so the app
 * can pass `usePathname()` straight in. Item keys are generic (`K`), so with
 * Expo Router typed routes `onChange={(key) => router.push(key)}` type-checks
 * when the keys are route literals; plain `string` keys keep working.
 *
 * @example
 * <Sidebar
 *   match="route"
 *   value={pathname}
 *   onChange={(key) => router.push(key)}
 *   items={[
 *     { type: 'section', key: 'm', label: 'Monitoramento' },
 *     { key: '/overview', label: 'Visão geral' },
 *   ]}
 * />
 */
export function Sidebar<K extends string = string>({
  header,
  items,
  value,
  onChange,
  match = 'key',
  footer,
  collapsed = false,
  width = 240,
  collapsedWidth = 64,
  accessibilityLabel,
  locale,
  style,
  ...props
}: SidebarProps<K>) {
  const styles = useStyles(createStyles);
  const text = useTempestText(SIDEBAR_MESSAGES, locale);
  const activeKey = resolveActiveKey(items, value, match);
  const headerNode = renderTextChildren(header, themedTextWrap);
  const footerNode = renderTextChildren(footer, themedTextWrap);
  const select = onChange as ((key: string) => void) | undefined;
  const row = (item: SidebarItem) => (
    <SidebarRow
      key={item.key}
      item={item}
      active={item.key === activeKey}
      collapsed={collapsed}
      onSelect={select}
    />
  );

  return (
    <View
      style={[styles.sidebar, { width: toDimension(collapsed ? collapsedWidth : width) }, style]}
      {...props}>
      {headerNode != null ? <View style={styles.header}>{headerNode}</View> : null}
      <ScrollView
        role="navigation"
        accessibilityLabel={accessibilityLabel ?? text.t('tempest.sidebar.label')}
        style={styles.nav}
        contentContainerStyle={styles.navContent}>
        {toBlocks(items).map((block) => {
          if (block.kind === 'separator') {
            return <View key={block.key} role="separator" style={styles.separator} />;
          }
          if (!block.section) {
            return (
              <View key={block.key} style={styles.group}>
                {block.items.map(row)}
              </View>
            );
          }
          return (
            <View
              key={block.key}
              role="group"
              accessibilityLabel={textOf(block.section.label)}
              style={styles.group}>
              {!collapsed
                ? renderTextChildren(block.section.label, (text) => (
                    <Text style={styles.section}>{text}</Text>
                  ))
                : null}
              {block.items.map(row)}
            </View>
          );
        })}
      </ScrollView>
      {footerNode != null ? <View style={styles.footer}>{footerNode}</View> : null}
    </View>
  );
}
