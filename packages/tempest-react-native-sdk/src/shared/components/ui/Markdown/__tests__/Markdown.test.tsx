import { fireEvent, render } from '@testing-library/react-native';
import { Linking, StyleSheet } from 'react-native';

import { Markdown } from '../index';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

describe('Markdown', () => {
  test('renders headings with the header role and emphasis nested in links', async () => {
    const onLinkPress = jest.fn();
    const { getByRole, getByText } = await render(
      <Markdown source={'# Título\n\nVeja **[a doc](https://x.dev)** agora.'} onLinkPress={onLinkPress} />
    );
    expect(getByRole('header', { name: 'Título' })).toBeTruthy();
    await fireEvent.press(getByText('a doc'));
    expect(onLinkPress).toHaveBeenCalledWith('https://x.dev');
  });

  test('never links a javascript: URL', async () => {
    const onLinkPress = jest.fn();
    const { queryByRole, getByText } = await render(
      <Markdown source="[clique](javascript:alert(1))" onLinkPress={onLinkPress} />
    );
    expect(queryByRole('link')).toBeNull();
    expect(getByText(/clique/)).toBeTruthy();
  });

  test('opens links with Linking by default', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const { getByRole } = await render(<Markdown source="[site](https://tempest.dev)" />);
    await fireEvent.press(getByRole('link'));
    expect(open).toHaveBeenCalledWith('https://tempest.dev');
    open.mockRestore();
  });

  test('lists number from their start and nest', async () => {
    const { getByText } = await render(<Markdown source={'3. três\n4. quatro\n   - sub'} />);
    expect(getByText('3.')).toBeTruthy();
    expect(getByText('4.')).toBeTruthy();
    expect(getByText('•')).toBeTruthy();
    expect(getByText('sub')).toBeTruthy();
  });

  test('fenced code goes through CodeBlock, or plain with highlightCode={false}', async () => {
    const source = '```ts\nconst a = 1;\n```';
    const { getByRole, rerender, queryByRole, getByText } = await render(<Markdown source={source} locale="en" />);
    expect(getByRole('button', { name: 'Copy' })).toBeTruthy();
    await rerender(<Markdown source={source} highlightCode={false} />);
    expect(queryByRole('button')).toBeNull();
    expect(getByText('const a = 1;')).toBeTruthy();
  });

  test('tables keep alignment; raw HTML is text', async () => {
    const { getByText, getByTestId } = await render(
      <Markdown source={'| a | b |\n| :-: | --: |\n| 1 | 2 |\n\n<script>x</script>'} />
    );
    expect(getByTestId('markdown-table').props.accessibilityLabel).toBe('Tabela rolável');
    expect(StyleSheet.flatten(getByText('2').props.style).textAlign).toBe('right');
    expect(getByText('<script>x</script>')).toBeTruthy();
  });

  test('a top-level image becomes an accessible block', async () => {
    const { getByLabelText } = await render(<Markdown source="![Logo](https://x.dev/logo.png)" />);
    expect(getByLabelText('Logo').props.source).toEqual({ uri: 'https://x.dev/logo.png' });
  });
});
