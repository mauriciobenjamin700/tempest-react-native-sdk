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

export {
  AreaChart,
  BarChart,
  DEFAULT_CHART_COLORS,
  LineChart,
  PieChart,
  useChartChrome,
  useChartColors,
  type CartesianAxisChartProps,
  type CartesianChartProps,
  type ChartChrome,
  type ChartData,
  type PieChartProps,
  type ValueAxisProps,
} from '@/shared/components/charts';

export {
  BarList,
  buildBarListRows,
  Sparkline,
  type BarListItem,
  type BarListProps,
  type BarListRow,
  type BarListSort,
  type BuildBarListRowsOptions,
  type SparklineLocale,
  type SparklineProps,
  type SparklineVariant,
} from '@/shared/components/ui';

export {
  encodeQR,
  matrixToPath,
  QRCapacityError,
  QRCode,
  type QRCodeProps,
  type QREncodeOptions,
  type QRErrorCorrection,
  type QRMatrix,
  type QRMode,
} from '@/shared/components/ui';

export { CopyButton, type CopyButtonProps } from '@/shared/components/ui';

export {
  CodeBlock,
  type CodeBlockProps,
  type CodeLanguage,
  type Token,
  type TokenKind,
} from '@/shared/components/ui';

export {
  Markdown,
  type MarkdownAlign,
  type MarkdownBlock,
  type MarkdownInline,
  type MarkdownProps,
} from '@/shared/components/ui';

export {
  applyKanbanMove,
  Kanban,
  type KanbanCard,
  type KanbanColumn,
  type KanbanLocale,
  type KanbanMove,
  type KanbanProps,
} from '@/shared/components/ui';

export {
  Scheduler,
  type DayWindow,
  type PlacedEvent,
  type SchedulerEvent,
  type SchedulerProps,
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
