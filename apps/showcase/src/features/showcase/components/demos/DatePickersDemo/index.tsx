import { useState } from 'react';
import { View } from 'react-native';

import { useStyles } from 'tempest-react-native-sdk';
import {
  Button,
  Calendar,
  DatePicker,
  type DateRange,
  type DateRangeChangeDetail,
  DateRangePicker,
  Divider,
  RELATIVE_RANGE_PRESETS,
  ThemedText,
  TimePicker,
} from 'tempest-react-native-sdk/ui';

import { findShowcaseItem } from '../../../data/registry';
import { PlaygroundFrame } from '../../PlaygroundFrame';
import { createStyles } from './styles.module';

const ITEM = findShowcaseItem('date-pickers')!;

/**
 * Showcase of the pure-JS date and time pickers: Calendar, DateRangePicker,
 * DatePicker in its four modes and TimePicker. A control switches every
 * picker between PT-BR and English names.
 *
 * @returns The playground for the `date-pickers` registry entry.
 */
export function DatePickersDemo() {
  const styles = useStyles(createStyles);
  const [english, setEnglish] = useState(false);
  const [day, setDay] = useState<Date | undefined>(undefined);
  const [range, setRange] = useState<DateRange>({ start: null, end: null });
  const [preset, setPreset] = useState<string | null>(null);
  const handleRangeChange = (next: DateRange, detail: DateRangeChangeDetail) => {
    setRange(next);
    setPreset(detail.preset);
  };
  const [date, setDate] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [month, setMonth] = useState('');
  const [time, setTime] = useState('09:30');
  const locale = english ? 'en-US' : 'pt-BR';

  const controls = (
    <View style={styles.controlsRow}>
      <Button
        size="sm"
        variant={english ? 'primary' : 'secondary'}
        label={`Locale: ${locale}`}
        onPress={() => setEnglish((prev) => !prev)}
      />
    </View>
  );

  return (
    <PlaygroundFrame item={ITEM} controls={controls}>
      <View style={styles.previewStack}>
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">
            Calendar {day ? `— ${day.toLocaleDateString(locale)}` : ''}
          </ThemedText>
          <Calendar value={day} onChange={setDay} weekStartsOn={1} locale={locale} />
        </View>
        <Divider spacing="none" />
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">
            {`DateRangePicker${preset ? ` (preset: ${preset})` : ''}`}
          </ThemedText>
          <DateRangePicker
            value={range}
            onChange={handleRangeChange}
            presets={RELATIVE_RANGE_PRESETS}
            preset={preset}
            withTime
            numberOfMonths={1}
            locale={locale}
          />
        </View>
        <Divider spacing="none" />
        <View style={styles.sectionBlock}>
          <ThemedText type="smallBold">DatePicker</ThemedText>
          <DatePicker label="Data" value={date} onChange={setDate} locale={locale} />
          <DatePicker
            label="Data e hora"
            mode="datetime-local"
            value={dateTime}
            onChange={setDateTime}
            locale={locale}
          />
          <DatePicker
            label="Mês"
            mode="month"
            value={month}
            onChange={setMonth}
            locale={locale}
            helperText={month || 'YYYY-MM'}
          />
        </View>
        <Divider spacing="none" />
        <TimePicker
          label={`TimePicker — ${time}`}
          value={time}
          onChange={setTime}
          minuteStep={15}
          required
          use12Hours={english}
          locale={locale}
        />
      </View>
    </PlaygroundFrame>
  );
}
