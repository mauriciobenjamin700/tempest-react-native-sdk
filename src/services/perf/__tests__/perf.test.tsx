import { act, render } from '@testing-library/react-native';
import { AppState, type AppStateStatus, Text } from 'react-native';

import { formatDurationMs } from '../format';
import { createLongFrameRecorder } from '../longFrames';
import { createPerfMonitor } from '../monitor';
import { createInferenceProfiler } from '../profiler';
import { perfReportToEvent } from '../toEvent';
import { usePerfMonitor } from '../usePerfMonitor';
import type { PerfMonitor } from '../monitorTypes';

describe('formatDurationMs', () => {
  it('formats sub-millisecond, millisecond and second ranges', () => {
    expect(formatDurationMs(0.04)).toBe('<1 ms');
    expect(formatDurationMs(142.6)).toBe('143 ms');
    expect(formatDurationMs(4321)).toBe('4.32 s');
    expect(formatDurationMs(Number.NaN)).toBe('—');
  });
});

describe('createInferenceProfiler', () => {
  it('records stages and accumulates marks', async () => {
    const profiler = createInferenceProfiler();
    const value = await profiler.stage('load', async () => 42);
    expect(profiler.stageSync('parse', () => 'ok')).toBe('ok');
    profiler.mark('forward', 10);
    profiler.mark('forward', 5);
    const report = await profiler.report({
      models: [{ name: 'm', cacheName: 'c', url: '/m.onnx' }],
    });
    expect(value).toBe(42);
    expect(Object.keys(report.timings)).toEqual(['load', 'parse', 'forward']);
    expect(report.timings.forward).toBe(15);
    expect(report.models).toEqual([{ name: 'm', bytes: null }]);
  });
});

describe('createLongFrameRecorder (frame-gap sampler)', () => {
  it('counts gaps of 50 ms or more between animation frames', () => {
    let now = 0;
    const callbacks: FrameRequestCallback[] = [];
    const originalNow = performance.now;
    performance.now = () => now;
    const rafSpy = jest
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback: FrameRequestCallback) => callbacks.push(callback));
    const cancelSpy = jest
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => undefined);
    const recorder = createLongFrameRecorder(10);
    const step = (to: number) => {
      now = to;
      callbacks.shift()?.(now);
    };
    step(16);
    step(116);
    step(132);
    expect(recorder.source).toBe('animation-frame');
    expect(recorder.costBetween(0, 200)).toEqual({ ms: 100, count: 1 });
    expect(recorder.costBetween(0, 66)).toEqual({ ms: 50, count: 1 });
    recorder.stop();
    expect(cancelSpy).toHaveBeenCalled();
    performance.now = originalNow;
    rafSpy.mockRestore();
    cancelSpy.mockRestore();
  });
});

describe('createLongFrameRecorder across app backgrounding', () => {
  it('drops the gap that spans an AppState change', () => {
    let now = 0;
    const callbacks: FrameRequestCallback[] = [];
    const appStateHandlers: ((state: AppStateStatus) => void)[] = [];
    const remove = jest.fn();
    const originalNow = performance.now;
    performance.now = () => now;
    const rafSpy = jest
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback: FrameRequestCallback) => callbacks.push(callback));
    const cancelSpy = jest
      .spyOn(globalThis, 'cancelAnimationFrame')
      .mockImplementation(() => undefined);
    const appStateSpy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, handler) => {
        appStateHandlers.push(handler as (state: AppStateStatus) => void);
        return { remove };
      });
    const recorder = createLongFrameRecorder(10);
    const step = (to: number) => {
      now = to;
      callbacks.shift()?.(now);
    };
    step(16);
    appStateHandlers.forEach((handler) => handler('background'));
    now = 5000;
    appStateHandlers.forEach((handler) => handler('active'));
    step(5016);
    step(5032);
    expect(recorder.costBetween(0, 6000)).toEqual({ ms: 0, count: 0 });
    step(5132);
    expect(recorder.costBetween(0, 6000)).toEqual({ ms: 100, count: 1 });
    recorder.stop();
    expect(remove).toHaveBeenCalled();
    performance.now = originalNow;
    rafSpy.mockRestore();
    cancelSpy.mockRestore();
    appStateSpy.mockRestore();
  });
});

describe('createLongFrameRecorder when AppState events arrive late', () => {
  it('drops a gap seen while not active or longer than a plausible stall', () => {
    let now = 0;
    const callbacks: FrameRequestCallback[] = [];
    const originalNow = performance.now;
    performance.now = () => now;
    const rafSpy = jest
      .spyOn(globalThis, 'requestAnimationFrame')
      .mockImplementation((callback: FrameRequestCallback) => callbacks.push(callback));
    const cancelSpy = jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);
    const appStateSpy = jest.spyOn(AppState, 'addEventListener').mockImplementation(() => ({ remove: jest.fn() }));
    const original = Object.getOwnPropertyDescriptor(AppState, 'currentState');
    const setState = (value: string) =>
      Object.defineProperty(AppState, 'currentState', { value, configurable: true, writable: true });
    setState('active');
    const recorder = createLongFrameRecorder(10);
    const step = (to: number) => {
      now = to;
      callbacks.shift()?.(now);
    };
    step(16);
    step(60_016);
    expect(recorder.costBetween(0, 70_000)).toEqual({ ms: 0, count: 0 });
    setState('background');
    step(60_216);
    expect(recorder.costBetween(0, 70_000)).toEqual({ ms: 0, count: 0 });
    setState('active');
    step(60_316);
    expect(recorder.costBetween(0, 70_000)).toEqual({ ms: 100, count: 1 });
    recorder.stop();
    if (original) Object.defineProperty(AppState, 'currentState', original);
    performance.now = originalNow;
    rafSpy.mockRestore();
    cancelSpy.mockRestore();
    appStateSpy.mockRestore();
  });
});

describe('createPerfMonitor', () => {
  it('reports nested spans, failures and flattens them into an event', async () => {
    const onReport = jest.fn();
    const monitor = createPerfMonitor({ onReport, devtools: false });
    const trace = monitor.trace('checkout');
    await trace.span('pay', async (step) => {
      await step.span('charge', async () => 'ok');
    });
    await expect(
      trace.span('notify', async () => {
        throw new Error('down');
      })
    ).rejects.toThrow('down');
    trace.mark('server', 20);
    const report = await trace.end();
    monitor.stop();
    expect(report.spans.map((span) => span.path)).toEqual([
      'pay',
      'pay/charge',
      'notify',
      'server',
    ]);
    expect(report.failed).toBe(true);
    expect(report.battery).toEqual({ start: null, end: null });
    expect(onReport).toHaveBeenCalledWith(report);
    expect(monitor.getSnapshot().reports[0]).toBe(report);
    const event = perfReportToEvent(report);
    expect(event.name).toBe('perf.interaction');
    expect(event.properties).toMatchObject({
      interaction: 'checkout',
      failed: true,
      'span.server.ms': 20,
    });
  });

  it('re-renders subscribers through usePerfMonitor', async () => {
    const monitor: PerfMonitor = createPerfMonitor({ devtools: false });
    function Count() {
      const snapshot = usePerfMonitor(monitor);
      return <Text>{`reports: ${snapshot.reports.length}`}</Text>;
    }
    const screen = await render(<Count />);
    expect(screen.getByText('reports: 0')).toBeTruthy();
    await act(async () => {
      await monitor.trace('tap').end();
    });
    expect(screen.getByText('reports: 1')).toBeTruthy();
    monitor.stop();
  });
});
