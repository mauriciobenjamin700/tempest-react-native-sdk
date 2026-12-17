/**
 * `tempest-react-native-sdk/hooks` entry.
 */
export { CameraContext, useCamera, type UseCameraResult } from '../shared/hooks/useCamera';

export {
  useWebSocket,
  type UseWebSocketOptions,
  type UseWebSocketResult,
} from '../shared/hooks/useWebSocket';
export {
  useEventStream,
  type UseEventStreamOptions,
  type UseEventStreamResult,
} from '../shared/hooks/useEventStream';
export {
  useTicketEventStream,
  type UseTicketEventStreamOptions,
} from '../shared/hooks/useTicketEventStream';
export { useFeatureFlag } from '../shared/hooks/useFeatureFlag';
export { useFlagValue } from '../shared/hooks/useFlagValue';
export {
  usePixCharge,
  type UsePixChargeOptions,
  type UsePixChargeResult,
} from '../shared/hooks/usePixCharge';
export { useLinkStats, type UseLinkStatsOptions } from '../shared/hooks/useLinkStats';
export {
  usePositionTracker,
  type UsePositionTrackerOptions,
  type UsePositionTrackerResult,
} from '../shared/hooks/usePositionTracker';
export {
  usePushNotificationListeners,
  usePushSubscription,
  type UsePushNotificationListenersOptions,
  type UsePushSubscriptionResult,
} from '../shared/hooks/usePushSubscription';
export {
  useShare,
  type ShareContent,
  type ShareOutcome,
  type UseShareOptions,
  type UseShareResult,
} from '../shared/hooks/useShare';
export {
  useOfflineSync,
  useSyncStatus,
  type SyncStatus,
  type SyncStatusSource,
  type SyncTone,
  type UseOfflineSyncOptions,
  type UseOfflineSyncResult,
} from '../shared/hooks/useOfflineSync';
export {
  useTextToSpeech,
  type TextToSpeechStatus,
  type UseTextToSpeechResult,
} from '../shared/hooks/useTextToSpeech';
export {
  useImagePreview,
  useImageProcessing,
  type ImageProcessingStatus,
  type UseImagePreviewResult,
  type UseImageProcessingResult,
} from '../shared/hooks/useImageProcessing';
export { useAudio, useMicrophone, type UseAudioResult } from '../shared/hooks/useAudio';
export { useAudioRecorder } from '../shared/hooks/useAudioRecorder';
export { useTorch, type UseTorchResult } from '../shared/hooks/useTorch';
export { useDescribeApiError } from '../shared/hooks/useDescribeApiError';
export { usePoll, type UsePollOptions, type UsePollResult } from '../shared/hooks/usePoll';
export { useAsync, type AsyncStatus, type UseAsyncResult } from '../shared/hooks/useAsync';
export {
  useCounter,
  type CounterHandlers,
  type UseCounterOptions,
} from '../shared/hooks/useCounter';
export { useDeepMemo } from '../shared/hooks/useDeepMemo';
export { useDisclosure, type DisclosureHandlers } from '../shared/hooks/useDisclosure';
export { useIsFirstRender } from '../shared/hooks/useIsFirstRender';
export { useLatestRef } from '../shared/hooks/useLatestRef';
export { usePrevious } from '../shared/hooks/usePrevious';
export { useStableCallback } from '../shared/hooks/useStableCallback';
export { useToggle, type ToggleHelpers } from '../shared/hooks/useToggle';
export { useCountdown, type UseCountdownOptions } from '../shared/hooks/useCountdown';
export { useDebounce } from '../shared/hooks/useDebounce';
export { useInterval } from '../shared/hooks/useInterval';
export { useThrottle } from '../shared/hooks/useThrottle';
export { useTimeout } from '../shared/hooks/useTimeout';
export { useTypewriter, type UseTypewriterResult } from '../shared/hooks/useTypewriter';
export {
  BREAKPOINTS,
  useBreakpoint,
  type Breakpoint,
  type BreakpointHelpers,
} from '../shared/hooks/useBreakpoint';
export { notifyUserActivity, useIdle } from '../shared/hooks/useIdle';
export {
  useClipboard,
  type UseClipboardOptions,
  type UseClipboardResult,
} from '../shared/hooks/useClipboard';
export {
  useDocumentVisibility,
  type DocumentVisibility,
} from '../shared/hooks/useDocumentVisibility';
export {
  useGeolocation,
  type GeolocationCoords,
  type GeolocationError,
  type GeolocationState,
  type UseGeolocationOptions,
} from '../shared/hooks/useGeolocation';
export {
  useLocalStorage,
  type LocalStorageOptions,
  type LocalStorageResult,
} from '../shared/hooks/useLocalStorage';
export { useMediaQuery } from '../shared/hooks/useMediaQuery';
export { useOnline, type UseOnlineOptions } from '../shared/hooks/useOnline';
export { useWindowSize, type WindowSize } from '../shared/hooks/useWindowSize';
export {
  DEFAULT_PUSH_TO_TALK_KEY,
  PUSH_TO_TALK_KEYS,
  pushToTalkKeyLabel,
  usePushToTalk,
  type PushToTalkKey,
  type PushToTalkPressHandlers,
  type UsePushToTalkOptions,
} from '../shared/hooks/usePushToTalk';
export {
  useLongPress,
  type LongPressTouchProps,
  type UseLongPressOptions,
} from '../shared/hooks/useLongPress';
export {
  useLongPressHandlers,
  type LongPressHandlers,
  type UseLongPressHandlersOptions,
  type UseLongPressHandlersResult,
} from '../shared/hooks/useLongPressHandlers';
export {
  useMediaDevices,
  type MediaDeviceKindName,
  type MediaDeviceOption,
  type UseMediaDevicesResult,
} from '../shared/hooks/useMediaDevices';
export {
  useMediaPermission,
  type MediaPermissionName,
  type MediaPermissionState,
  type UseMediaPermissionResult,
} from '../shared/hooks/useMediaPermission';
export {
  announce,
  clearAnnouncer,
  useAnnounce,
  type AnnouncePoliteness,
} from '../shared/hooks/useAnnounce';
export { moveItem } from '../shared/hooks/sortableGeometry';
export { useClientFilter, type FilterPredicate } from '../shared/hooks/useClientFilter';
export {
  useDraftFilters,
  type DraftFiltersPatch,
  type UseDraftFiltersOptions,
  type UseDraftFiltersResult,
} from '../shared/hooks/useDraftFilters';
export {
  useListState,
  type ListStateHandlers,
  type ReorderPayload,
} from '../shared/hooks/useListState';
export { useMap, type UseMapResult } from '../shared/hooks/useMap';
export { usePagination, type UsePaginationResult } from '../shared/hooks/usePagination';
export { useQueue, type UseQueueOptions, type UseQueueResult } from '../shared/hooks/useQueue';
export { useSet, type UseSetResult } from '../shared/hooks/useSet';
export {
  useSortable,
  type SortableDropTarget,
  type SortableItemProps,
  type UseSortableOptions,
  type UseSortableResult,
} from '../shared/hooks/useSortable';
export {
  useAIChatStream,
  type AIChatStreamChunk,
  type AIChatStreamRequest,
  type AIChatStreamSource,
  type UseAIChatStreamOptions,
  type UseAIChatStreamResult,
} from '../shared/hooks/useAIChatStream';
export {
  useNotificationInbox,
  type NotificationItem,
  type UseNotificationInboxOptions,
  type UseNotificationInboxResult,
} from '../shared/hooks/useNotificationInbox';

export { usePrefersReducedMotion } from '../shared/hooks/usePrefersReducedMotion';
