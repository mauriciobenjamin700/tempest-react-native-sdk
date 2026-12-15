import type { ReactNode } from 'react';
import { type DimensionValue, Text, View, type ViewProps } from 'react-native';

import { useStyles } from '@/shared/hooks';
import { renderTextChildren, textOf } from '@/shared/utils';

import { activeNavIndex } from './activeNavKey';
import { SidebarEntry as SidebarRow } from './SidebarEntry';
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
 * landmark name is `accessibilityLabel`, default the PT-BR "Navegação
 * lateral".
 */
export type SidebarProps = Omit<ViewProps, 'children'> & {
  header?: ReactNode;
  items: SidebarEntry[];
  value?: string;
  match?: 'key' | 'route';
  onChange?: (key: string) => void;
  footer?: ReactNode;
  collapsed?: boolean;
  width?: number | string;
  collapsedWidth?: number | string;
};

function toDimension(value: number | string): DimensionValue {
  if (typeof value === 'number') return value;
  return /px$/.test(value) ? Number.parseFloat(value) : (value as DimensionValue);
}

function resolveActiveKey(
  entries: readonly SidebarEntry[],
  value: string | undefined,
  match: 'key' | 'route'
): string | undefined {
  if (match === 'key' || value === undefined) return value;
  const items = entries.filter(
    (entry): entry is { type?: 'item' } & SidebarItem =>
      entry.type !== 'section' && entry.type !== 'separator'
  );
  const candidates = items.map((item) => item.href ?? item.key);
  return items[activeNavIndex(value, candidates)]?.key;
}

/**
 * Side navigation for tablet and desktop windows (pair with `<Show above="md">`
 * or put it in `AppShell`'s `sidebar` slot). `items` takes section headings
 * (announced as labelled groups) and separators; `match="route"` lights the
 * item whose `href`/`key` is the longest path covering `value`, so the app
 * can pass `usePathname()` straight in.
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
export function Sidebar({
  header,
  items,
  value,
  onChange,
  match = 'key',
  footer,
  collapsed = false,
  width = 240,
  collapsedWidth = 64,
  accessibilityLabel = 'Navegação lateral',
  style,
  ...props
}: SidebarProps) {
  const styles = useStyles(createStyles);
  const activeKey = resolveActiveKey(items, value, match);
  const row = (item: SidebarItem) => (
    <SidebarRow
      key={item.key}
      item={item}
      active={item.key === activeKey}
      collapsed={collapsed}
      onSelect={onChange}
    />
  );

  return (
    <View
      style={[styles.sidebar, { width: toDimension(collapsed ? collapsedWidth : width) }, style]}
      {...props}>
      {header ? <View style={styles.header}>{header}</View> : null}
      <View role="navigation" accessibilityLabel={accessibilityLabel} style={styles.nav}>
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
      </View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}
