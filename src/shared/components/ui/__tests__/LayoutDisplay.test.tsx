import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { Tag } from '../index';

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

});
