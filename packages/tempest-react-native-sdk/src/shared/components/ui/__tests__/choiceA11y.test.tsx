import { render } from '@testing-library/react-native';
import { View } from 'react-native';

import { Checkbox } from '../Checkbox';
import { Radio } from '../Radio';
import { choiceA11yProps } from '../internal/choiceA11yProps';

describe('Choice controls accessible name and hint', () => {
  test('Checkbox and Radio announce the description as a hint', async () => {
    const { getByRole } = await render(
      <>
        <Checkbox label="Aceito" description="Termos de uso" />
        <Radio value="b" label="Plano B" description="Mais popular" />
      </>
    );

    expect(getByRole('checkbox', { name: 'Aceito' }).props.accessibilityHint).toBe('Termos de uso');
    expect(getByRole('radio', { name: 'Plano B' }).props.accessibilityHint).toBe('Mais popular');
  });

  test('reads text-like labels and leaves element labels to the platform', () => {
    expect(
      choiceA11yProps({ label: ['Aceito ', 3, ' termos'], description: 'Ajuda' }, 'android')
    ).toEqual({ accessibilityLabel: 'Aceito 3 termos', accessibilityHint: 'Ajuda' });
    expect(choiceA11yProps({ label: <View />, description: 'Ajuda' }, 'ios')).toEqual({});
  });

  test('the consumer label and hint win', () => {
    expect(
      choiceA11yProps(
        { label: 'A', description: 'B', accessibilityLabel: 'Nome', accessibilityHint: 'Dica' },
        'ios'
      )
    ).toEqual({ accessibilityLabel: 'Nome', accessibilityHint: 'Dica' });
  });

  test('on web the name comes from the rendered label and description', () => {
    expect(choiceA11yProps({ label: 'A', description: 'B' }, 'web')).toEqual({});
    expect(
      choiceA11yProps({ label: 'A', accessibilityLabel: 'Nome' }, 'web')
    ).toEqual({ accessibilityLabel: 'Nome' });
  });
});
