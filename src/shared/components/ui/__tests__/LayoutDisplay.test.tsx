import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { AvatarGroup, Tag } from '../index';

const people = [
  { name: 'Ada Lovelace', src: 'https://example.com/ada.png' },
  { name: 'Grace Hopper' },
  { name: 'Alan Turing' },
  { name: 'Edsger Dijkstra' },
  { name: 'Barbara Liskov' },
];

describe('Layout & Display primitives', () => {
  describe('Tag', () => {
    test('renders string children and no remove button by default', async () => {
      const { getByText, queryByRole } = await render(<Tag>São Paulo</Tag>);

      expect(getByText('São Paulo')).toBeTruthy();
      expect(queryByRole('button')).toBeNull();
    });

    test('applies variant and size styles', async () => {
      const { getByTestId } = await render(
        <Tag testID="tag" variant="danger" size="lg">
          Erro
        </Tag>
      );
      const style = StyleSheet.flatten(getByTestId('tag').props.style);

      expect(style.backgroundColor).toBeDefined();
      expect(style.paddingHorizontal).toBe(12);
    });

    test('fires onRemove from an accessible remove button with custom label', async () => {
      const onRemove = jest.fn();
      const { getByRole } = await render(
        <Tag variant="primary" onRemove={onRemove} removeLabel="Remover filtro">
          Filtro
        </Tag>
      );

      await fireEvent.press(getByRole('button', { name: 'Remover filtro' }));
      expect(onRemove).toHaveBeenCalledTimes(1);
    });

    test('defaults the remove label and accepts element children', async () => {
      const { getByRole, getByText } = await render(
        <Tag onRemove={() => undefined}>
          <Text>Custom</Text>
        </Tag>
      );

      expect(getByRole('button', { name: 'Remover' })).toBeTruthy();
      expect(getByText('Custom')).toBeTruthy();
    });
  });

  describe('AvatarGroup', () => {
    test('shows up to max avatars and a +N chip labelled for screen readers', async () => {
      const { getByText, getByLabelText, queryByLabelText, queryByRole } = await render(
        <AvatarGroup label="Participantes" max={3} items={people} />
      );

      expect(getByLabelText('Ada Lovelace')).toBeTruthy();
      expect(getByLabelText('Alan Turing')).toBeTruthy();
      expect(queryByLabelText('Edsger Dijkstra')).toBeNull();
      expect(getByText('+2')).toBeTruthy();
      expect(getByLabelText('Mais 2')).toBeTruthy();
      expect(getByLabelText('Participantes')).toBeTruthy();
      expect(queryByRole('button')).toBeNull();
    });

    test('renders the overflow chip as a button when onOverflowClick is set', async () => {
      const onOverflowClick = jest.fn();
      const { getByRole } = await render(
        <AvatarGroup
          items={people}
          max={2}
          overflowLabel={(count) => `${count} more`}
          onOverflowClick={onOverflowClick}
        />
      );

      await fireEvent.press(getByRole('button', { name: '3 more' }));
      expect(onOverflowClick).toHaveBeenCalledTimes(1);
    });

    test('omits the chip when every item fits and clamps negative max', async () => {
      const { queryByText, rerender } = await render(
        <AvatarGroup items={people.slice(0, 2)} />
      );
      expect(queryByText(/^\+/)).toBeNull();

      await rerender(<AvatarGroup items={people.slice(0, 2)} max={-1} />);
      expect(queryByText('+2')).toBeTruthy();
    });
  });

});
