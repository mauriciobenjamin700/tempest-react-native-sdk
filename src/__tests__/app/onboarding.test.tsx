import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import OnboardingRoute from '@/app/onboarding';

const mockReplace = jest.fn();
const mockCompleteOnboarding = jest.fn<Promise<void>, []>();

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock(
  '@solar-icons/react-native/bold/bolt-circle',
  () => ({ BoltCircleIcon: () => null }),
  { virtual: true }
);
jest.mock(
  '@solar-icons/react-native/bold/camera',
  () => ({ CameraIcon: () => null }),
  { virtual: true }
);
jest.mock(
  '@solar-icons/react-native/bold/palette-2',
  () => ({ Palette2Icon: () => null }),
  { virtual: true }
);

jest.mock('@/store', () => ({
  useUserPreferences: () => ({ completeOnboarding: mockCompleteOnboarding }),
}));

jest.mock('@/shared/hooks', () => ({
  useTheme: () => ({ colors: { accent: '#000' } }),
  useStyles: () => ({ illustrationBadge: {} }),
}));

jest.mock('@/features/onboarding', () => {
  const { Pressable: MockPressable, Text: MockText } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return {
    OnboardingScreen: ({
      onComplete,
      onSkip,
    }: {
      onComplete: () => void;
      onSkip: () => void;
    }) => (
      <>
        <MockPressable onPress={onComplete}>
          <MockText>finish</MockText>
        </MockPressable>
        <MockPressable onPress={onSkip}>
          <MockText>skip</MockText>
        </MockPressable>
      </>
    ),
  };
});

describe('OnboardingRoute', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockCompleteOnboarding.mockReset();
  });

  test('navigates to the tabs after completing onboarding', async () => {
    mockCompleteOnboarding.mockResolvedValue(undefined);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByText } = await render(<OnboardingRoute />);
    await act(async () => {
      await fireEvent.press(getByText('finish'));
    });

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
    });
    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  test('still navigates and surfaces the error when persisting fails', async () => {
    mockCompleteOnboarding.mockRejectedValue(new Error('disk full'));
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const { getByText } = await render(<OnboardingRoute />);
    await act(async () => {
      await fireEvent.press(getByText('skip'));
    });

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
    });
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('onboarding'),
      expect.any(Error)
    );
    alertSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
