import { type ReactNode, useContext } from 'react';
import { View, type ViewProps } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { MainLandmarkContext } from '../AppShell/landmark';
import { themedTextWrap } from '../internal/themedTextWrap';
import { SectionHeader } from '../SectionHeader';
import { createStyles } from './styles.module';

/**
 * Props of {@link Page}. Same slots as the web SDK.
 *
 * Platform divergences: `as` maps to the accessibility role (`'main'` →
 * `role="main"`, `'div'` → no role) instead of an element; `className` and
 * the HTML attributes become `ViewProps`. The page does not scroll by itself:
 * put it in a `ScrollView` (or `ScreenLayout`) when the content can overflow.
 */
export type PageProps = Omit<ViewProps, 'children'> & {
  title?: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  toolbar?: ReactNode;
  footer?: ReactNode;
  padded?: boolean;
  as?: 'main' | 'div';
  children?: ReactNode;
};

/**
 * Screen wrapper: a level-1 `SectionHeader` (eyebrow, title, description,
 * actions), an optional toolbar row, the content and an optional footer.
 * Carries the `main` role, except inside `AppShell`, whose content area
 * already is the main landmark. Text-like slots are wrapped in a `Text`.
 *
 * @example
 * <Page title="Pedidos" description="Acompanhe seus pedidos" actions={<Button label="Novo" />}>
 *   <OrderList />
 * </Page>
 */
export function Page({
  title,
  eyebrow,
  description,
  actions,
  toolbar,
  footer,
  padded = true,
  as,
  style,
  children,
  ...props
}: PageProps) {
  const styles = useStyles(createStyles);
  const insideMain = useContext(MainLandmarkContext);
  const root = as ?? (insideMain ? 'div' : 'main');

  return (
    <View
      role={root === 'main' ? 'main' : undefined}
      style={[styles.page, padded && styles.padded, style]}
      {...props}>
      <SectionHeader
        level={1}
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={actions}
      />
      {toolbar ? (
        <View style={styles.toolbar}>{renderTextChildren(toolbar, themedTextWrap)}</View>
      ) : null}
      <View style={styles.content}>{renderTextChildren(children, themedTextWrap)}</View>
      {footer ? (
        <View style={styles.footer}>{renderTextChildren(footer, themedTextWrap)}</View>
      ) : null}
    </View>
  );
}
