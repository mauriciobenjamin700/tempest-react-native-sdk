/**
 * `tempest-react-native-sdk/feature-flags` entry.
 */
export {
  createGrowthBookFeatureFlagsAdapter,
  type CreateGrowthBookFeatureFlagsAdapterOptions,
  type GrowthBookLike,
} from '../services/feature-flags/growthbookAdapter';
export {
  createInMemoryFlags,
  type InMemoryFlagsOptions,
} from '../services/feature-flags/inMemoryAdapter';
export {
  createLaunchDarklyFeatureFlagsAdapter,
  type CreateLaunchDarklyFeatureFlagsAdapterOptions,
  type LDClientLike,
} from '../services/feature-flags/launchdarklyAdapter';
export {
  FeatureFlagsProvider,
  type FeatureFlagsProviderProps,
} from '../services/feature-flags/FeatureFlagsProvider';
export { type FeatureFlagsAdapter, type FlagValue } from '../services/feature-flags/types';
export { useFeatureFlag } from '../shared/hooks/useFeatureFlag';
export { useFlagValue } from '../shared/hooks/useFlagValue';
export { MissingProviderError } from '../shared/utils/missingProviderError';
