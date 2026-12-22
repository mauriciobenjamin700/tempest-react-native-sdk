import { render, screen } from '@testing-library/react-native';

import { CodeBlock, type CodeBlockProps } from '../CodeBlock';
import { Markdown, type MarkdownProps } from '../Markdown';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

const code = (props: Partial<CodeBlockProps> = {}) => <CodeBlock code="const a = 1;" language="ts" {...props} />;
const SOURCE = '```ts\nconst a = 1;\n```\n\n| a | b |\n| - | - |\n| 1 | 2 |\n';
const md = (props: Partial<MarkdownProps> = {}) => <Markdown source={SOURCE} {...props} />;

describe('CodeBlock i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(code());
    expect(screen.getByLabelText('Bloco de código em typescript')).toBeTruthy();
    expect(screen.getByText('Copiar')).toBeTruthy();
    await render(withLocale('en', code()));
    expect(screen.getByLabelText('typescript code block')).toBeTruthy();
    expect(screen.getByText('Copy')).toBeTruthy();
  });

  it('hands the raw locale to CopyButton, so the app catalog reaches the copy label', async () => {
    await render(
      withLocale('es', code(), {
        es: { 'tempest.copyButton.copy': 'Copiar (es)', 'tempest.codeBlock.block': 'Bloque de código' },
      })
    );
    expect(screen.getByText('Copiar (es)')).toBeTruthy();
    await render(withLocale('es', code({ language: undefined }), { es: { 'tempest.codeBlock.block': 'Bloque de código' } }));
    expect(screen.getByLabelText('Bloque de código')).toBeTruthy();
  });

  it('gives the locale prop and the label prop precedence', async () => {
    await render(withLocale('pt-BR', code({ locale: 'en' })));
    expect(screen.getByText('Copy')).toBeTruthy();
    await render(withLocale('en', code({ label: 'Exemplo' })));
    expect(screen.getByLabelText('Exemplo')).toBeTruthy();
  });
});

describe('Markdown i18n', () => {
  it('speaks pt-BR with no provider and English under an en provider', async () => {
    await render(md());
    expect(screen.getByLabelText('Tabela rolável')).toBeTruthy();
    expect(screen.getByText('Copiar')).toBeTruthy();
    await render(withLocale('en', md()));
    expect(screen.getByLabelText('Scrollable table')).toBeTruthy();
    expect(screen.getByText('Copy')).toBeTruthy();
  });

  it('lets the app catalog reach the table name and the nested copy button', async () => {
    await render(
      withLocale('es', md(), {
        es: { 'tempest.markdown.table': 'Tabla', 'tempest.copyButton.copy': 'Copiar (es)' },
      })
    );
    expect(screen.getByLabelText('Tabla')).toBeTruthy();
    expect(screen.getByText('Copiar (es)')).toBeTruthy();
  });

  it('gives the locale prop precedence over the provider', async () => {
    await render(withLocale('pt-BR', md({ locale: 'en' })));
    expect(screen.getByLabelText('Scrollable table')).toBeTruthy();
    expect(screen.getByText('Copy')).toBeTruthy();
  });
});
