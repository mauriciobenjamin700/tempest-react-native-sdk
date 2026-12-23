import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { MissingProviderError } from '../shared/utils/missingProviderError';
import { createExpoStorage } from '../storage/expoStorage';
import { createStorageKey, STORAGE_KEYS } from '../storage/keys';
import { type StorageAdapter } from '../storage/types';
import type { ThemePreference } from '../styles/theme';

export type UserProfile = {
  displayName: string;
  email?: string;
  avatarUri?: string;
};

export type UserPreferencesContextValue = {
  isHydrated: boolean;
  themePreference: ThemePreference;
  hasCompletedOnboarding: boolean;
  userProfile: UserProfile;
  setThemePreference: (pref: ThemePreference) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  resetAll: () => Promise<void>;
};

export type UserPreferencesProviderProps = PropsWithChildren<{
  storage?: StorageAdapter;
  initialThemePreference?: ThemePreference;
  defaultProfile?: UserProfile;
}>;

export const DEFAULT_USER_PROFILE: UserProfile = {
  displayName: 'Tempest User',
};

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function parseStoredProfile(value: unknown): Partial<UserProfile> | null {
  if (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Partial<UserProfile>).displayName === 'string'
  ) {
    const candidate = value as Partial<UserProfile>;
    return {
      displayName: candidate.displayName as string,
      ...(typeof candidate.email === 'string' ? { email: candidate.email } : {}),
      ...(typeof candidate.avatarUri === 'string'
        ? { avatarUri: candidate.avatarUri }
        : {}),
    };
  }
  return null;
}

type StoredPreferences = {
  themePreference: ThemePreference | null;
  hasCompletedOnboarding: boolean | null;
  userProfile: Partial<UserProfile> | null;
};

type PreferenceField = keyof StoredPreferences;

const EMPTY_STORED_PREFERENCES: StoredPreferences = {
  themePreference: null,
  hasCompletedOnboarding: null,
  userProfile: null,
};

export const UserPreferencesContext =
  createContext<UserPreferencesContextValue | null>(null);

/**
 * Hydrates and persists user preferences through a `StorageAdapter`.
 *
 * The `storage` prop is captured once, on mount: passing a new adapter on a
 * later render (for example an inline `createMemoryStorage()`) is ignored, so
 * hydration never re-runs and `isHydrated` never flips back to `false`, which
 * would unmount route trees gated on it. Remount the provider (e.g. with a
 * `key`) to switch storage.
 *
 * Only values read from storage or written by the setters are kept in state;
 * `initialThemePreference` and `defaultProfile` are applied at render time, so
 * changing them never requires re-hydrating.
 *
 * Every write bumps a per-field version. A hydration that resolves after a
 * write skips the fields written meanwhile, so a slow initial read cannot
 * overwrite a newer value. Setters update state optimistically; when the
 * storage write fails, the field is rolled back to its previous value (unless
 * a newer write superseded it) and the returned promise rejects with the
 * storage error, so callers must handle it. `completeOnboarding` is the one
 * exception to the rollback: the flag stays `true` for the session, because
 * rolling it back would trap the user on the onboarding route behind the
 * `Stack.Protected` guard; only the persistence across restarts is lost.
 */
