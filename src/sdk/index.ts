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
  Alert,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Collapsible,
  Divider,
  EmptyState,
  ErrorState,
  ExternalLink,
  Input,
  Label,
  ListRow,
  ListSection,
  Progress,
  SegmentedControl,
  Skeleton,
  Spinner,
  ThemedText,
  ThemedView,
  type AlertAppearance,
  type AlertProps,
  type AlertVariant,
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
  type CollapsibleProps,
  type DividerProps,
  type DividerSpacing,
  type EmptyStateProps,
  type ErrorStateProps,
  type ExternalLinkProps,
  type InputProps,
  type LabelProps,
  type LabelTone,
  type ListRowProps,
  type ListSectionProps,
  type ProgressProps,
  type ProgressVariant,
  type SegmentedControlOption,
  type SegmentedControlProps,
  type SkeletonProps,
  type SkeletonVariant,
  type SpinnerProps,
  type SpinnerSize,
  type ThemedTextProps,
  type ThemedTextType,
  type ThemedViewProps,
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
