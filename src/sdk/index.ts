// Theme & Styles
export {
  createTheme,
  darkTheme,
  Fonts,
  lightTheme,
  Palette,
  Radius,
  Shadows,
  Spacing,
  themes,
  TypographyScale,
  type AppTheme,
  type ThemeColor,
  type ThemeColors,
  type ThemeMode,
  type ThemeOverrides,
  type ThemePreference,
  type ThemeRadius,
  type ThemeSpacing,
} from '@/styles';

export {
  ThemeModeContext,
  useColorScheme,
  useStyles,
  useTheme,
  useThemeMode,
  type ThemeContextValue,
} from '@/shared/hooks';

// Providers & State
export {
  createNavigationTheme,
  TempestProvider,
  type NavigationTheme,
  type TempestProviderProps,
} from '@/core/providers/TempestProvider';

export {
  DEFAULT_USER_PROFILE,
  UserPreferencesContext,
  UserPreferencesProvider,
  useUserPreferences,
  type UserPreferencesContextValue,
  type UserPreferencesProviderProps,
  type UserProfile,
} from '@/store';

// Storage
export {
  createExpoStorage,
  createMemoryStorage,
  createStorageKey,
  STORAGE_KEYS,
  type StorageAdapter,
  type StorageKey,
} from '@/storage';

// Camera Services & Hook
export {
  createExpoImagePickerAdapter,
  createMockCameraAdapter,
  mapExpoPermissionStatus,
  type CameraAdapter,
  type CameraCaptureOptions,
  type CameraPermissionStatus,
  type CapturedMedia,
  type MockCameraAdapterConfig,
} from '@/services/camera';

export { CameraContext, useCamera, type UseCameraResult } from '@/shared/hooks';

// Layouts
export {
  AppTabs,
  ScreenLayout,
  type AppTabItem,
  type AppTabsProps,
  type ScreenLayoutProps,
} from '@/layouts';

// UI Primitives
export {
  Accordion,
  Alert,
  AspectRatio,
  Avatar,
  AvatarGroup,
  Badge,
  Banner,
  Button,
  Card,
  Center,
  Checkbox,
  Collapsible,
  Divider,
  EmptyState,
  ErrorState,
  ErrorText,
  estimatePasswordStrength,
  ExternalLink,
  Image,
  Input,
  Label,
  ListRow,
  ListSection,
  type AccordionItem,
  type AccordionProps,
  type AlertAppearance,
  type AlertProps,
  type AlertVariant,
  type AspectRatioProps,
  type AvatarGroupItem,
  type AvatarGroupProps,
  Money,
  PasswordInput,
  PinInput,
  Progress,
  Radio,
  RadioGroup,
  RatingStars,
  RelativeTime,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  Spacer,
  Spinner,
  Stat,
  Switch,
  Tag,
  Textarea,
  ThemedText,
  ThemedView,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  TruncateText,
  type AvatarProps,
  type AvatarSize,
  type BadgeProps,
  type BadgeTone,
  type BannerProps,
  type BannerVariant,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
  type CardPadding,
  type CardProps,
  type CardVariant,
  type CenterAxis,
  type CenterProps,
  type CheckboxProps,
  type CollapsibleProps,
  type DividerProps,
  type DividerSpacing,
  type EmptyStateProps,
  type ErrorStateProps,
  type ErrorTextProps,
  type ExternalLinkProps,
  type ImageProps,
  type InputProps,
  type LabelProps,
  type LabelTone,
  type ListRowProps,
  type ListSectionProps,
  type MoneyProps,
  type PasswordInputProps,
  type PasswordStrength,
  type PinInputProps,
  type PinInputSize,
  type PinInputType,
  type ProgressProps,
  type ProgressVariant,
  type RadioGroupProps,
  type RadioProps,
  type RatingSize,
  type RatingStarsProps,
  type RelativeTimeLocale,
  type RelativeTimeProps,
  type SectionHeaderAlign,
  type SectionHeaderLevel,
  type SectionHeaderProps,
  type SegmentedControlOption,
  type SegmentedControlProps,
  type SkeletonProps,
  type SkeletonVariant,
  type SpacerAxis,
  type SpacerProps,
  type SpinnerProps,
  type SpinnerSize,
  type StatProps,
  type StatTone,
  type StatTrend,
  type SwitchProps,
  type TagProps,
  type TagSize,
  type TagVariant,
  type TextareaProps,
  type ThemedTextProps,
  type ThemedTextType,
  type ThemedViewProps,
  type ToggleGroupItemProps,
  type ToggleGroupProps,
  type ToggleGroupType,
  type ToggleProps,
  type ToggleSize,
  type ToggleVariant,
  type TruncateTextProps,
} from '@/shared/components/ui';

