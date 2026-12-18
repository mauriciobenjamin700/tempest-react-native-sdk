import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';

import { Wizard, type WizardControls, type WizardStep } from '../Wizard';

describe('Wizard async flow concurrency', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  test('double-tapping Finish with async onComplete calls it once and recovers on rejection', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    let resolveFirst: () => void = () => undefined;
    let rejectSecond: (err: Error) => void = () => undefined;
    const onComplete = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((res) => {
            resolveFirst = res;
          })
      )
      .mockImplementationOnce(
        () =>
          new Promise<void>((_res, rej) => {
            rejectSecond = rej;
          })
      );

    let capturedControls: WizardControls | null = null;
    const steps: WizardStep[] = [
      {
        id: 'only',
        label: 'Único',
        content: (controls) => {
          capturedControls = controls;
          return <Text>Passo único</Text>;
        },
      },
    ];

    const { getByRole } = await render(<Wizard steps={steps} onComplete={onComplete} />);

    const finish = getByRole('button', { name: 'Concluir' });
    await fireEvent.press(finish);
    await fireEvent.press(finish);
    expect(onComplete).toHaveBeenCalledTimes(1);
    const busyBtn = getByRole('button', { name: /Concluir/ });
    expect(busyBtn.props.accessibilityState.disabled).toBe(true);
    expect(busyBtn.props.accessibilityState.busy).toBe(true);

    await act(async () => {
      resolveFirst();
    });
    expect(getByRole('button', { name: 'Concluir' }).props.accessibilityState.disabled).toBe(
      false
    );

    let pending: Promise<void>;
    await act(async () => {
      pending = capturedControls!.next();
    });
    await act(async () => {
      rejectSecond(new Error('network'));
      await expect(pending!).rejects.toThrow('network');
    });
    expect(getByRole('button', { name: 'Concluir' }).props.accessibilityState.disabled).toBe(
      false
    );
  });

  test('two consecutive next() calls run validate only once', async () => {
    let resolveValidate: (ok: boolean) => void = () => undefined;
    const validate = jest.fn(
      () =>
        new Promise<boolean>((res) => {
          resolveValidate = res;
        })
    );
    let controlsRef: WizardControls | null = null;
    const steps: WizardStep[] = [
      {
        id: 'a',
        label: 'A',
        validate,
        content: (c) => {
          controlsRef = c;
          return <Text>Corpo A</Text>;
        },
      },
      { id: 'b', label: 'B', content: <Text>Corpo B</Text> },
    ];

    const { getByText } = await render(<Wizard steps={steps} />);
    await act(async () => {
      void controlsRef!.next();
      void controlsRef!.next();
    });
    expect(validate).toHaveBeenCalledTimes(1);

    await act(async () => resolveValidate(true));
    expect(getByText('Corpo B')).toBeTruthy();
  });

  test('back() and backward goTo() during pending validate cancel the forward move', async () => {
    let resolveValidate: (ok: boolean) => void = () => undefined;
    const validate = jest.fn(
      () =>
        new Promise<boolean>((res) => {
          resolveValidate = res;
        })
    );
    let controlsRef: WizardControls | null = null;
    const steps: WizardStep[] = [
      { id: 'a', label: 'A', content: <Text>Corpo A</Text> },
      {
        id: 'b',
        label: 'B',
        validate,
        content: (c) => {
          controlsRef = c;
          return <Text>Corpo B</Text>;
        },
      },
      { id: 'c', label: 'C', content: <Text>Corpo C</Text> },
    ];

    const { getByText, getByRole } = await render(
      <Wizard steps={steps} defaultActiveIndex={1} />
    );

    await act(async () => {
      void controlsRef!.next();
      controlsRef!.back();
    });
    expect(getByText('Corpo A')).toBeTruthy();

    await act(async () => resolveValidate(true));
    expect(getByText('Corpo A')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Avançar' }));
    expect(getByText('Corpo B')).toBeTruthy();

    await act(async () => {
      void controlsRef!.next();
      void controlsRef!.goTo(0);
    });
    expect(getByText('Corpo A')).toBeTruthy();

    await act(async () => resolveValidate(true));
    expect(getByText('Corpo A')).toBeTruthy();
  });

  test('unmounting during pending validate cancels advancement without calling onStepChange', async () => {
    let resolveValidate: (ok: boolean) => void = () => undefined;
    const validate = jest.fn(
      () =>
        new Promise<boolean>((res) => {
          resolveValidate = res;
        })
    );
    const onStepChange = jest.fn();
    let controlsRef: WizardControls | null = null;
    const steps: WizardStep[] = [
      {
        id: 'a',
        label: 'A',
        validate,
        content: (c) => {
          controlsRef = c;
          return <Text>Corpo A</Text>;
        },
      },
      { id: 'b', label: 'B', content: <Text>Corpo B</Text> },
    ];

    const { unmount } = await render(
      <Wizard steps={steps} onStepChange={onStepChange} />
    );

    await act(async () => {
      void controlsRef!.next();
    });
    await unmount();

    await act(async () => resolveValidate(true));
    expect(onStepChange).not.toHaveBeenCalled();
  });

  test('steps without validate never report a pending state', async () => {
    const seen: boolean[] = [];
    const content: WizardStep['content'] = (controls) => {
      seen.push(controls.validating);
      return <Text>{controls.step.label}</Text>;
    };
    const { getByRole, getByText } = await render(
      <Wizard
        steps={[
          { id: 'a', label: 'Um', content },
          { id: 'b', label: 'Dois', content },
        ]}
        onComplete={() => undefined}
      />
    );

    await fireEvent.press(getByRole('button', { name: 'Avançar' }));
    expect(getByRole('button', { name: 'Concluir' })).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Concluir' }));
    expect(getByText('✓')).toBeTruthy();
    expect(seen).not.toContain(true);
  });

  test('back() on the first step keeps the pending validation', async () => {
    let resolveGate: (ok: boolean) => void = () => undefined;
    let controls: WizardControls | undefined;
    const onStepChange = jest.fn();
    await render(
      <Wizard
        steps={[
          {
            id: 'a',
            label: 'Um',
            validate: () => new Promise<boolean>((done) => (resolveGate = done)),
            content: (next) => {
              controls = next;
              return null;
            },
          },
          { id: 'b', label: 'Dois', content: null },
        ]}
        onStepChange={onStepChange}
      />
    );

    await act(async () => void controls?.next());
    await act(async () => controls?.back());
    await act(async () => resolveGate(true));

    expect(onStepChange.mock.calls.map(([index]) => index)).toEqual([1]);
  });
});
