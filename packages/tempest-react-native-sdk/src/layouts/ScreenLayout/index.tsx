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
