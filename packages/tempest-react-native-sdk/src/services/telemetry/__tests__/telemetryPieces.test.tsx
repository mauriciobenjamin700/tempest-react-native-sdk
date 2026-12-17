import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { createAppErrorTelemetryAdapter } from '../appErrorAdapter';
import { fitAppErrorReport, APP_ERROR_MESSAGE_MAX_LENGTH } from '../appErrorSchema';
import { consoleTelemetryAdapter } from '../consoleAdapter';
import { describeAppError } from '../describeAppError';
import { createPostHogTelemetryAdapter } from '../posthogAdapter';
import { createSentryTelemetryAdapter } from '../sentryAdapter';
import { TelemetryProvider, useTelemetry } from '../TelemetryProvider';
import type { TelemetryAdapter } from '../types';

describe('describeAppError', () => {
  it('orders headline, cause chain and context, and survives cycles', () => {
    const inner = new TypeError('x');
    const outer = new Error('boom', { cause: inner });
    (inner as { cause?: unknown }).cause = outer;
    const { code, message } = describeAppError(outer, { step: 'crop' });
    expect(code).toBe('Error');
    const lines = message.split('\n');
    expect(lines.slice(0, 4)).toEqual([
      'Error: boom',
      'caused by: TypeError: x',
      'caused by: [circular]',
      'context: {"step":"crop"}',
    ]);
  });

  it('describes non-error values', () => {
    expect(describeAppError('plain')).toEqual({ code: 'Error', message: 'plain' });
  });
});

describe('fitAppErrorReport', () => {
  it('truncates the message to the backend limit with the marker', () => {
    const fitted = fitAppErrorReport({ code: 'E', message: 'a'.repeat(5000) });
    expect(fitted.message).toHaveLength(APP_ERROR_MESSAGE_MAX_LENGTH);
    expect(fitted.message.endsWith('…[truncado]')).toBe(true);
  });
});

describe('adapters', () => {
  it('maps the Sentry calls', async () => {
    const sentry = {
      init: jest.fn(),
      setUser: jest.fn(),
      addBreadcrumb: jest.fn(),
      captureException: jest.fn(),
      flush: jest.fn(async () => true),
    };
    const adapter = createSentryTelemetryAdapter({ sentry, initOptions: { dsn: 'x' } });
    adapter.init?.();
    adapter.identify({ id: 'u1', name: 'Ana' });
    adapter.track({ name: 'open', properties: { a: 1 } });
    adapter.captureException('e', { b: 2 });
    await adapter.flush?.();
    expect(sentry.init).toHaveBeenCalledWith({ dsn: 'x' });
    expect(sentry.setUser).toHaveBeenCalledWith({ id: 'u1', username: 'Ana' });
    expect(sentry.addBreadcrumb).toHaveBeenCalledWith({
      category: 'app',
      message: 'open',
      level: 'info',
      data: { a: 1 },
    });
    expect(sentry.captureException).toHaveBeenCalledWith('e', { extra: { b: 2 } });
    expect(sentry.flush).toHaveBeenCalledWith(2000);
  });

  it('maps the PostHog calls and falls back to a $exception event', () => {
    const posthog = { identify: jest.fn(), capture: jest.fn(), reset: jest.fn() };
    const adapter = createPostHogTelemetryAdapter({ posthog });
    adapter.identify({ id: 'u1', email: 'a@b.c' });
    adapter.identify(null);
    adapter.captureException(new Error('bad'), { screen: 'home' });
    expect(posthog.identify).toHaveBeenCalledWith('u1', { email: 'a@b.c' });
    expect(posthog.reset).toHaveBeenCalled();
    expect(posthog.capture).toHaveBeenCalledWith(
      '$exception',
      expect.objectContaining({ $exception_message: 'bad', screen: 'home' })
    );
  });

  it('forwards only exceptions to the app error reporter', async () => {
    const reporter = {
      report: jest.fn(),
      flush: jest.fn(async () => ({ sent: 0, dropped: 0, pending: 0, retryAfterMs: null })),
      pending: jest.fn(() => []),
      clear: jest.fn(),
      dispose: jest.fn(),
    };
    const adapter = createAppErrorTelemetryAdapter({ reporter });
    adapter.track({ name: 'ignored' });
    adapter.captureException('err', { a: 1 });
    await adapter.flush?.();
    expect(reporter.report).toHaveBeenCalledWith('err', { a: 1 });
    expect(reporter.flush).toHaveBeenCalled();
  });

  it('logs through the console adapter', () => {
    const info = jest.spyOn(console, 'info').mockImplementation(() => undefined);
    consoleTelemetryAdapter.track({ name: 'tap', properties: { id: 1 } });
    expect(info).toHaveBeenCalledWith('[telemetry] track', 'tap', { id: 1 });
    info.mockRestore();
  });
});

describe('TelemetryProvider', () => {
  function Probe() {
    const telemetry = useTelemetry();
    telemetry?.track({ name: 'render' });
    return <Text>{telemetry ? 'with adapter' : 'without adapter'}</Text>;
  }

  it('initialises, exposes and flushes the adapter', async () => {
    const adapter: TelemetryAdapter = {
      init: jest.fn(),
      identify: jest.fn(),
      track: jest.fn(),
      captureException: jest.fn(),
      flush: jest.fn(),
    };
    const screen = await render(
      <TelemetryProvider adapter={adapter}>
        <Probe />
      </TelemetryProvider>
    );
    expect(screen.getByText('with adapter')).toBeTruthy();
    expect(adapter.init).toHaveBeenCalledTimes(1);
    expect(adapter.track).toHaveBeenCalledWith({ name: 'render' });
    await screen.unmount();
    expect(adapter.flush).toHaveBeenCalledTimes(1);
  });

  it('returns null without a provider', async () => {
    const screen = await render(<Probe />);
    expect(screen.getByText('without adapter')).toBeTruthy();
  });
});
