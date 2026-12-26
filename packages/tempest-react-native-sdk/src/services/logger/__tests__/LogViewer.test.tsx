import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';

import { createLogBuffer } from '../logBuffer';
import { LogOverlay, LogViewer } from '../LogViewer';

describe('LogViewer', () => {
  it('renders live entries, filters by level and search query, and clears', async () => {
    const buffer = createLogBuffer();
    buffer.push({ level: 'debug', message: '[http] GET /items', timestamp: 1000 });
    buffer.push({ level: 'error', message: '[sync] failed', context: { code: 500 }, timestamp: 2000 });

    const onCopy = jest.fn();
    const screen = await render(
      <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={onCopy} />
    );

    expect(screen.getByText('[http] GET /items')).toBeTruthy();
    expect(screen.getByText('[sync] failed')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('log-level-error'));
    expect(screen.queryByText('[http] GET /items')).toBeNull();
    expect(screen.getByText('[sync] failed')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('log-row-2'));
    expect(screen.getByText('{"code":500}')).toBeTruthy();

    await fireEvent.press(screen.getByText('Copy'));
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onCopy.mock.calls[0][0]).toContain('[sync] failed');

    await fireEvent.press(screen.getByTestId('log-level-debug'));
    await fireEvent.changeText(screen.getByTestId('log-viewer-search'), 'items');
    expect(screen.getByText('[http] GET /items')).toBeTruthy();
    expect(screen.queryByText('[sync] failed')).toBeNull();

    await act(async () => {
      buffer.push({ level: 'info', message: '[http] POST /items', timestamp: 3000 });
    });
    expect(screen.getByText('[http] POST /items')).toBeTruthy();

    await fireEvent.press(screen.getByText('Clear'));
    expect(buffer.size).toBe(0);
    expect(screen.getByText('No logs match the current filter.')).toBeTruthy();
  });
});

describe('LogOverlay', () => {
  it('renders nothing when disabled', async () => {
    const buffer = createLogBuffer();
    const screen = await render(<LogOverlay buffer={buffer} enabled={false} />);
    expect(screen.queryByTestId('log-overlay-button')).toBeNull();
  });

  it('shows live count and opens the viewer on press', async () => {
    const buffer = createLogBuffer();
    const screen = await render(<LogOverlay buffer={buffer} />);

    expect(screen.getByText('LOG 0')).toBeTruthy();

    await act(async () => {
      buffer.push({ level: 'error', message: 'boom', timestamp: 1 });
    });
    expect(screen.getByText('LOG 1')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('log-overlay-button'));
    expect(screen.getByTestId('log-viewer')).toBeTruthy();
  });
});