// Composite Overlays & Media
export {
  CameraPreview,
  type CameraBarcodeResult,
  type CameraPreviewProps,
} from '@/shared/components/CameraPreview';

export { ModalSheet, type ModalSheetProps } from '@/shared/components/ModalSheet';

// App Flows
export {
  OnboardingScreen,
  OnboardingSlide,
  StepIndicator,
  type OnboardingScreenProps,
  type OnboardingSlideProps,
  type OnboardingStep,
  type StepIndicatorProps,
} from '@/features/onboarding';

export {
  HomeShellScreen,
  QuickActionCard,
  type HomeQuickAction,
  type HomeShellScreenProps,
  type QuickActionCardProps,
} from '@/features/home';

export {
  EditProfileModal,
  SettingsShellScreen,
  UserProfileCard,
  type EditProfileModalProps,
  type SettingsShellScreenProps,
  type UserProfileCardProps,
} from '@/features/settings';

// Utils & HTTP
export { formatCpf, formatPhoneBR, onlyDigits } from '@/shared/utils';
export {
  createHttpClient,
  createInMemoryCsrfAdapter,
  HttpClient,
  type AuthAdapter,
  type CsrfAdapter,
  type HttpClientConfig,
  type HttpError,
  type HttpMethod,
  type RequestOptions,
  type ResponseType,
  type RetryOptions,
} from '@/shared/utils/request';

// Realtime
export {
  createWebSocket,
  HEARTBEAT_CLOSE_CODE,
  isRejectionCloseCode,
  type CreateWebSocketOptions,
  type WebSocketController,
  type WebSocketLostReason,
  type WebSocketMessage,
  type WebSocketPayload,
  type WebSocketStatus,
} from '@/services/ws';

export {
  useWebSocket,
  type UseWebSocketOptions,
  type UseWebSocketResult,
} from '@/shared/hooks';

export {
  createEventStream,
  createTicketEventStream,
  isRetriableTicketError,
  type CreateEventStreamOptions,
  type CreateTicketEventStreamOptions,
  type EventStreamController,
  type EventStreamError,
  type EventStreamMessage,
  type EventStreamRawEvent,
  type EventStreamStatus,
  type EventStreamUrl,
  type SessionKey,
  type SseTicketResponse,
  type TicketEventStreamClient,
  type TicketEventStreamSource,
} from '@/services/sse';

export {
  useEventStream,
  useTicketEventStream,
  type UseEventStreamOptions,
  type UseEventStreamResult,
  type UseTicketEventStreamOptions,
} from '@/shared/hooks';

// Feature Flags
export {
  createGrowthBookFeatureFlagsAdapter,
  createInMemoryFlags,
  createLaunchDarklyFeatureFlagsAdapter,
  FeatureFlagsProvider,
  type CreateGrowthBookFeatureFlagsAdapterOptions,
  type CreateLaunchDarklyFeatureFlagsAdapterOptions,
  type FeatureFlagsAdapter,
  type FeatureFlagsProviderProps,
  type FlagValue,
  type GrowthBookLike,
  type InMemoryFlagsOptions,
  type LDClientLike,
} from '@/services/feature-flags';

export { useFeatureFlag, useFlagValue } from '@/shared/hooks';

// Payments
export {
  CARD_STATUS_DETAIL_MESSAGES,
  describeCardCharge,
  formatPixRemaining,
  isFinalPaymentStatus,
  type CardCharge,
  type CardChargeRequest,
  type PaymentOutcome,
  type PaymentOutcomeTone,
  type PaymentPayer,
  type PaymentStatus,
  type PixCharge,
} from '@/services/payments';

export {
  PixCheckout,
  type PixCheckoutLabels,
  type PixCheckoutProps,
} from '@/shared/components/ui';

export { usePixCharge, type UsePixChargeOptions, type UsePixChargeResult } from '@/shared/hooks';

// WebRTC
export {
  createLinkStatsSampler,
  readAvailableOutgoingKbps,
  readQualityLimitation,
  readRelayed,
  readRoundTripMs,
  resolveDegradation,
  scaleForRoom,
  setSenderBitrate,
  setTunedLocalDescription,
  tuneOpus,
  type LinkStats,
  type LinkStatsKind,
  type LinkStatsSampler,
  type LinkStatsSamplerOptions,
  type MeshQuality,
  type OpusProfile,
  type OpusProfileMap,
  type TunedDescriptionResult,
  type WebRtcDescriptionTarget,
  type WebRtcSenderLike,
  type WebRtcStatsReportLike,
  type WebRtcStatsSource,
} from '@/services/webrtc';

export { useLinkStats, type UseLinkStatsOptions } from '@/shared/hooks';
