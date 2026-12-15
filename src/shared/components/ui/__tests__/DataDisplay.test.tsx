import { act, fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { lightTheme } from '@/styles';

import {
  Accordion,
  SectionHeader,
} from '../index';

const items = [
  { id: 'a', title: 'A', children: <Text>panel-a</Text> },
  { id: 'b', title: 'B', children: <Text>panel-b</Text> },
];

describe('Data display primitives', () => {
  describe('Accordion', () => {
    test('opens one panel at a time in single mode', async () => {
      const { getByRole, getByText, queryByText } = await render(<Accordion items={items} />);

      expect(queryByText('panel-a')).toBeNull();
      await fireEvent.press(getByRole('button', { name: 'A' }));
      expect(getByText('panel-a')).toBeTruthy();
      expect(getByRole('button', { name: 'A' }).props.accessibilityState.expanded).toBe(true);

      await fireEvent.press(getByRole('button', { name: 'B' }));
      expect(queryByText('panel-a')).toBeNull();
      expect(getByText('panel-b')).toBeTruthy();
    });

    test('multiple mode keeps several panels open and closes only the pressed one', async () => {
      const { getByRole, getByText, queryByText } = await render(
        <Accordion items={items} multiple defaultValue={['a', 'b']} />
      );

      expect(getByText('panel-a')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: 'A' }));
      expect(queryByText('panel-a')).toBeNull();
      expect(getByText('panel-b')).toBeTruthy();
    });

    test('controlled value only changes through onChange', async () => {
      const onChange = jest.fn();
      const { getByRole, getByText, queryByText, rerender } = await render(
        <Accordion items={items} value={['a']} onChange={onChange} />
      );

      expect(getByText('panel-a')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: 'A' }));
      expect(onChange).toHaveBeenCalledWith([]);
      expect(getByText('panel-a')).toBeTruthy();

      await rerender(<Accordion items={items} value={[]} onChange={onChange} />);
      expect(queryByText('panel-a')).toBeNull();
    });

    test('disabled item does not toggle and exposes disabled state', async () => {
      const onChange = jest.fn();
      const { getByRole, queryByText } = await render(
        <Accordion
          onChange={onChange}
          items={[{ id: 'x', title: 'X', children: <Text>panel-x</Text>, disabled: true }]}
        />
      );

      const trigger = getByRole('button', { name: 'X' });
      expect(trigger.props.accessibilityState.disabled).toBe(true);
      await fireEvent.press(trigger);
      expect(onChange).not.toHaveBeenCalled();
      expect(queryByText('panel-x')).toBeNull();
    });
  });

  describe('SectionHeader', () => {
    test('renders every slot and marks the title as header', async () => {
      const { getByRole, getByText } = await render(
        <SectionHeader
          eyebrow="Soluções"
          title="O que fazemos"
          description="Descrição"
          actions={<Text>Ação</Text>}
          level={1}
          id="heading-id"
        />
      );

      const heading = getByRole('header', { name: 'O que fazemos' });
      expect(heading.props['aria-level']).toBe(1);
      expect(heading.props.nativeID).toBe('heading-id');
      expect(getByText('Soluções')).toBeTruthy();
      expect(getByText('Descrição')).toBeTruthy();
      expect(getByText('Ação')).toBeTruthy();
    });

    test('renders nothing when all slots are empty and centers on align="center"', async () => {
      const empty = await render(<SectionHeader testID="empty" />);
      expect(empty.queryByTestId('empty')).toBeNull();

      const centered = await render(<SectionHeader testID="hdr" title="T" align="center" />);
      expect(StyleSheet.flatten(centered.getByTestId('hdr').props.style).alignItems).toBe(
        'center'
      );
    });
  });
});
