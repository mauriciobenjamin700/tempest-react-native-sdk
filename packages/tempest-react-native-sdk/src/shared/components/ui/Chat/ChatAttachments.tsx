import { Linking, Pressable, Text, View } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';

import { Image } from '../Image';
import type { ChatAttachment, ChatStrings } from './chatGroups';
import { createStyles } from './styles.module';

const SAFE_URL = /^(https?:|file:|content:|blob:|\/)/i;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function durationLabel(durationMs: number): string {
  const total = Math.round(durationMs / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * The media half of a bubble. Images render inline with `Image` (expo-image).
 * Audio, voice, video and files render as a row that opens the URL with
 * `Linking`, unlike the web SDK, which plays them inline with its
 * `AudioPlayer`, `VideoPlayer` and `Lightbox` (the native ports of those exist
 * in `/ui` but the chat does not use them). Only `http(s)`, `file`, `content`, `blob` and relative URLs are
 * opened; anything else renders the row without an action.
 */
export function ChatAttachments({
  attachments,
  strings,
}: {
  attachments: readonly ChatAttachment[];
  strings: ChatStrings;
}) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.attachments}>
      {attachments.map((attachment, index) => {
        if (attachment.kind === 'image') {
          return (
            <Image
              key={`${attachment.url}-${index}`}
              src={attachment.thumbnailUrl ?? attachment.url}
              alt={attachment.alt ?? attachment.name ?? strings.quoteKind.image}
              style={styles.image}
            />
          );
        }
        const name =
          attachment.name ?? (attachment.kind === 'voice' ? strings.voiceNote : strings.quoteKind[attachment.kind]);
        const meta = [
          attachment.durationMs !== undefined ? durationLabel(attachment.durationMs) : null,
          attachment.sizeBytes !== undefined ? formatSize(attachment.sizeBytes) : null,
        ]
          .filter(Boolean)
          .join(' · ');
        const safe = SAFE_URL.test(attachment.url);
        return (
          <Pressable
            key={`${attachment.url}-${index}`}
            accessibilityRole={safe ? 'link' : undefined}
            accessibilityLabel={`${strings.download}: ${name}`}
            disabled={!safe}
            onPress={() => void Linking.openURL(attachment.url)}
            style={styles.fileRow}>
            <Text style={styles.fileName} numberOfLines={1}>
              {name}
            </Text>
            {meta ? <Text style={styles.fileMeta}>{meta}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
