import { CloseCircleIcon } from '@solar-icons/react-native/bold/close-circle';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Button, Divider, ThemedText } from '@/shared/components';
import { useTheme } from '@/shared/hooks';
import { colorsByType, type PokemonTypeName } from '@/shared/types';

import { createStyles } from './styles.module';

export type PokemonSortOption = 'id-asc' | 'id-desc' | 'name-asc' | 'name-desc';

export type QuickFilterModalProps = {
  visible: boolean;
  selectedType: PokemonTypeName | null;
  sortBy: PokemonSortOption;
  resultCount: number;
  onSelectType: (type: PokemonTypeName | null) => void;
  onSelectSort: (sort: PokemonSortOption) => void;
  onReset: () => void;
  onClose: () => void;
};

const SORT_OPTIONS: { value: PokemonSortOption; label: string }[] = [
  { value: 'id-asc', label: '#001 → #050' },
  { value: 'id-desc', label: '#050 → #001' },
  { value: 'name-asc', label: 'A → Z' },
  { value: 'name-desc', label: 'Z → A' },
];

const POKEMON_TYPES = Object.keys(colorsByType) as PokemonTypeName[];

const EASE_SHEET = Easing.bezier(0.32, 0.72, 0, 1);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export function QuickFilterModal({
  visible,
  selectedType,
  sortBy,
  resultCount,
  onSelectType,
  onSelectSort,
  onReset,
  onClose,
}: QuickFilterModalProps) {
  const [mounted, setMounted] = useState(visible);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const sheetHeight = useSharedValue(480);
  const translateY = useSharedValue(480);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (reducedMotion) {
        translateY.set(0);
        backdropOpacity.set(withTiming(1, { duration: 180, easing: EASE_OUT }));
      } else {
        translateY.set(sheetHeight.get());
        backdropOpacity.set(withTiming(1, { duration: 220, easing: EASE_OUT }));
        translateY.set(
          withTiming(0, {
            duration: 300,
            easing: EASE_SHEET,
            reduceMotion: ReduceMotion.System,
          })
        );
      }
    } else if (mounted) {
      backdropOpacity.set(withTiming(0, { duration: 200, easing: EASE_OUT }));
      if (reducedMotion) {
        translateY.set(
          withTiming(0, { duration: 150 }, (finished) => {
            'worklet';
            if (finished) {
              scheduleOnRN(setMounted, false);
            }
          })
        );
      } else {
        translateY.set(
          withTiming(
            sheetHeight.get(),
            {
              duration: 240,
              easing: EASE_SHEET,
              reduceMotion: ReduceMotion.System,
            },
            (finished) => {
              'worklet';
              if (finished) {
                scheduleOnRN(setMounted, false);
              }
            }
          )
        );
      }
    }
  }, [visible, mounted, reducedMotion, sheetHeight, translateY, backdropOpacity]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((event) => {
          'worklet';
          if (event.translationY > 0) {
            translateY.set(event.translationY);
            backdropOpacity.set(
              interpolate(event.translationY, [0, sheetHeight.get()], [1, 0])
            );
          } else {
            translateY.set(event.translationY * 0.15);
          }
        })
        .onEnd((event) => {
          'worklet';
          if (event.translationY > 70 || event.velocityY > 500) {
            backdropOpacity.set(withTiming(0, { duration: 180, easing: EASE_OUT }));
            translateY.set(
              withSpring(
                sheetHeight.get(),
                {
                  duration: 260,
                  dampingRatio: 0.9,
                  overshootClamping: true,
                  velocity: event.velocityY,
                  reduceMotion: ReduceMotion.System,
                },
                (finished) => {
                  'worklet';
                  if (finished) {
                    scheduleOnRN(onClose);
                  }
                }
              )
            );
          } else {
            backdropOpacity.set(withTiming(1, { duration: 180, easing: EASE_OUT }));
            translateY.set(
              withSpring(0, {
                duration: 300,
                dampingRatio: 0.85,
                overshootClamping: true,
                velocity: event.velocityY,
                reduceMotion: ReduceMotion.System,
              })
            );
          }
        }),
    [onClose, sheetHeight, translateY, backdropOpacity]
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
    opacity: reducedMotion ? backdropOpacity.get() : 1,
  }));

  if (!mounted) {
    return null;
  }

  const hasActiveFilters = selectedType !== null || sortBy !== 'id-asc';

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
            accessibilityLabel="Fechar filtros"
            style={styles.modalRoot}
            onPress={onClose}
          />
        </Animated.View>

        <View pointerEvents="box-none" style={styles.sheetPositioner}>
          <GestureDetector gesture={panGesture}>
            <Animated.View
              onLayout={(event) => {
                const measured = event.nativeEvent.layout.height;
                if (measured > 0) {
                  sheetHeight.set(measured);
                }
              }}
              style={[
                styles.sheet,
                { paddingBottom: Math.max(insets.bottom, theme.spacing.lg) },
                sheetAnimatedStyle,
              ]}>
              <View style={styles.grabberWrapper}>
                <View style={styles.grabber} />
              </View>

              {/* <View style={styles.headerRow}>
                <View style={styles.headerText}>
                  <ThemedText type="heading">Filtros rápidos</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    Ordene ou filtre a Pokédex por tipo
                  </ThemedText>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Fechar"
                  hitSlop={8}
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeButton,
                    pressed && styles.closeButtonPressed,
                  ]}>
                  <CloseCircleIcon size={26} color={theme.colors.textMuted} />
                </Pressable>
              </View> */}

              <Divider spacing="none" />

              <ScrollView style={styles.section}>
                <ThemedText
                  type="caption"
                  themeColor="textMuted"
                  style={styles.sectionLabel}>
                  Ordenação
                </ThemedText>
                <View style={styles.optionsWrap}>
                  {SORT_OPTIONS.map((option) => {
                    const isActive = sortBy === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => onSelectSort(option.value)}
                        style={({ pressed }) => [
                          styles.chip,
                          isActive && styles.chipActive,
                          pressed && styles.chipPressed,
                        ]}>
                        <ThemedText
                          type={isActive ? 'smallBold' : 'small'}
                          themeColor={isActive ? 'accent' : 'text'}>
                          {option.label}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              <View style={styles.section}>
                <ThemedText
                  type="caption"
                  themeColor="textMuted"
                  style={styles.sectionLabel}>
                  Tipo
                </ThemedText>
                <ScrollView
                  style={styles.typesMaxHeight}
                  contentContainerStyle={styles.typesScrollContent}
                  showsVerticalScrollIndicator={false}>
                  <Pressable
                    onPress={() => onSelectType(null)}
                    style={({ pressed }) => [
                      styles.chip,
                      selectedType === null && styles.chipActive,
                      pressed && styles.chipPressed,
                    ]}>
                    <ThemedText
                      type={selectedType === null ? 'smallBold' : 'small'}
                      themeColor={selectedType === null ? 'accent' : 'text'}>
                      Todos
                    </ThemedText>
                  </Pressable>

                  {POKEMON_TYPES.map((typeName) => {
                    const isActive = selectedType === typeName;
                    return (
                      <Pressable
                        key={typeName}
                        onPress={() =>
                          onSelectType(isActive ? null : typeName)
                        }
                        style={({ pressed }) => [
                          styles.chip,
                          isActive && styles.chipActive,
                          pressed && styles.chipPressed,
                        ]}>
                        <View
                          style={[
                            styles.typeDot,
                            { backgroundColor: colorsByType[typeName] },
                          ]}
                        />
                        <ThemedText
                          type={isActive ? 'smallBold' : 'small'}
                          themeColor={isActive ? 'accent' : 'text'}>
                          {typeName.charAt(0).toUpperCase() + typeName.slice(1)}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.footerRow}>
                <Button
                  label="Limpar"
                  variant="secondary"
                  size="md"
                  disabled={!hasActiveFilters}
                  onPress={onReset}
                  style={styles.footerAction}
                />
                <Button
                  label={`Ver ${resultCount} Pokémon`}
                  variant="primary"
                  size="md"
                  onPress={onClose}
                  style={styles.footerAction}
                />
              </View>
            </Animated.View>
          </GestureDetector>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
