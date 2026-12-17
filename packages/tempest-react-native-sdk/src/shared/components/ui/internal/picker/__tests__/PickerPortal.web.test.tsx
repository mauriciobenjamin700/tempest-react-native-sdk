import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { PickerPortal } from '../PickerPortal.web';

const mockCreatePortal = jest.fn((children: unknown, _host: unknown) => children);

jest.mock('react-dom', () => ({
  createPortal: (children: unknown, host: unknown) => mockCreatePortal(children, host),
}));

type FakeBody = { children: unknown[]; appendChild: jest.Mock; removeChild: jest.Mock };

describe('PickerPortal (web)', () => {
  const globals = globalThis as { document?: unknown };
  const original = globals.document;
  let body: FakeBody;

  beforeEach(() => {
    body = {
      children: [],
      appendChild: jest.fn((node: unknown) => body.children.push(node)),
      removeChild: jest.fn((node: unknown) => {
        body.children = body.children.filter((child) => child !== node);
      }),
    };
    globals.document = { body, createElement: jest.fn(() => ({ tag: 'div' })) };
    mockCreatePortal.mockClear();
  });

  afterEach(() => {
    globals.document = original;
  });

  test('mounts the children in a div at the end of the body and removes it on unmount', async () => {
    const { getByText, unmount } = await render(
      <PickerPortal>
        <Text>lista</Text>
      </PickerPortal>
    );

    expect(body.appendChild).toHaveBeenCalledTimes(1);
    const host = body.appendChild.mock.calls[0][0];
    expect(mockCreatePortal).toHaveBeenLastCalledWith(expect.anything(), host);
    expect(getByText('lista')).toBeTruthy();

    await unmount();
    expect(body.removeChild).toHaveBeenCalledWith(host);
    expect(body.children).toHaveLength(0);
  });
});
