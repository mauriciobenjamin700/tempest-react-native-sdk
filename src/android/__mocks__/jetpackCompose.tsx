import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef } from 'react';
import { Text as RNText, View } from 'react-native';

type AnyProps = Record<string, unknown> & { children?: ReactNode };

/**
 * Light stand-in for `@expo/ui/jetpack-compose` in jest, where the Compose
 * native views do not exist. Each view becomes a `View` carrying its props, so
 * tests can read them and fire the native callbacks (`onClick`,
 * `onDateSelected`). `DateTimePicker` reports its selection once on mount, as
 * the Kotlin `LaunchedEffect` does: the UTC day of `initialDate` in date mode,
 * the `initialDate` instant in time mode, and "now" when it is `null`.
 */
export const snackbarCalls: unknown[] = [];

export const palette = {
  primary: '#6750A4FF',
  onPrimary: '#FFFFFFFF',
  primaryContainer: '#EADDFFFF',
  onPrimaryContainer: '#21005DFF',
  background: '#FEF7FFFF',
  surfaceContainerLow: '#F7F2FAFF',
  surfaceContainerHigh: '#ECE6F0FF',
  surfaceContainerHighest: '#E6E0E9FF',
  outlineVariant: '#CAC4D0FF',
  onSurface: '#1D1B20FF',
  onSurfaceVariant: '#49454FFF',
  outline: '#79747EFF',
  error: '#B3261EFF',
  onError: '#FFFFFFFE',
  errorContainer: '#F9DEDCFF',
  onErrorContainer: '#410E0BFF',
};

export const isDynamicColorAvailable = true;

export const getMaterialColors = jest.fn((options: { scheme?: string }) => ({
  ...palette,
  background: options?.scheme === 'dark' ? '#141218FF' : palette.background,
}));

export function Host({ children, ...props }: AnyProps) {
  return (
    <View testID="compose-host" {...props}>
      {children}
    </View>
  );
}

export function FlowRow({ children }: AnyProps) {
  return <View>{children}</View>;
}

export function Text({ children }: AnyProps) {
  return <RNText>{children}</RNText>;
}

type PickerProps = AnyProps & {
  initialDate?: string | null;
  displayedComponents?: string;
  onDateSelected?: (date: Date | null) => void;
};

function mountSelection({ initialDate, displayedComponents }: PickerProps): Date {
  const instant = initialDate ? new Date(initialDate).getTime() : Date.now();
  if (displayedComponents === 'hourAndMinute') {
    return new Date(Math.floor(instant / 60000) * 60000);
  }
  return new Date(Math.floor(instant / 86400000) * 86400000);
}

export function DateTimePicker(props: PickerProps) {
  const mountProps = useRef(props);
  useEffect(() => {
    mountProps.current.onDateSelected?.(mountSelection(mountProps.current));
  }, []);
  return <View testID="compose-date-picker" {...props} />;
}

function FilterChipBase({ children, ...props }: AnyProps) {
  return (
    <View testID="compose-filter-chip" {...props}>
      {children}
    </View>
  );
}
function FilterChipLabel({ children }: AnyProps) {
  return <>{children}</>;
}
FilterChipBase.Label = FilterChipLabel;
export const FilterChip = FilterChipBase;

export function Snackbar(props: AnyProps) {
  return <View testID="compose-snackbar" {...props} />;
}

export function SnackbarHost({ ref, children }: AnyProps & { ref?: Ref<unknown> }) {
  useImperativeHandle(ref, () => ({
    showSnackbar: (options: unknown) => {
      snackbarCalls.push(options);
      return Promise.resolve('actionPerformed');
    },
  }));
  return <View testID="compose-snackbar-host">{children}</View>;
}
