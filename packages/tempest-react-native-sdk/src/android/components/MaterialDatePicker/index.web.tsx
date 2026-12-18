import { androidOnly } from '../../platform';
import type { MaterialDatePickerProps } from './index';

export type { MaterialDatePickerMode, MaterialDatePickerProps } from './index';

/**
 * Web build of `MaterialDatePicker`. `@expo/ui/jetpack-compose` has no web
 * build (it requires the `ExpoUI` native module when loaded), so this variant
 * never imports it: it throws the Android-only error in development and
 * renders `null` in production. Use the root `DatePicker` on the web.
 */
export const MaterialDatePicker = androidOnly<MaterialDatePickerProps>('MaterialDatePicker', () => null);
