import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { Button } from '../Button';
import { ThemedText } from '../ThemedText';
import { createStyles } from './styles.module';

/**
 * Props of {@link EmptyState}. Same API as the web SDK `EmptyStateProps`
 * (`icon`, `title`, `description`, `action`).
 *
 * Platform divergences: `className` → `style`; `actionLabel` + `onAction`
 * are a native shortcut that renders a primary {@link Button}.
 */
export type EmptyStateProps = {
  /** Illustration in a round tinted badge above the title. */
  icon?: ReactNode;
  /** Headline. Text is wrapped in a heading `Text`. */
  title: ReactNode;
  /** Supporting text under the title. Text is wrapped in a secondary `Text`. */
  description?: ReactNode;
  /** Call to action under the text, e.g. a `<Button>`. Wins over `actionLabel`/`onAction`. */
  action?: ReactNode;
  /** Label of the built-in primary button; it renders only together with `onAction`. */
  actionLabel?: string;
  /** Press handler of the built-in button; it renders only together with `actionLabel`. */
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Centered "nothing here yet" placeholder with an optional icon and call
 * to action. Pass any node as `action` (as on the web), or the
 * `actionLabel` + `onAction` pair for the default primary button.
 *
 * @example
 * <EmptyState title="Nenhum pedido" description="Crie o primeiro." action={<Button label="Novo pedido" onPress={create} />} />
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  actionLabel,
  onAction,
  style,
}: EmptyStateProps) {
  const styles = useStyles(createStyles);
  const cta =
    action ??
    (actionLabel && onAction ? (
      <Button label={actionLabel} onPress={onAction} variant="primary" size="md" />
    ) : null);

  return (
    <View style={[styles.container, style]}>
      {icon ? <View style={styles.iconWrapper}>{icon}</View> : null}

      <View style={styles.textGroup}>
        {renderTextChildren(title, (text) => (
          <ThemedText type="heading" style={styles.title}>
            {text}
          </ThemedText>
        ))}
        {renderTextChildren(description, (text) => (
          <ThemedText type="small" themeColor="textSecondary" style={styles.description}>
            {text}
          </ThemedText>
        ))}
      </View>

      {cta ? <View style={styles.action}>{cta}</View> : null}
    </View>
  );
}
