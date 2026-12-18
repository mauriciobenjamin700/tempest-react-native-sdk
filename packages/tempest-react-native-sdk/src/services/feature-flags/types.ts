/** A flag value: boolean, string, number or `null`. */
export type FlagValue = boolean | string | number | null;

/** Contract every feature flag backend implements. Same as the web SDK. */
export interface FeatureFlagsAdapter {
  /** Synchronous lookup of a boolean flag with a default. */
  isEnabled: (key: string, defaultValue?: boolean) => boolean;
  /** Read a string/number/boolean/null flag value. */
  get: <T extends FlagValue = FlagValue>(key: string, defaultValue?: T) => T;
  /** Subscribe to flag changes. Optional. Returns the unsubscribe function. */
  onChange?: (listener: () => void) => () => void;
}
