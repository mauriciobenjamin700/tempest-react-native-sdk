import { useRef } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { useTheme } from '../../../hooks/useTheme';
import { UPLOAD_MESSAGES } from '../../../../services/i18n/messages/upload';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { MediaIcon } from '../internal/MediaIcon';
import { type FileUploadFile, type FileUploadRejection, formatFileSize, partitionFiles } from './files';
import { pickDocuments } from './pickDocuments';
import { createStyles } from './styles.module';

export { createUploadFormData } from './files';
export type { FileUploadFile, FileUploadRejection };
export type { UploadFileInput } from '../../../../services/media/uploadPart';

/**
 * Props of {@link FileUpload}. Mirrors the web SDK `FileUploadProps`.
 *
 * Platform divergences: files are {@link FileUploadFile} (`uri` + metadata)
 * instead of DOM `File`s; there is no drag and drop, so the zone opens the
 * system document picker (`expo-document-picker`) on press. `capture` is
 * dropped — the document picker cannot open the camera; use `useCamera` for
 * that. Extension tokens in `accept` (`.pdf`) widen the picker to every type
 * and are enforced after picking. `className` becomes `style`.
 *
 * Native additions: `locale`; `onError` receives a picker that rejects (a second picker
 * already open on iOS, a denied permission). Presses are ignored while the
 * picker is open.
 */
export type FileUploadProps = {
  /** Files currently selected (controlled). */
  value: FileUploadFile[];
  /** Called with the new list when the user adds or removes a file. */
  onChange: (files: FileUploadFile[]) => void;
  label?: string;
  /** HTML-style accept list, e.g. `"image/*,application/pdf"`. */
  accept?: string;
  /** Allow multiple files. Default `false`. */
  multiple?: boolean;
  /** Max file size in bytes. Larger files are rejected via `onReject`. */
  maxSize?: number;
  /** Called with files refused by `accept` or `maxSize`. */
  onReject?: (rejected: FileUploadRejection[]) => void;
  /** Called when the system picker rejects. Not in the web SDK. */
  onError?: (error: unknown) => void;
  disabled?: boolean;
  /** Title of the empty zone. Default `tempest.upload.title` (`"Toque para selecionar arquivos"`). */
  title?: string;
  /** Helper line below the title. */
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
  /** Language of the title and the remove buttons (`tempest.upload.remove`). Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

/**
 * File picker zone plus the list of chosen files, each removable. Pair with
 * {@link createUploadFormData} and `HttpClient` to send them.
 *
 * @example
 * <FileUpload value={files} onChange={setFiles} accept="image/*,application/pdf" multiple />
 */
export function FileUpload({
  value,
  onChange,
  label,
  accept,
  multiple = false,
  maxSize,
  onReject,
  onError,
  disabled = false,
  title: titleProp,
  subtitle,
  style,
  locale,
}: FileUploadProps) {
  const styles = useStyles(createStyles);
  const theme = useTheme();
  const text = useTempestText(UPLOAD_MESSAGES, locale);
  const title = titleProp ?? text.t('tempest.upload.title');

  const picking = useRef(false);

  const pick = async (): Promise<void> => {
    if (picking.current) {
      return;
    }
    picking.current = true;
    let picked: FileUploadFile[] | null = null;
    try {
      picked = await pickDocuments(accept, multiple);
    } catch (error) {
      onError?.(error);
    } finally {
      picking.current = false;
    }
    if (!picked) {
      return;
    }
    const { accepted, rejected } = partitionFiles(picked, accept, maxSize);
    if (rejected.length > 0) {
      onReject?.(rejected);
    }
    if (accepted.length > 0) {
      onChange(multiple ? [...value, ...accepted] : accepted.slice(0, 1));
    }
  };

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => void pick()}
        style={({ pressed }) => [styles.dropzone, pressed && styles.pressed, disabled && styles.disabled]}>
        <MediaIcon name="upload" color={theme.colors.textSecondary} size={32} />
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </Pressable>
      {value.map((file, index) => (
        <View key={`${file.name}-${index}`} style={styles.file}>
          <View style={styles.fileInfo}>
            <Text style={styles.fileName} numberOfLines={1}>
              {file.name}
            </Text>
            {file.size !== undefined ? <Text style={styles.fileMeta}>{formatFileSize(file.size)}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={text.t('tempest.upload.remove', { name: file.name })}
            hitSlop={8}
            onPress={() => onChange(value.filter((_, position) => position !== index))}
            style={styles.remove}>
            <MediaIcon name="close" color={theme.colors.textSecondary} size={16} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}
