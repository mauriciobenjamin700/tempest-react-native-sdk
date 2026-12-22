import { fireEvent, render, screen } from '@testing-library/react-native';

import { Calendar, type CalendarProps } from '../Calendar';
import { DatePicker, type DatePickerProps } from '../DatePicker';
import { DateRangePicker, type DateRangePickerProps, RELATIVE_RANGE_PRESETS } from '../DateRangePicker';
import { Scheduler, type SchedulerProps } from '../Scheduler';
import { TimePicker, type TimePickerProps } from '../TimePicker';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const MONTH = new Date(2026, 11, 1);
const picker = (props: Partial<DatePickerProps> = {}) => (
  <DatePicker label="Data" value="2026-12-10" onChange={jest.fn()} {...props} />
);
const time = (props: Partial<TimePickerProps> = {}) => <TimePicker value="10:00" onChange={jest.fn()} {...props} />;
const calendar = (props: Partial<CalendarProps> = {}) => <Calendar month={MONTH} {...props} />;
const range = (props: Partial<DateRangePickerProps> = {}) => (
  <DateRangePicker
    value={{ start: null, end: null }}
    onChange={jest.fn()}
    presets={RELATIVE_RANGE_PRESETS}
    defaultMonth={MONTH}
    numberOfMonths={1}
    {...props}
  />
);
const scheduler = (props: Partial<SchedulerProps> = {}) => (
  <Scheduler
    events={[{ id: 'h', title: 'Feriado', start: new Date(2026, 5, 15), end: new Date(2026, 5, 16), allDay: true }]}
    anchor={new Date(2026, 5, 15)}
    now={new Date(2026, 5, 15, 9)}
    days={1}
    {...props}
  />
);

async function openDialog(): Promise<void> {
  await fireEvent.press(screen.getByRole('button', { name: 'Data' }));
}

describe('DatePicker i18n', () => {
  it('speaks pt-BR with no provider, including the nested Calendar', async () => {
    await render(picker({ value: '' }));
    expect(screen.getByText('Selecionar')).toBeTruthy();
    await openDialog();
    expect(screen.getByRole('button', { name: 'Concluir' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeTruthy();
  });

  it('reads the English tables under an en provider without tempest keys', async () => {
    await render(withLocale('en', picker()));
    await openDialog();
    expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeTruthy();
  });

  it('hands the raw locale to the nested Calendar so it still reads the app catalog', async () => {
    await render(
      withLocale('es', picker(), {
        es: { 'tempest.datePicker.done': 'Listo', 'tempest.calendar.next': 'Mes siguiente' },
      })
    );
    await openDialog();
    expect(screen.getByRole('button', { name: 'Listo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeTruthy();
  });

  it('gives the locale prop and the placeholder prop precedence', async () => {
    await render(withLocale('pt-BR', picker({ locale: 'en' })));
    await openDialog();
    expect(screen.getByRole('button', { name: 'Done' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeTruthy();
    await render(withLocale('en', picker({ value: '', label: undefined, placeholder: 'Quando?' })));
    expect(screen.getByText('Quando?')).toBeTruthy();
  });

  it('names the year buttons of the month mode from the catalog', async () => {
    await render(withLocale('en', picker({ mode: 'month', value: '2026-12' })));
    await openDialog();
    expect(screen.getByRole('button', { name: 'Next year' })).toBeTruthy();
  });
});

describe('TimePicker i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(time());
    expect(screen.getByLabelText('Horas')).toBeTruthy();
    await render(withLocale('en', time()));
    expect(screen.getByLabelText('Minutes')).toBeTruthy();
  });

  it('lets the app catalog override the key, and the locale prop wins', async () => {
    await render(withLocale('es', time(), { es: { 'tempest.timePicker.hours': 'Horas (es)' } }));
    expect(screen.getByLabelText('Horas (es)')).toBeTruthy();
    await render(withLocale('pt-BR', time({ locale: 'en' })));
    expect(screen.getByLabelText('Hours')).toBeTruthy();
  });
});

describe('Calendar i18n', () => {
  it('follows the provider for both the buttons and the month names', async () => {
    await render(calendar());
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeTruthy();
    await render(withLocale('en', calendar()));
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeTruthy();
    expect(screen.getByText('December 2026')).toBeTruthy();
  });

  it('lets the app catalog override the key, and the locale prop wins', async () => {
    await render(withLocale('es', calendar(), { es: { 'tempest.calendar.previous': 'Mes anterior' } }));
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeTruthy();
    await render(withLocale('pt-BR', calendar({ locale: 'en' })));
    expect(screen.getByRole('button', { name: 'Next month' })).toBeTruthy();
  });
});

describe('DateRangePicker i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(range());
    expect(screen.getByText('Última hora')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeTruthy();
    await render(withLocale('en', range()));
    expect(screen.getByText('Last hour')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeTruthy();
    expect(screen.getByText('December 2026')).toBeTruthy();
  });

  it('lets the app catalog override the keys, and the locale prop wins', async () => {
    await render(withLocale('es', range(), { es: { 'tempest.dateRange.lastHour': 'Última hora (es)' } }));
    expect(screen.getByText('Última hora (es)')).toBeTruthy();
    await render(withLocale('pt-BR', range({ locale: 'en-GB' })));
    expect(screen.getByText('Last 7 days')).toBeTruthy();
  });
});

describe('Scheduler i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(scheduler());
    expect(screen.getByText('Dia inteiro')).toBeTruthy();
    expect(screen.getByLabelText('Grade de horários')).toBeTruthy();
    await render(withLocale('en', scheduler()));
    expect(screen.getByText('All day')).toBeTruthy();
    expect(screen.getByLabelText('Time grid')).toBeTruthy();
  });

  it('lets the app catalog override the keys, and the locale prop wins', async () => {
    await render(withLocale('es', scheduler(), { es: { 'tempest.scheduler.allDay': 'Todo el día' } }));
    expect(screen.getByText('Todo el día')).toBeTruthy();
    await render(withLocale('pt-BR', scheduler({ locale: 'en' })));
    expect(screen.getByText('All day')).toBeTruthy();
  });
});
