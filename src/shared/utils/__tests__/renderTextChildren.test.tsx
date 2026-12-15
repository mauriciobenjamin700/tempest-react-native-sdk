import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { renderTextChildren } from '../renderTextChildren';

function Host({ children }: { children?: ReactNode }) {
  return <View testID="host">{renderTextChildren(children, { color: 'red' })}</View>;
}

describe('renderTextChildren', () => {
  test('wraps mixed strings and numbers in a single Text', async () => {
    const count = 3;
    const { getByText } = await render(<Host>Filtros ({count})</Host>);

    const node = getByText('Filtros (3)');
    expect(node.props.style).toEqual({ color: 'red' });
  });

  test('wraps text runs individually and keeps elements raw', async () => {
    const { getByText } = await render(
      <Host>
        Antes <Text>meio</Text> {2}
      </Host>
    );

    expect(getByText('Antes')).toBeTruthy();
    expect(getByText('meio')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();
  });

  test('unwraps fragments so nested text is wrapped too', async () => {
    const { getByText } = await render(
      <Host>
        <>
          Você tem {5} itens
        </>
      </Host>
    );

    expect(getByText('Você tem 5 itens')).toBeTruthy();
  });

  test('returns null for empty children', () => {
    expect(renderTextChildren(null)).toBeNull();
    expect(renderTextChildren([false, undefined])).toBeNull();
  });
});
