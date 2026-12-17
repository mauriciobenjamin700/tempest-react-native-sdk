import { swallowEscapeKeyUp } from '../webKeys';

describe('swallowEscapeKeyUp', () => {
  const globals = globalThis as {
    window?: {
      addEventListener?: unknown;
      removeEventListener?: unknown;
    };
  };
  const originalWindow = globals.window;
  let listeners: ((event: { key: string; stopPropagation: jest.Mock }) => void)[];
  let addEventListener: jest.Mock;
  let removeEventListener: jest.Mock;

  beforeEach(() => {
    listeners = [];
    addEventListener = jest.fn(
      (
        type: string,
        listener: (event: { key: string; stopPropagation: jest.Mock }) => void,
        capture?: boolean
      ) => {
        if (type === 'keyup' && capture === true) {
          listeners.push(listener);
        }
      }
    );
    removeEventListener = jest.fn(
      (
        type: string,
        listener: (event: { key: string; stopPropagation: jest.Mock }) => void,
        capture?: boolean
      ) => {
        if (type === 'keyup' && capture === true) {
          listeners = listeners.filter((current) => current !== listener);
        }
      }
    );
    globals.window = {
      ...(originalWindow ?? {}),
      addEventListener,
      removeEventListener,
    };
  });

  afterEach(() => {
    globals.window = originalWindow;
  });

  test('registers in capture, ignores other keys, swallows first Escape once, and keeps one listener', () => {
    swallowEscapeKeyUp();
    swallowEscapeKeyUp();

    expect(addEventListener).toHaveBeenCalledTimes(1);
    expect(addEventListener).toHaveBeenCalledWith('keyup', expect.any(Function), true);
    expect(listeners).toHaveLength(1);

    const otherEvent = { key: 'Enter', stopPropagation: jest.fn() };
    listeners[0](otherEvent);
    expect(otherEvent.stopPropagation).not.toHaveBeenCalled();
    expect(removeEventListener).not.toHaveBeenCalled();

    const escapeEvent = { key: 'Escape', stopPropagation: jest.fn() };
    listeners[0](escapeEvent);
    expect(escapeEvent.stopPropagation).toHaveBeenCalledTimes(1);
    expect(removeEventListener).toHaveBeenCalledTimes(1);
    expect(listeners).toHaveLength(0);
  });
});
