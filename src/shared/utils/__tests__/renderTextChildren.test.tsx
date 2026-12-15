import { render } from '@testing-library/react-native';
import { Text, View } from 'react-native';

import { renderTextChildren } from '@/shared/utils';

function Host({ node }: { node: React.ReactNode }) {
  return <View testID="host">{renderTextChildren(node, { color: 'red' })}</View>;
}

describe('renderTextChildren', () => {
  test.each([null, undefined, false, true, ''])('returns null for empty %p', (node) => {
    expect(renderTextChildren(node)).toBeNull();
  });

  test('wraps plain strings and numbers in a styled Text', async () => {
    const { getByText, rerender } = await render(<Host node="Olá" />);
    expect(getByText('Olá').props.style).toEqual({ color: 'red' });
    await rerender(<Host node={42} />);
    expect(getByText('42')).toBeTruthy();
  });

  test('wraps interpolated arrays and fragments of text', async () => {
    const n = 3;
    const { getByText, rerender } = await render(<Host node={['Você tem ', n, ' itens']} />);
    expect(getByText('Você tem 3 itens')).toBeTruthy();
    await rerender(<Host node={<>Você tem {n} itens</>} />);
    expect(getByText('Você tem 3 itens')).toBeTruthy();
  });

  test('wraps text mixed with inline elements', async () => {
    const { getByText } = await render(
      <Host node={['Total: ', <Text key="b">10</Text>]} />
    );
    expect(getByText('Total: 10')).toBeTruthy();
  });

  test('returns element-only content untouched', () => {
    const element = <View testID="inner" />;
    expect(renderTextChildren(element)).toBe(element);
    const list = [<View key="a" />, <View key="b" />];
    expect(renderTextChildren(list)).toBe(list);
  });
});
