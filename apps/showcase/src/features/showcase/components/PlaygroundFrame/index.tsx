import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import { Badge, ThemedText } from 'tempest-react-native-sdk/ui';

import type { ShowcaseItem } from '../../types';
import { createStyles } from './styles.module';

export type PlaygroundFrameProps = {
  item: ShowcaseItem;
  controls?: ReactNode;
  children: ReactNode;
};

export function PlaygroundFrame({
  item,
  controls,
  children,
}: PlaygroundFrameProps) {
  const styles = useStyles(createStyles);

  return (
    <View style={styles.container} testID={`playground-${item.slug}`}>
      <View style={styles.header}>
        <View style={styles.metaRow}>
          <Badge label={item.category} variant="primary" />
          <View style={styles.importPill}>
            <ThemedText type="code" style={styles.importText}>
              {item.importPath}
            </ThemedText>
          </View>
        </View>

        <ThemedText type="subtitle">{item.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {item.description}
        </ThemedText>
      </View>

      <View style={styles.previewCard}>
        <View style={styles.sectionBar}>
          <ThemedText
            type="caption"
            themeColor="textMuted"
            style={styles.sectionLabel}>
            Preview
          </ThemedText>
          <ThemedText type="caption" themeColor="textMuted">
            Interativo
          </ThemedText>
        </View>
        <View style={styles.previewStage}>{children}</View>
      </View>

      {controls ? (
        <View style={styles.controlsCard}>
          <View style={styles.sectionBar}>
            <ThemedText
              type="caption"
              themeColor="textMuted"
              style={styles.sectionLabel}>
              Controles
            </ThemedText>
          </View>
          <View style={styles.controlsBody}>{controls}</View>
        </View>
      ) : null}

      <View style={styles.codeCard}>
        <View style={styles.sectionBar}>
          <ThemedText
            type="caption"
            themeColor="textMuted"
            style={styles.sectionLabel}>
            Uso
          </ThemedText>
          <ThemedText type="caption" themeColor="textMuted">
            TSX
          </ThemedText>
        </View>
        <View style={styles.codeBody}>
          <ThemedText type="code" selectable style={styles.codeText}>
            {item.snippet}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}
