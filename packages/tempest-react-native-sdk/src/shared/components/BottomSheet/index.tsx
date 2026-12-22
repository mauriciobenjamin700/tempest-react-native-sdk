import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStyles } from '../../hooks/useStyles';
import { useTheme } from '../../hooks/useTheme';
import { BOTTOM_SHEET_MESSAGES } from '../../../services/i18n/messages/bottomSheet';
import { COMMON_MESSAGES } from '../../../services/i18n/messages/common';
import { type TempestLocale, useTempestText } from '../../../services/i18n/useTempestText';

import { Divider } from '../ui/Divider';
import { ThemedText } from '../ui/ThemedText';
import { createStyles } from './styles.module';
import { useBottomSheetAnimation } from './useBottomSheetAnimation';

export type BottomSheetProps = {
  visible: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  headerRight?: ReactNode;
  closeIcon?: ReactNode;
  scrollable?: boolean;
  maxHeight?: number | `${number}%`;
  /** Accessible name of the close button; wins over the catalog. Default: `tempest.common.close`. */
  closeLabel?: string;
  /** Accessible name of the dimmed backdrop that dismisses the sheet. Default: `tempest.bottomSheet.backdrop`. */
  backdropLabel?: string;
  /** Language of the built-in labels. Default: the `I18nProvider` locale, else `'pt-BR'`. */
  locale?: TempestLocale;
};

export function BottomSheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
  footer,
  headerRight,
  closeIcon,
  scrollable = false,
  maxHeight,
  closeLabel,
  backdropLabel,
  locale,
}: BottomSheetProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const common = useTempestText(COMMON_MESSAGES, locale);
  const text = useTempestText(BOTTOM_SHEET_MESSAGES, locale);
  const {
    mounted,
    panGesture,
    backdropStyle,
    sheetAnimatedStyle,
    onSheetLayout,
  } = useBottomSheetAnimation({ visible, onClose });

  if (!mounted) {
    return null;
  }

  const hasTitleBlock = Boolean(title || subtitle);

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.modalRoot}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backdropLabel ?? text.t('tempest.bottomSheet.backdrop')}
            style={styles.modalRoot}
            onPress={onClose}
          />
        </Animated.View>

        <View pointerEvents="box-none" style={styles.sheetPositioner}>
          <Animated.View
            onLayout={onSheetLayout}
            style={[
              styles.sheet,
              maxHeight !== undefined ? { maxHeight } : undefined,
              { paddingBottom: Math.max(insets.bottom, theme.spacing.lg) },
              sheetAnimatedStyle,
            ]}>
            <GestureDetector gesture={panGesture}>
              <View style={styles.dragArea}>
                <View style={styles.grabberWrapper}>
                  <View style={styles.grabber} />
                </View>

                <View style={styles.headerRow}>
                  <View style={styles.headerText}>
                    {title ? <ThemedText type="heading">{title}</ThemedText> : null}
                    {subtitle ? (
                      <ThemedText type="caption" themeColor="textSecondary">
                        {subtitle}
                      </ThemedText>
                    ) : null}
                  </View>

                  <View style={styles.headerActions}>
                    {headerRight}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={closeLabel ?? common.t('tempest.common.close')}
                      hitSlop={8}
                      onPress={onClose}
                      style={({ pressed }) => [
                        styles.closeButton,
                        pressed && styles.closeButtonPressed,
                      ]}>
                      {closeIcon ?? (
                        <ThemedText
                          type="heading"
                          themeColor="textMuted"
                          style={styles.closeGlyph}>
                          ×
                        </ThemedText>
                      )}
                    </Pressable>
                  </View>
                </View>
              </View>
            </GestureDetector>

            {hasTitleBlock ? <Divider spacing="none" /> : null}

            {scrollable ? (
              <ScrollView
                style={styles.bodyScroll}
                contentContainerStyle={styles.bodyContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled">
                {children}
              </ScrollView>
            ) : (
              <View style={styles.body}>{children}</View>
            )}

            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
