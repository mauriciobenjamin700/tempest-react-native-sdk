import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useForm, type UseFormReturn } from '../form/useForm';

type Values = { name: string };

function Profile({ name, expose }: { name: string; expose?: (form: UseFormReturn<Values>) => void }) {
  const form = useForm<Values>({ values: { name } });
  expose?.(form);
  return <Text>name:{String(form.watch('name'))}</Text>;
}

describe('useForm values sync', () => {
  test('an inline values literal does not loop and keeps user edits', async () => {
    let form: UseFormReturn<Values> | undefined;
    await render(<Profile name="Ana" expose={(next) => (form = next)} />);
    expect(screen.getByText('name:Ana')).toBeTruthy();
    await act(async () => form?.setValue('name', 'Edited'));
    expect(screen.getByText('name:Edited')).toBeTruthy();
  });

  test('resets when values change deeply', async () => {
    const view = await render(<Profile name="Ana" />);
    await view.rerender(<Profile name="Ana" />);
    expect(screen.getByText('name:Ana')).toBeTruthy();
    await view.rerender(<Profile name="Bia" />);
    expect(screen.getByText('name:Bia')).toBeTruthy();
  });

  test('an equal values object after a user edit does not wipe the edit', async () => {
    let form: UseFormReturn<Values> | undefined;
    const view = await render(<Profile name="Ana" expose={(next) => (form = next)} />);
    await act(async () => form?.setValue('name', 'Edited'));
    await view.rerender(<Profile name="Ana" expose={(next) => (form = next)} />);
    expect(screen.getByText('name:Edited')).toBeTruthy();
  });
});
