import { View } from 'react-native';

import { DATE_PICKER_MESSAGES } from '../../../../services/i18n/messages/datePicker';
import { type TempestLocale, useTempestText } from '../../../../services/i18n/useTempestText';

import { Calendar } from '../Calendar';
import { clampDate } from '../internal/dates';
import { TimePicker } from '../TimePicker';
import { type DatePickerMode, parseIsoDate, timePart, toIsoDate } from './dateValue';
import { MonthPicker } from './MonthPicker';

/** Props of {@link DatePickerPanel}. */
export type DatePickerPanelProps = {
  value: string;
  mode: DatePickerMode;
  min?: string;
  max?: string;
  /** The `DatePicker`'s raw `locale` prop, handed to `Calendar` and `TimePicker` as is. */
  locale?: TempestLocale;
  onChange: (value: string) => void;
  onCommit: () => void;
};

/**
 * Body of the `DatePicker` dialog for each mode: `Calendar` for `date`, a
 * month grid for `month`, `TimePicker` for `time`, and both for
 * `datetime-local`, where changing one half keeps the other (time defaults to
 * `00:00`, date to today). `onCommit` closes the dialog after a single-tap
 * mode (`date`, `month`) picks its value.
 *
 * @returns The picker for the mode.
 */
export function DatePickerPanel({
  value,
  mode,
  min,
  max,
  locale,
  onChange,
  onCommit,
}: DatePickerPanelProps) {
  const text = useTempestText(DATE_PICKER_MESSAGES, locale);
  const selected = parseIsoDate(value);
  const bounds = {
    minDate: parseIsoDate(min) ?? undefined,
    maxDate: parseIsoDate(max) ?? undefined,
  };

  if (mode === 'month') {
    return (
      <MonthPicker
        value={value}
        min={min}
        max={max}
        locale={text.locale}
        previousYearLabel={text.t('tempest.datePicker.previousYear')}
        nextYearLabel={text.t('tempest.datePicker.nextYear')}
        onChange={(next) => {
          onChange(next);
          onCommit();
        }}
      />
    );
  }
  if (mode === 'time') {
    return (
      <TimePicker
        value={timePart(value)}
        onChange={onChange}
        minuteStep={1}
        locale={locale}
      />
    );
  }
  if (mode === 'date') {
    return (
      <Calendar
        value={selected}
        {...bounds}
        locale={locale}
        onChange={(date) => {
          onChange(toIsoDate(date));
          onCommit();
        }}
      />
    );
  }
  const time = timePart(value) || '00:00';
  return (
    <View>
      <Calendar
        value={selected}
        {...bounds}
        locale={locale}
        onChange={(date) => onChange(`${toIsoDate(date)}T${time}`)}
      />
      <TimePicker
        value={timePart(value)}
        minuteStep={1}
        locale={locale}
        onChange={(next) =>
          onChange(
            `${toIsoDate(selected ?? clampDate(new Date(), bounds.minDate, bounds.maxDate))}T${next}`
          )
        }
      />
    </View>
  );
}
