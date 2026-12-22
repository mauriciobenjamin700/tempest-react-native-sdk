import { render, screen } from '@testing-library/react-native';

import { TreeView, type TreeViewProps } from '../TreeView';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

const nodes = [{ id: 'a', label: 'Vendas', children: [{ id: 'b', label: 'Ler' }] }];
const tree = (props: Partial<TreeViewProps> = {}) => <TreeView nodes={nodes} {...props} />;
const actionLabel = () =>
  screen.getByRole('treeitem', { name: 'Vendas' }).props.accessibilityActions[0].label;

describe('TreeView i18n', () => {
  it('labels the expand action in pt-BR with no provider', async () => {
    await render(tree());
    expect(actionLabel()).toBe('Expandir');
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', tree()));
    expect(actionLabel()).toBe('Expand');
    await render(withLocale('en', tree({ defaultExpandedIds: ['a'] })));
    expect(actionLabel()).toBe('Collapse');
  });

  it('lets the app catalog override tempest.treeView.expand', async () => {
    await render(withLocale('es', tree(), { es: { 'tempest.treeView.expand': 'Expandir rama' } }));
    expect(actionLabel()).toBe('Expandir rama');
  });

  it('gives the locale prop and the strings prop precedence', async () => {
    await render(withLocale('pt-BR', tree({ locale: 'en' })));
    expect(actionLabel()).toBe('Expand');
    await render(withLocale('en', tree({ strings: { expand: 'Abrir' } })));
    expect(actionLabel()).toBe('Abrir');
  });
});
