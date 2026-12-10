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

import {
  createExpoStorage,
  createStorageKey,
  STORAGE_KEYS,
  type StorageAdapter,
} from '@/storage';
import type { ThemePreference } from '@/styles';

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

function normalizeUserProfile(
  value: unknown,
  fallback: UserProfile
): UserProfile {
  if (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Partial<UserProfile>).displayName === 'string'
  ) {
    const candidate = value as Partial<UserProfile>;
    return {
      ...fallback,
      displayName: candidate.displayName as string,
      ...(typeof candidate.email === 'string' ? { email: candidate.email } : {}),
      ...(typeof candidate.avatarUri === 'string'
        ? { avatarUri: candidate.avatarUri }
        : {}),
    };
  }
  return fallback;
}

export const UserPreferencesContext =
  createContext<UserPreferencesContextValue | null>(null);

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

  const resolvedStorage = useMemo(
    () => storage ?? createExpoStorage(),
    [storage]
  );

  const keys = useMemo(
    () => ({
      themePreference: createStorageKey<ThemePreference>(
        STORAGE_KEYS.themePreference,
        initialThemePreference,
        resolvedStorage
      ),
      hasCompletedOnboarding: createStorageKey<boolean>(
        STORAGE_KEYS.hasCompletedOnboarding,
        false,
        resolvedStorage
      ),
      userProfile: createStorageKey<UserProfile>(
        STORAGE_KEYS.userProfile,
        resolvedDefaultProfile,
        resolvedStorage
      ),
    }),
    [initialThemePreference, resolvedDefaultProfile, resolvedStorage]
  );

  const [isHydrated, setIsHydrated] = useState(false);
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(
    initialThemePreference
  );
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [userProfile, setUserProfileState] = useState<UserProfile>(
    resolvedDefaultProfile
  );

  const userProfileRef = useRef<UserProfile>(resolvedDefaultProfile);

  useEffect(() => {
    let cancelled = false;
    setIsHydrated(false);

    async function hydrate() {
      const [storedTheme, storedOnboarding, storedProfile] = await Promise.all([
        keys.themePreference.get(),
        keys.hasCompletedOnboarding.get(),
        keys.userProfile.get(),
      ]);

      if (cancelled) {
        return;
      }

      const nextTheme = isThemePreference(storedTheme)
        ? storedTheme
        : initialThemePreference;
      const nextOnboarding =
        typeof storedOnboarding === 'boolean' ? storedOnboarding : false;
      const nextProfile = normalizeUserProfile(
        storedProfile,
        resolvedDefaultProfile
      );

      setThemePreferenceState(nextTheme);
      setHasCompletedOnboarding(nextOnboarding);
      userProfileRef.current = nextProfile;
      setUserProfileState(nextProfile);
      setIsHydrated(true);
    }

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, [initialThemePreference, keys, resolvedDefaultProfile]);

  const setThemePreference = useCallback(
    async (pref: ThemePreference) => {
      setThemePreferenceState(pref);
      await keys.themePreference.set(pref);
    },
    [keys]
  );

  const completeOnboarding = useCallback(async () => {
    setHasCompletedOnboarding(true);
    await keys.hasCompletedOnboarding.set(true);
  }, [keys]);

  const resetOnboarding = useCallback(async () => {
    setHasCompletedOnboarding(false);
    await keys.hasCompletedOnboarding.set(false);
  }, [keys]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const nextProfile: UserProfile = {
        ...userProfileRef.current,
        ...patch,
      };
      userProfileRef.current = nextProfile;
      setUserProfileState(nextProfile);
      await keys.userProfile.set(nextProfile);
    },
    [keys]
  );

  const resetAll = useCallback(async () => {
    setThemePreferenceState(initialThemePreference);
    setHasCompletedOnboarding(false);
    userProfileRef.current = resolvedDefaultProfile;
    setUserProfileState(resolvedDefaultProfile);
    await Promise.all([
      keys.themePreference.remove(),
      keys.hasCompletedOnboarding.remove(),
      keys.userProfile.remove(),
    ]);
  }, [initialThemePreference, keys, resolvedDefaultProfile]);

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
    throw new Error(
      'useUserPreferences must be used within a UserPreferencesProvider'
    );
  }
  return context;
}
