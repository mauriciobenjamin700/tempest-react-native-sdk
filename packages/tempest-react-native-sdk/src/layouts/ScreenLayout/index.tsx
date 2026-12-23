import { type PropsWithChildren } from 'react';
import { ScrollView, type StyleProp, View, type ViewStyle } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useStyles } from '../../shared/hooks/useStyles';

import { createStyles } from './styles.module';

const DEFAULT_EDGES: Edge[] = ['top', 'left', 'right', 'bottom'];

export type ScreenLayoutProps = PropsWithChildren<{
  scrollable?: boolean;
  padded?: boolean;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}>;

/**
 * Base of a screen: a `SafeAreaView` on the theme background with the content
 * centered in a column capped at the layout's max content width.
 *
 * Props: `scrollable` wraps the content in a `ScrollView` (taps go through
 * while the keyboard is open, no scroll indicator; default `true`); `padded`
 * adds the theme's `lg` padding and a `lg` gap between children (default
 * `true`); `edges` are the safe-area edges to inset (default all four);
 * `style` styles the safe-area root and `contentContainerStyle` the content
 * column.
 *
 * @param props - {@link ScreenLayoutProps}.
 * @returns The screen frame.
 *
 * @example
 * <ScreenLayout edges={['top']}>
 *   <ThemedText type="title">Perfil</ThemedText>
 * </ScreenLayout>
 */
export function ScreenLayout({
  children,
  scrollable = true,
  padded = true,
  edges = DEFAULT_EDGES,
  style,
  contentContainerStyle,
}: ScreenLayoutProps) {
  const styles = useStyles(createStyles);

  const content = (
    <View style={[styles.inner, padded && styles.innerPadded, contentContainerStyle]}>
      {children}
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, style]} edges={edges}>
      {scrollable ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {content}
        </ScrollView>
      ) : (
        <View style={styles.scrollContent}>{content}</View>
      )}
    </SafeAreaView>
  );
}
