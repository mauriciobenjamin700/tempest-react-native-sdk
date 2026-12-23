import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { CONTEXT_MENU_MESSAGES } from '../../../../services/i18n/messages/contextMenu';
import { LABEL_MESSAGES } from '../../../../services/i18n/messages/label';
import { TEMPEST_MESSAGES } from '../../../../services/i18n/tempestMessages';
import { ContextMenu } from '../ContextMenu';
import { Label } from '../Label';
import { withLocale } from '../__testUtils__/i18n';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'pt-BR' }] }));

type MeasureCallback = (x: number, y: number, width: number, height: number) => void;
const hostMethods = (View as unknown as { prototype: { measureInWindow: jest.Mock } }).prototype;

type Props = { locale?: string; label?: string };
type Case = {
  name: string;
  ui: (props: Props) => ReactElement;
  key: string;
  ptBR: string;
  en: string;
  find: (name: string) => Promise<unknown>;
};

/**
 * Finds the required marker of a `Label` by its accessible name.
 *
 * @param name - Expected accessible name.
 * @returns The marker.
 */
async function requiredMarker(name: string): Promise<unknown> {
  return screen.getByLabelText(name);
}

/**
 * Reads the label of the `longpress` accessibility action of the trigger.
 *
 * @param name - Expected action label.
 * @returns The trigger when the label matches.
 */
async function openAction(name: string): Promise<unknown> {
  const actions = screen.getByTestId('area').props.accessibilityActions as { name: string; label: string }[];
  expect(actions).toEqual([{ name: 'longpress', label: name }]);
  return actions;
}

/**
 * Opens the menu through the `longpress` action and finds it by name.
 *
 * @param name - Expected accessible name of the menu.
 * @returns The menu layer.
 */
async function openedMenu(name: string): Promise<unknown> {
  hostMethods.measureInWindow.mockImplementation((callback: MeasureCallback) => callback(10, 20, 100, 40));
  await fireEvent(screen.getByTestId('area'), 'accessibilityAction', { nativeEvent: { actionName: 'longpress' } });
  return screen.getByLabelText(name);
}

const menu = (props: Props & { openLabel?: string; menuLabel?: string }): ReactElement => (
  <ContextMenu testID="area" items={[{ label: 'Apagar', onSelect: jest.fn() }]} {...props}>
    <Text>Mensagem</Text>
  </ContextMenu>
);

const cases: Case[] = [
  {
    name: 'Label',
    ui: ({ label, locale }) => (
      <Label required requiredLabel={label} locale={locale}>
        E-mail
      </Label>
    ),
    key: 'tempest.label.required',
    ptBR: 'obrigatório',
    en: 'required',
    find: requiredMarker,
  },
  {
    name: 'ContextMenu open action',
    ui: ({ label, locale }) => menu({ locale, openLabel: label }),
    key: 'tempest.contextMenu.open',
    ptBR: 'Abrir menu',
    en: 'Open menu',
    find: openAction,
  },
  {
    name: 'ContextMenu menu name',
    ui: ({ label, locale }) => menu({ locale, menuLabel: label }),
    key: 'tempest.contextMenu.label',
    ptBR: 'Menu de contexto',
    en: 'Context menu',
    find: openedMenu,
  },
];

afterEach(() => {
  hostMethods.measureInWindow.mockReset?.();
});

describe.each(cases)('$name i18n', ({ ui, key, ptBR, en, find }) => {
  it('speaks pt-BR with no provider', async () => {
    await render(ui({}));
    expect(await find(ptBR)).toBeTruthy();
  });

  it('reads the English table under an en provider without tempest keys', async () => {
    await render(withLocale('en', ui({})));
    expect(await find(en)).toBeTruthy();
  });

  it(`lets the app catalog override ${key}`, async () => {
    await render(withLocale('es', ui({}), { es: { [key]: 'Texto es' } }));
    expect(await find('Texto es')).toBeTruthy();
  });

  it('gives the locale prop precedence over the provider', async () => {
    await render(withLocale('pt-BR', ui({ locale: 'en' })));
    expect(await find(en)).toBeTruthy();
  });

  it('gives the label prop precedence over everything', async () => {
    await render(withLocale('en', ui({ label: 'Rótulo' })));
    expect(await find('Rótulo')).toBeTruthy();
  });
});

describe('Label and ContextMenu tables', () => {
  it('are registered in TEMPEST_MESSAGES in both languages', () => {
    expect(TEMPEST_MESSAGES['pt-BR']).toMatchObject(LABEL_MESSAGES['pt-BR']);
    expect(TEMPEST_MESSAGES.en).toMatchObject(CONTEXT_MENU_MESSAGES.en);
  });
});
