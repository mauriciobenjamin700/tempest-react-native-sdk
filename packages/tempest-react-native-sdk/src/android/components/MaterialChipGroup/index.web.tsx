import { androidOnly } from '../../platform';
import type { MaterialChipGroupProps } from './index';

export type { MaterialChipGroupProps, MaterialChipGroupType, MaterialChipOption } from './index';

/**
 * Web build of `MaterialChipGroup`. `@expo/ui/jetpack-compose` has no web
 * build (it requires the `ExpoUI` native module when loaded), so this variant
 * never imports it: it keeps the import of `tempest-react-native-sdk/android`
 * safe in shared code, throws the Android-only error in development and
 * renders `null` in production.
 */
export const MaterialChipGroup = androidOnly<MaterialChipGroupProps>('MaterialChipGroup', () => null);
