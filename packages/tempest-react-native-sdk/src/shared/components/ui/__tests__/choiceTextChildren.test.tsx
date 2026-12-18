import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Checkbox } from '../Checkbox';
import { Radio } from '../Radio';
import { Switch } from '../Switch';
import { Toggle } from '../Toggle';
import { ToggleGroup } from '../ToggleGroup';
import { ToggleGroupItem } from '../ToggleGroup/ToggleGroupItem';

/**
 * Finds the nearest `Text` host ancestor of a node, proving the text was
 * wrapped instead of rendered bare inside a view.
 *
 * @param node - Host node returned by a query.
 * @returns Whether the node or one of its ancestors is a `Text`.
 */
function insideText(node: { type: unknown; parent: unknown } | null): boolean {
  let current = node as { type: unknown; parent: unknown } | null;
  while (current) {
    if (current.type === 'Text') {
      return true;
    }
    current = current.parent as { type: unknown; parent: unknown } | null;
  }
  return false;
}

describe('Choice controls text-like children', () => {
  test('Toggle wraps number and mixed children in Text', async () => {
    const count = 3;
    const { getByText } = await render(
      <>
        <Toggle>{1}</Toggle>
        <Toggle>Você tem {count} itens</Toggle>
      </>
    );

    expect(insideText(getByText('1'))).toBe(true);
    expect(insideText(getByText('Você tem 3 itens'))).toBe(true);
  });

  test('ToggleGroupItem wraps number children in Text', async () => {
    const { getByText } = await render(
      <ToggleGroup>
        <ToggleGroupItem value="2">{2}</ToggleGroupItem>
      </ToggleGroup>
    );

    expect(insideText(getByText('2'))).toBe(true);
  });

  test('labels and descriptions accept numbers and mixed text', async () => {
    const n = 4;
    const { getByText } = await render(
      <>
        <Checkbox label={7} description={['Restam ', n, ' vagas']} />
        <Switch label={8} />
        <Radio value="r" label={<Text>Elemento</Text>} description={9} />
      </>
    );

    expect(insideText(getByText('7'))).toBe(true);
    expect(insideText(getByText('Restam 4 vagas'))).toBe(true);
    expect(insideText(getByText('8'))).toBe(true);
    expect(insideText(getByText('9'))).toBe(true);
    expect(getByText('Elemento')).toBeTruthy();
  });
});
