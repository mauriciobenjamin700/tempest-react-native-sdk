import { Platform, Pressable, ScrollView, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActivityModal } from '../ui/internal/ActivityModal';
import { useStyles } from '../../hooks/useStyles';
import { useTheme } from '../../hooks/useTheme';
import { BOTTOM_SHEET_MESSAGES } from '../../../services/i18n/messages/bottomSheet';
import { COMMON_MESSAGES } from '../../../services/i18n/messages/common';
import { useTempestText } from '../../../services/i18n/useTempestText';

import { Divider } from '../ui/Divider';
import { SheetHeader } from './SheetHeader';
import { createStyles } from './styles.module';
import type { BottomSheetProps } from './types';
import { useBottomSheetAnimation } from './useBottomSheetAnimation';

export type { BottomSheetProps } from './types';

/**
 * Sheet that slides up from the bottom over a dimmed backdrop, with a
 * grabber, title row, body and footer. Drag it down past the threshold (or
 * press the backdrop, the close button or the Android back button) to call
 * `onClose`. Part of the `/animated` subpath (Reanimated + Gesture Handler).
 *
 * Accessibility: on iOS and Android the sheet is a `role="dialog"` with
 * `aria-modal` (iOS `accessibilityViewIsModal`), named by `title` or
 * `aria-label`; on web react-native-web's `Modal` host owns the dialog role
 * and receives the name.
 *
 * @example
 * <BottomSheet open={open} title="Filtros" onClose={close} footer={<Button label="Aplicar" />}>
 *   {filters}
 * </BottomSheet>
 */
export function BottomSheet({
  open,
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
  'aria-label': ariaLabel,
  testID,
}: BottomSheetProps) {
  const theme = useTheme();
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const common = useTempestText(COMMON_MESSAGES, locale);
  const text = useTempestText(BOTTOM_SHEET_MESSAGES, locale);
  const { mounted, panGesture, backdropStyle, sheetAnimatedStyle, onSheetLayout } = useBottomSheetAnimation({
    visible: open ?? visible ?? false,
    onClose,
  });

  if (!mounted) {
    return null;
  }

  const hasTitleBlock = Boolean(title || subtitle);
  const label = title || ariaLabel;
  const isWeb = Platform.OS === 'web';

  return (
    <ActivityModal
      transparent
      visible={mounted}
      animationType="none"
      statusBarTranslucent
      aria-label={isWeb ? label : undefined}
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
            testID={testID}
            role={isWeb ? undefined : 'dialog'}
            aria-modal={isWeb ? undefined : true}
            aria-label={isWeb ? undefined : label}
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

                <SheetHeader
                  title={title}
                  subtitle={subtitle}
                  headerRight={headerRight}
                  closeIcon={closeIcon}
                  closeLabel={closeLabel ?? common.t('tempest.common.close')}
                  onClose={onClose}
                />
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
    </ActivityModal>
  );
}
