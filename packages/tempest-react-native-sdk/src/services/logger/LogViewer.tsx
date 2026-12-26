import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useTheme } from '../../shared/hooks/useTheme';
import type { LogLevel } from './logger';
import {
  formatLogEntry,
  formatLogTimestamp,
  serializeLogContext,
  type LogBuffer,
  type StoredLogEntry,
} from './logBuffer';
import { useLogEntries } from './useLogEntries';

/** Props for {@link LogViewer}. */
export interface LogViewerProps {
  /** Ring buffer fed by {@link createBufferSink}. */
  buffer: LogBuffer;
  /** Whether the viewer modal is visible. */
  visible: boolean;
  /** Callback invoked when the user closes the modal. */
  onClose: () => void;
  /** Header title. Defaults to `'Logs'`. */
  title?: string;
  /** Initial minimum level selected. Defaults to `'debug'`. */
  initialLevel?: LogLevel;
  /**
   * Optional handler invoked with the formatted text of the currently visible
   * entries when the user taps Copy. Wire `expo-clipboard` here to avoid
   * pulling a native peer into `/logger`.
   */
  onCopy?: (text: string) => void;
  /** Test identifier for the modal root container. */
  testID?: string;
}

/** Props for {@link LogOverlay}. */
export interface LogOverlayProps extends Omit<LogViewerProps, 'visible' | 'onClose'> {
  /** When `false`, renders nothing. Pass `__DEV__` to hide in production. */
  enabled?: boolean;
  /** Accessible label for the floating trigger button. Defaults to `'Open logs'`. */
  buttonLabel?: string;
}

const LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error'];

const LEVEL_COLORS: Record<LogLevel, string> = {
  debug: '#64748B',
  info: '#2563EB',
  warn: '#D97706',
  error: '#DC2626',
};

const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

function LogRow({
  entry,
  expanded,
  onToggle,
  textColor,
  mutedColor,
  borderColor,
  surfaceColor,
}: {
  entry: StoredLogEntry;
  expanded: boolean;
  onToggle: (id: number) => void;
  textColor: string;
  mutedColor: string;
  borderColor: string;
  surfaceColor: string;
}): React.ReactElement {
  const hasContext = entry.context !== undefined;
  const contextText = useMemo(
    () => (expanded && hasContext ? serializeLogContext(entry.context) : ''),
    [entry.context, expanded, hasContext]
  );

  return (
    <Pressable
      onPress={() => hasContext && onToggle(entry.id)}
      disabled={!hasContext}
      accessibilityRole={hasContext ? 'button' : 'text'}
      testID={`log-row-${entry.id}`}
      style={[styles.row, { borderBottomColor: borderColor }]}
    >
      <View style={styles.rowHeader}>
        <Text style={[styles.timestamp, { color: mutedColor }]}>
          {formatLogTimestamp(entry.timestamp)}
        </Text>
        <View style={[styles.badge, { backgroundColor: LEVEL_COLORS[entry.level] }]}>
          <Text style={styles.badgeText}>{entry.level.toUpperCase()}</Text>
        </View>
        <Text style={[styles.message, { color: textColor }]} numberOfLines={expanded ? undefined : 3}>
          {entry.message}
        </Text>
      </View>
      {expanded && hasContext ? (
        <View style={[styles.contextBox, { backgroundColor: surfaceColor, borderColor }]}>
          <Text style={[styles.contextText, { color: mutedColor }]}>{contextText}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/**
 * In-app modal console that renders real-time entries from a {@link LogBuffer}
 * with level filtering, text search, clear, optional copy and expandable JSON
 * context rows.
 *
 * Uses only React Native core primitives and falls back to the light theme when
 * rendered outside a `TempestProvider`.
 */
export function LogViewer({
  buffer,
  visible,
  onClose,
  title = 'Logs',
  initialLevel = 'debug',
  onCopy,
  testID = 'log-viewer',
}: LogViewerProps): React.ReactElement {
  const theme = useTheme();
  const [level, setLevel] = useState<LogLevel>(initialLevel);
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const entries = useLogEntries(buffer, { level, query });

  const handleToggle = (id: number): void => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleCopy = (): void => {
    if (!onCopy) return;
    onCopy(entries.map(formatLogEntry).join('\n'));
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.colors.background }]} testID={testID}>
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {title} ({entries.length})
          </Text>
          <View style={styles.headerActions}>
            {onCopy ? (
              <Pressable onPress={handleCopy} style={styles.actionButton} accessibilityRole="button">
                <Text style={[styles.actionText, { color: theme.colors.primary }]}>Copy</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => {
                setExpandedId(null);
                buffer.clear();
              }}
              style={styles.actionButton}
              accessibilityRole="button"
            >
              <Text style={[styles.actionText, { color: theme.colors.danger }]}>Clear</Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.actionButton} accessibilityRole="button">
              <Text style={[styles.actionText, { color: theme.colors.text }]}>Close</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.controls, { borderBottomColor: theme.colors.border }]}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Filter logs..."
            placeholderTextColor={theme.colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            testID="log-viewer-search"
            style={[
              styles.searchInput,
              {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
              },
            ]}
          />
          <View style={styles.levelRow}>
            {LEVELS.map((item) => {
              const active = item === level;
              return (
                <Pressable
                  key={item}
                  onPress={() => setLevel(item)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  testID={`log-level-${item}`}
                  style={[
                    styles.levelPill,
                    {
                      borderColor: active ? LEVEL_COLORS[item] : theme.colors.border,
                      backgroundColor: active ? LEVEL_COLORS[item] : theme.colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.levelPillText,
                      { color: active ? '#FFFFFF' : theme.colors.textMuted },
                    ]}
                  >
                    {item.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <FlatList
          data={entries}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <LogRow
              entry={item}
              expanded={expandedId === item.id}
              onToggle={handleToggle}
              textColor={theme.colors.text}
              mutedColor={theme.colors.textMuted}
              borderColor={theme.colors.border}
              surfaceColor={theme.colors.surface}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={[styles.emptyText, { color: theme.colors.textMuted }]}>No logs match the current filter.</Text>
            </View>
          }
        />
      </View>
    </Modal>
  );
}

/**
 * Floating trigger button that displays the live entry count (turning red when
 * any `error` is present) and opens a {@link LogViewer} modal on press.
 */
export function LogOverlay({
  buffer,
  enabled = true,
  buttonLabel = 'Open logs',
  ...viewerProps
}: LogOverlayProps): React.ReactElement | null {
  const [open, setOpen] = useState(false);
  const entries = useLogEntries(buffer);

  if (!enabled) return null;

  const hasErrors = entries.some((entry) => entry.level === 'error');

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={buttonLabel}
        testID="log-overlay-button"
        style={[
          styles.fab,
          { backgroundColor: hasErrors ? LEVEL_COLORS.error : '#0F172A' },
        ]}
      >
        <Text style={styles.fabText}>LOG {entries.length}</Text>
      </Pressable>
      <LogViewer
        {...viewerProps}
        buffer={buffer}
        visible={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 48 : 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionButton: {
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  controls: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  levelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  levelPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  levelPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  row: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  timestamp: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  message: {
    flex: 1,
    fontFamily: MONO_FONT,
    fontSize: 12,
  },
  contextBox: {
    marginTop: 6,
    padding: 8,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  contextText: {
    fontFamily: MONO_FONT,
    fontSize: 11,
  },
  empty: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  fabText: {
    color: '#FFFFFF',
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
});
