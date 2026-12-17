import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';
import {
  type KeyDownEvent,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  type StyleProp,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { useStyles } from '../../../hooks/useStyles';
import { renderTextChildren } from '../../../utils/renderTextChildren';

import { useRestoreFocus } from '../internal/useRestoreFocus';
import { createStyles } from './styles.module';
import { fillTourText, type TourStrings } from './tourStrings';

type Props = {
  title?: ReactNode;
  body: ReactNode;
  label: string;
  current: number;
  total: number;
  strings: TourStrings;
  top: number;
  left: number;
  style?: StyleProp<ViewStyle>;
  onLayout: (event: LayoutChangeEvent) => void;
  onClose: () => void;
  onBack: () => void;
  onNext: () => void;
  onKeyDown: (event: KeyDownEvent) => void;
};

/**
 * The explanation card of a {@link Tour}: progress, close, title, body and the
 * step buttons. On web it takes focus when it mounts and on every step change,
 * like the web SDK, so ArrowLeft/ArrowRight work without clicking it first.
 */
export function TourCard({
  title,
  body,
  label,
  current,
  total,
  strings,
  top,
  left,
  style,
  onLayout,
  onClose,
  onBack,
  onNext,
  onKeyDown,
}: Props) {
  useRestoreFocus();
  const styles = useStyles(createStyles);
  const last = current === total - 1;
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const web = Platform.OS === 'web';

  useEffect(() => {
    if (web) cardRef.current?.focus();
  }, [web, current]);

  return (
    <View
      ref={cardRef}
      role={web ? 'group' : 'dialog'}
      aria-modal={web ? undefined : true}
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onLayout={onLayout}
      style={[styles.card, { top, left }, style]}>
      <View style={styles.header}>
        <Text style={styles.progress}>
          {fillTourText(strings.progress, { current: current + 1, total })}
        </Text>
        <Pressable role="button" aria-label={strings.close} onPress={onClose} style={styles.close}>
          <Text style={styles.closeText}>×</Text>
        </Pressable>
      </View>
      <View aria-live="polite" style={styles.content}>
        {title
          ? renderTextChildren(title, (text) => (
              <Text role="heading" style={styles.title}>
                {text}
              </Text>
            ))
          : null}
        <View>{renderTextChildren(body, styles.body)}</View>
      </View>
      <View style={styles.footer}>
        {!last ? (
          <Pressable role="button" onPress={onClose} style={styles.button}>
            <Text style={styles.skipText}>{strings.skip}</Text>
          </Pressable>
        ) : (
          <View />
        )}
        <View style={styles.actions}>
          {current > 0 ? (
            <Pressable role="button" onPress={onBack} style={[styles.button, styles.secondary]}>
              <Text style={styles.secondaryText}>{strings.back}</Text>
            </Pressable>
          ) : null}
          <Pressable role="button" onPress={onNext} style={[styles.button, styles.primary]}>
            <Text style={styles.primaryText}>{last ? strings.finish : strings.next}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
