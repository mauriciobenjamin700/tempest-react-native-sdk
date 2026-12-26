import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  type TextStyle,
  TextInput,
  View,
} from 'react-native';

import { ActivityModal } from '../../shared/components/ui/internal/ActivityModal';
import { useTheme } from '../../shared/hooks/useTheme';
import { useOptionalI18n } from '../i18n/i18nContext';
import { LOG_VIEWER_MESSAGES } from '../i18n/messages/logViewer';
import { type TempestLocale, useTempestText } from '../i18n/useTempestText';
import type { LogLevel } from './logger';
import {
  formatLogEntry,
  formatLogTimestamp,
  serializeLogContext,
  type LogBuffer,
  type StoredLogEntry,
} from './logBuffer';
import { useLogEntries } from './useLogEntries';

/** Texts of {@link LogViewer}; each defaults to its `tempest.logViewer.*` key. */
export interface LogViewerLabels {
  /** Label of the copy button before a copy completes. */
  copy: string;
  /** Temporary confirmation label shown after a successful copy. */
  copied: string;
  /** Label of the button that clears the buffer. */
  clear: string;
  /** Label of the button that closes the modal. */
  close: string;
  /** Placeholder shown in the filter text input. */
  filterPlaceholder: string;
  /** Empty-state text when no entries match the active filter. */
  empty: string;
}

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
   *
   * Returning `false` (synchronously or via a resolved Promise), throwing, or
   * rejecting skips the copied confirmation feedback.
   */
  onCopy?: (text: string) => void;
  /**
   * Language of the built-in labels. Defaults to the active `I18nProvider`
   * locale when present, else `'en'` for compatibility with 0.4.0.
   */
  locale?: TempestLocale;
  /** Overrides for the built-in labels; they win over the catalog. */
  labels?: Partial<LogViewerLabels>;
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

const COPY_FEEDBACK_MS = 2000;

/**
 * Conservative character threshold for allowing a row without `context` to
 * expand. On a narrow 320 px screen a monospace log message fits roughly
 * 21 characters per line (about 63 across 3 lines, and fewer with word
 * wrapping or enlarged system fonts), so 40 ensures truncated lines remain
 * readable without being a dead non-interactive row.
 */
const LONG_MESSAGE_THRESHOLD = 40;

const MONO_FONT = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

const WEB_WRAP_STYLE = Platform.select<TextStyle>({
  web: { overflowWrap: 'anywhere', wordBreak: 'break-word' } as TextStyle,
  default: {},
});