export function UserPreferencesProvider({
  children,
  storage,
  initialThemePreference = 'system',
  defaultProfile,
}: UserPreferencesProviderProps) {
  const defaultDisplayName =
    defaultProfile?.displayName ?? DEFAULT_USER_PROFILE.displayName;
  const defaultEmail = defaultProfile?.email;
  const defaultAvatarUri = defaultProfile?.avatarUri;

  const resolvedDefaultProfile = useMemo<UserProfile>(
    () => ({
      displayName: defaultDisplayName,
      ...(defaultEmail !== undefined ? { email: defaultEmail } : {}),
      ...(defaultAvatarUri !== undefined ? { avatarUri: defaultAvatarUri } : {}),
    }),
    [defaultDisplayName, defaultEmail, defaultAvatarUri]
  );

  const [resolvedStorage] = useState<StorageAdapter>(
    () => storage ?? createExpoStorage()
  );

  const keys = useMemo(
    () => ({
      themePreference: createStorageKey<unknown>(
        STORAGE_KEYS.themePreference,
        null,
        resolvedStorage
      ),
      hasCompletedOnboarding: createStorageKey<unknown>(
        STORAGE_KEYS.hasCompletedOnboarding,
        null,
        resolvedStorage
      ),
      userProfile: createStorageKey<unknown>(
        STORAGE_KEYS.userProfile,
        null,
        resolvedStorage
      ),
    }),
    [resolvedStorage]
  );

  const [isHydrated, setIsHydrated] = useState(false);
  const [stored, setStored] = useState<StoredPreferences>(
    EMPTY_STORED_PREFERENCES
  );

  const storedRef = useRef<StoredPreferences>(EMPTY_STORED_PREFERENCES);
  const versionsRef = useRef<Record<PreferenceField, number>>({
    themePreference: 0,
    hasCompletedOnboarding: 0,
    userProfile: 0,
  });

  const themePreference = stored.themePreference ?? initialThemePreference;
  const hasCompletedOnboarding = stored.hasCompletedOnboarding ?? false;
  const userProfile = useMemo<UserProfile>(
    () =>
      stored.userProfile
        ? { ...resolvedDefaultProfile, ...stored.userProfile }
        : resolvedDefaultProfile,
    [resolvedDefaultProfile, stored.userProfile]
  );

  const applyFields = useCallback((patch: Partial<StoredPreferences>) => {
    storedRef.current = { ...storedRef.current, ...patch };
    setStored(storedRef.current);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const startVersions = { ...versionsRef.current };

    async function hydrate() {
      const [storedTheme, storedOnboarding, storedProfile] = await Promise.all([
        keys.themePreference.get(),
        keys.hasCompletedOnboarding.get(),
        keys.userProfile.get(),
      ]);

      if (cancelled) {
        return;
      }

      const hydrated: StoredPreferences = {
        themePreference: isThemePreference(storedTheme) ? storedTheme : null,
        hasCompletedOnboarding:
          typeof storedOnboarding === 'boolean' ? storedOnboarding : null,
        userProfile: parseStoredProfile(storedProfile),
      };

      const patch: Partial<StoredPreferences> = {};
      for (const field of Object.keys(hydrated) as PreferenceField[]) {
        if (versionsRef.current[field] === startVersions[field]) {
          Object.assign(patch, { [field]: hydrated[field] });
        }
      }

      applyFields(patch);
      setIsHydrated(true);
    }

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, [applyFields, keys]);

  const writeField = useCallback(
    async <K extends PreferenceField>(
      field: K,
      value: StoredPreferences[K],
      persist: () => Promise<void>,
      rollbackOnFailure = true
    ): Promise<void> => {
      const previous = storedRef.current[field];
      const version = versionsRef.current[field] + 1;
      versionsRef.current[field] = version;
      applyFields({ [field]: value } as Partial<StoredPreferences>);

      try {
        await persist();
      } catch (error) {
        if (rollbackOnFailure && versionsRef.current[field] === version) {
          applyFields({ [field]: previous } as Partial<StoredPreferences>);
        }
        throw error;
      }
    },
    [applyFields]
  );

  const setThemePreference = useCallback(
    (pref: ThemePreference) =>
      writeField('themePreference', pref, () =>
        keys.themePreference.set(pref)
      ),
    [keys, writeField]
  );

  const completeOnboarding = useCallback(
    () =>
      writeField(
        'hasCompletedOnboarding',
        true,
        () => keys.hasCompletedOnboarding.set(true),
        false
      ),
    [keys, writeField]
  );

  const resetOnboarding = useCallback(
    () =>
      writeField('hasCompletedOnboarding', false, () =>
        keys.hasCompletedOnboarding.set(false)
      ),
    [keys, writeField]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const current = storedRef.current.userProfile;
      const nextProfile: UserProfile = {
        ...resolvedDefaultProfile,
        ...current,
        ...patch,
      } as UserProfile;
      return writeField('userProfile', nextProfile, () =>
        keys.userProfile.set(nextProfile)
      );
    },
    [keys, resolvedDefaultProfile, writeField]
  );

  const resetAll = useCallback(async () => {
    await Promise.all([
      writeField('themePreference', null, () => keys.themePreference.remove()),
      writeField('hasCompletedOnboarding', null, () =>
        keys.hasCompletedOnboarding.remove()
      ),
      writeField('userProfile', null, () => keys.userProfile.remove()),
    ]);
  }, [keys, writeField]);

  const value = useMemo<UserPreferencesContextValue>(
    () => ({
      isHydrated,
      themePreference,
      hasCompletedOnboarding,
      userProfile,
      setThemePreference,
      completeOnboarding,
      resetOnboarding,
      updateProfile,
      resetAll,
    }),
    [
      isHydrated,
      themePreference,
      hasCompletedOnboarding,
      userProfile,
      setThemePreference,
      completeOnboarding,
      resetOnboarding,
      updateProfile,
      resetAll,
    ]
  );

  return (
    <UserPreferencesContext.Provider value={value}>
      {children}
    </UserPreferencesContext.Provider>
  );
}

export function useUserPreferences(): UserPreferencesContextValue {
  const context = useContext(UserPreferencesContext);
  if (!context) {
    throw new MissingProviderError(
      'useUserPreferences',
      'UserPreferencesProvider',
      'useUserPreferences must be used within a UserPreferencesProvider'
    );
  }
  return context;
}
