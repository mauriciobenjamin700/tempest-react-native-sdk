/**
 * `tempest-react-native-sdk/share` entry.
 */
export {
  isShareSupported,
  share,
  shareText,
  writeToClipboard,
  type ShareFile,
  type SharePayload,
  type ShareResult,
} from '../services/share/share';

export {
  useShare,
  type ShareContent,
  type ShareOutcome,
  type UseShareOptions,
  type UseShareResult,
} from '../shared/hooks/useShare';

export {
  useClipboard,
  type UseClipboardOptions,
  type UseClipboardResult,
} from '../shared/hooks/useClipboard';