function isExpandableEntry(entry: StoredLogEntry): boolean {
  if (entry.context !== undefined) return true;
  if (entry.message.length >= LONG_MESSAGE_THRESHOLD) return true;
  return entry.message.includes('\n');
}

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as PromiseLike<unknown>).then === 'function'
  );
}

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
  const canExpand = isExpandableEntry(entry);
  const contextText = useMemo(
    () => (expanded && hasContext ? serializeLogContext(entry.context) : ''),
    [entry.context, expanded, hasContext]
  );

  return (
    <Pressable
      onPress={() => canExpand && onToggle(entry.id)}
      disabled={!canExpand}
      accessibilityRole={canExpand ? 'button' : 'text'}
      accessibilityState={canExpand ? { expanded } : undefined}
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
        <Text
          style={[styles.message, WEB_WRAP_STYLE, { color: textColor }]}
          numberOfLines={expanded ? undefined : 3}
        >
          {entry.message}
        </Text>
      </View>
      {expanded && hasContext ? (
        <View style={[styles.contextBox, { backgroundColor: surfaceColor, borderColor }]}>
          <Text style={[styles.contextText, WEB_WRAP_STYLE, { color: mutedColor }]}>
            {contextText}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/**
 * In-app modal console that renders real-time entries from a {@link LogBuffer}
 * with level filtering, text search, clear, optional copy with transient
 * confirmation feedback, and expandable rows for long messages or JSON context.
 *
 * Uses only React Native core primitives and falls back to the light theme when
 * rendered outside a `TempestProvider`. Built-in labels read the
 * `tempest.logViewer.*` catalog keys; with no `locale` prop and no
 * `I18nProvider` they stay English for compatibility with 0.4.0.
 */
export function LogViewer({
  buffer,
  visible,
  onClose,
  title = 'Logs',
  initialLevel = 'debug',
  onCopy,
  locale,
  labels,
  testID = 'log-viewer',
}: LogViewerProps): React.ReactElement {
  const theme = useTheme();
  const hasProvider = useOptionalI18n() !== null;
  const text = useTempestText(LOG_VIEWER_MESSAGES, locale ?? (hasProvider ? undefined : 'en'));
  const resolvedLabels: LogViewerLabels = {
    copy: labels?.copy ?? text.t('tempest.logViewer.copy'),
    copied: labels?.copied ?? text.t('tempest.logViewer.copied'),
    clear: labels?.clear ?? text.t('tempest.logViewer.clear'),
    close: labels?.close ?? text.t('tempest.logViewer.close'),
    filterPlaceholder: labels?.filterPlaceholder ?? text.t('tempest.logViewer.filterPlaceholder'),
    empty: labels?.empty ?? text.t('tempest.logViewer.empty'),
  };
  const [level, setLevel] = useState<LogLevel>(initialLevel);
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [prevVisible, setPrevVisible] = useState(visible);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyActiveRef = useRef(visible);
  const copyAttemptRef = useRef(0);

  if (prevVisible !== visible) {
    setPrevVisible(visible);
    if (!visible && copied) {
      setCopied(false);
    }
  }

  const entries = useLogEntries(buffer, { level, query });

  const clearCopyTimer = useCallback((): void => {
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    copyActiveRef.current = visible;
    if (!visible) {
      copyAttemptRef.current += 1;
      clearCopyTimer();
    }
    return () => {
      copyActiveRef.current = false;
      copyAttemptRef.current += 1;
      clearCopyTimer();
    };
  }, [visible, clearCopyTimer]);

  const markCopied = (): void => {
    clearCopyTimer();
    setCopied(true);
    copyTimerRef.current = setTimeout(() => {
      copyTimerRef.current = null;
      if (copyActiveRef.current) {
        setCopied(false);
      }
    }, COPY_FEEDBACK_MS);
  };

  const resetCopied = (): void => {
    clearCopyTimer();
    setCopied(false);
  };

  const handleToggle = (id: number): void => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleCopy = (): void => {
    if (!onCopy) return;
    const attempt = (copyAttemptRef.current += 1);
    const payload = entries.map(formatLogEntry).join('\n');
    let result: unknown;
    try {
      result = onCopy(payload);
    } catch {
      resetCopied();
      return;
    }
    if (isPromiseLike(result)) {
      void Promise.resolve(result).then(
        (resolved) => {
          if (attempt !== copyAttemptRef.current || !copyActiveRef.current) return;
          if (resolved === false) {
            resetCopied();
            return;
          }
          markCopied();
        },
        () => {
          if (attempt !== copyAttemptRef.current || !copyActiveRef.current) return;
          resetCopied();
        }
      );
      return;
    }
    if (result === false) {
      resetCopied();
      return;
    }
    markCopied();
  };

  return (
    <ActivityModal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.colors.background }]} testID={testID}>
        <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {title} ({entries.length})
          </Text>
          <View style={styles.headerActions}>
            {onCopy ? (
              <Pressable
                onPress={handleCopy}
                style={styles.actionButton}
                accessibilityRole="button"
                accessibilityLiveRegion="polite"
                testID="log-viewer-copy"
              >
                <Text
                  style={[
                    styles.actionText,
                    { color: copied ? theme.colors.successFg : theme.colors.primary },
                  ]}
                >
                  {copied ? resolvedLabels.copied : resolvedLabels.copy}
                </Text>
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
              <Text style={[styles.actionText, { color: theme.colors.danger }]}>
                {resolvedLabels.clear}
              </Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.actionButton} accessibilityRole="button">
              <Text style={[styles.actionText, { color: theme.colors.text }]}>
                {resolvedLabels.close}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.controls, { borderBottomColor: theme.colors.border }]}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={resolvedLabels.filterPlaceholder}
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
              <Text style={[styles.emptyText, { color: theme.colors.textMuted }]}>
                {resolvedLabels.empty}
              </Text>
            </View>
          }
        />
      </View>
    </ActivityModal>
  );
}

/**
 * Floating trigger button that displays the live entry count (using the theme
 * danger solid/on-solid pair when any `error` is present and the neutral solid
 * pair with a contrasting border otherwise) and opens a {@link LogViewer} modal
 * on press.
 */
export function LogOverlay({
  buffer,
  enabled = true,
  buttonLabel = 'Open logs',
  ...viewerProps
}: LogOverlayProps): React.ReactElement | null {
  const theme = useTheme();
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
          hasErrors
            ? {
                backgroundColor: theme.colors.dangerSolid,
                borderColor: theme.colors.dangerSolid,
              }
            : {
                backgroundColor: theme.colors.neutralSolid,
                borderColor: theme.colors.textSecondary,
              },
        ]}
      >
        <Text
          style={[
            styles.fabText,
            {
              color: hasErrors
                ? theme.colors.dangerOnSolid
                : theme.colors.neutralOnSolid,
            },
          ]}
        >
          LOG {entries.length}
        </Text>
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
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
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
    flexShrink: 0,
    fontFamily: MONO_FONT,
    fontSize: 11,
    marginTop: 1,
  },
  badge: {
    flexShrink: 0,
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
    flexShrink: 1,
    minWidth: 0,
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
    flexShrink: 1,
    minWidth: 0,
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
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  fabText: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    fontWeight: '700',
  },
});
