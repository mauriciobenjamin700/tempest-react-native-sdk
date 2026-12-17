import { render, screen } from '@testing-library/react-native';

import { Form, FormActions, FormRow, FormSection } from '@/shared/components/ui/Form';

describe('Form text children', () => {
  test.each(['stack', 'inline', 'grid'] as const)('Form %s wraps a bare string in Text', async (layout) => {
    await render(<Form layout={layout}>Texto</Form>);
    expect(screen.getByText('Texto')).toBeTruthy();
  });

  test('FormSection body wraps a bare string in Text', async () => {
    await render(<FormSection title="Dados">corpo</FormSection>);
    expect(screen.getByText('corpo')).toBeTruthy();
  });

  test('FormRow wraps each string cell in Text', async () => {
    await render(<FormRow>{['a', 'b']}</FormRow>);
    expect(screen.getByText('a')).toBeTruthy();
    expect(screen.getByText('b')).toBeTruthy();
  });

  test('FormActions wraps a string between elements in Text', async () => {
    await render(<FormActions>ou</FormActions>);
    expect(screen.getByText('ou')).toBeTruthy();
  });
});
