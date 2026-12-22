import { fireEvent, render } from '@testing-library/react-native';
import { setStringAsync } from 'expo-clipboard';
import { StyleSheet } from 'react-native';

import { lightTheme } from '../../../../../styles/theme';

import { CodeBlock } from '../index';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

describe('CodeBlock', () => {
  test('trims blank edges, colors tokens and copies the trimmed source', async () => {
    const { getByText, getByRole } = await render(<CodeBlock code={'\n\nconst a = "x";\n\n'} language="ts" />);
    expect(StyleSheet.flatten(getByText('const').props.style).color).toBe(lightTheme.colors.accent);
    expect(StyleSheet.flatten(getByText('"x"').props.style).color).toBe(lightTheme.colors.success);
    await fireEvent.press(getByRole('button', { name: 'Copiar' }));
    expect(setStringAsync).toHaveBeenCalledWith('const a = "x";');
  });

  test('the copy button follows the block locale, Portuguese by default', async () => {
    const { getByRole, getByLabelText, rerender } = await render(<CodeBlock code="ls" language="bash" />);
    expect(getByLabelText('Bloco de código em bash')).toBeTruthy();
    expect(getByRole('button', { name: 'Copiar' })).toBeTruthy();
    await rerender(<CodeBlock code="ls" language="bash" locale="en" />);
    expect(getByRole('button', { name: 'Copy' })).toBeTruthy();
  });

  test('names the region after the language or the filename', async () => {
    const { getByTestId, rerender, getByText } = await render(<CodeBlock code="ls" language="bash" />);
    expect(getByTestId('code-block').props.accessibilityLabel).toBe('Bloco de código em bash');
    expect(getByText('bash')).toBeTruthy();
    await rerender(<CodeBlock code="ls" filename="run.sh" locale="en" />);
    expect(getByTestId('code-block').props.accessibilityLabel).toBe('Code: run.sh');
    await rerender(<CodeBlock code="ls" label="Saída" />);
    expect(getByTestId('code-block').props.accessibilityLabel).toBe('Saída');
  });

  test('line numbers are hidden from assistive tech; highlighted lines are marked', async () => {
    const { getByText, getAllByTestId, queryByText } = await render(
      <CodeBlock code={'a\nb\nc'} showLineNumbers highlightLines={[2]} copyable={false} />
    );
    expect(queryByText('2')).toBeNull();
    expect(getByText('2', { includeHiddenElements: true })).toBeTruthy();
    expect(getAllByTestId('code-line-marked')).toHaveLength(1);
    expect(getAllByTestId('code-line')).toHaveLength(2);
  });

  test('no header without filename and copy button', async () => {
    const { queryByRole } = await render(<CodeBlock code="x" copyable={false} />);
    expect(queryByRole('button')).toBeNull();
  });
});
