import { type PropsWithChildren, type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStyles } from '@/shared/hooks';

import { ThemedText } from '../ThemedText';
import { ThemedView } from '../ThemedView';
import { createStyles } from './styles.module';

export type CollapsibleProps = PropsWithChildren<{
  title: string;
  defaultOpen?: boolean;
  icon?: ReactNode;
}>;

export function Collapsible({
  children,
  title,
  defaultOpen = false,
  icon,
}: CollapsibleProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const styles = useStyles(createStyles);

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={({ pressed }) => [styles.heading, pressed && styles.pressedHeading]}
        onPress={() => setIsOpen((value) => !value)}>
        <View style={styles.iconChip}>
          <View style={isOpen ? styles.chevronOpen : undefined}>
            {icon ?? (
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.chevron}>
                ›
              </ThemedText>
            )}
          </View>
        </View>

        <ThemedText type="smallBold">{title}</ThemedText>
      </Pressable>

      {isOpen ? (
        <ThemedView type="surfaceSubtle" style={styles.content}>
          {children}
        </ThemedView>
      ) : null}
    </View>
  );
}
