import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';

import { I18nProvider } from '../../i18n/I18nProvider';
import { ThemeModeContext } from '../../../shared/hooks/useTheme';
import { darkTheme, lightTheme } from '../../../styles/theme';
import { createLogBuffer } from '../logBuffer';
import { LogOverlay, LogViewer } from '../LogViewer';

function renderWithTheme(
  mode: 'light' | 'dark',
  element: React.ReactElement
) {
  return render(
    <ThemeModeContext.Provider
      value={{
        mode,
        preference: mode,
        theme: mode === 'dark' ? darkTheme : lightTheme,
        setMode: jest.fn(),
        setPreference: jest.fn(),
        toggleMode: jest.fn(),
        toggleTheme: jest.fn(),
      }}
    >
      {element}
    </ThemeModeContext.Provider>
  );
}

describe('LogViewer', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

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
    expect(screen.getByText('Copied')).toBeTruthy();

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

  it('defaults to English without provider and supports locale, catalog and labels', async () => {
    const buffer = createLogBuffer();

    const defaultScreen = await render(
      <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={jest.fn()} />
    );
    expect(defaultScreen.getByText('Copy')).toBeTruthy();
    expect(defaultScreen.getByText('Clear')).toBeTruthy();
    expect(defaultScreen.getByText('Close')).toBeTruthy();
    expect(defaultScreen.getByPlaceholderText('Filter logs...')).toBeTruthy();
    expect(defaultScreen.getByText('No logs match the current filter.')).toBeTruthy();

    const ptScreen = await render(
      <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={jest.fn()} locale="pt-BR" />
    );
    expect(ptScreen.getByText('Copiar')).toBeTruthy();
    expect(ptScreen.getByText('Limpar')).toBeTruthy();
    expect(ptScreen.getByText('Fechar')).toBeTruthy();
    expect(ptScreen.getByPlaceholderText('Filtrar logs...')).toBeTruthy();
    expect(ptScreen.getByText('Nenhum log corresponde ao filtro atual.')).toBeTruthy();
    await fireEvent.press(ptScreen.getByText('Copiar'));
    expect(ptScreen.getByText('Copiado')).toBeTruthy();

    const providerScreen = await render(
      <I18nProvider
        locale="pt-BR"
        messages={{
          'pt-BR': {
            'tempest.logViewer.copy': 'Copiar tudo',
          },
        }}
      >
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={jest.fn()} />
      </I18nProvider>
    );
    expect(providerScreen.getByText('Copiar tudo')).toBeTruthy();
    expect(providerScreen.getByText('Limpar')).toBeTruthy();

    const overrideScreen = await render(
      <I18nProvider locale="en" messages={{ en: {} }}>
        <LogViewer
          buffer={buffer}
          visible
          onClose={jest.fn()}
          onCopy={jest.fn()}
          locale="pt-BR"
          labels={{
            copy: 'Exportar',
            copied: 'Exportado!',
            clear: 'Esvaziar',
            close: 'Voltar',
            filterPlaceholder: 'Buscar...',
            empty: 'Nada aqui.',
          }}
        />
      </I18nProvider>
    );
    expect(overrideScreen.getByText('Exportar')).toBeTruthy();
    expect(overrideScreen.getByText('Esvaziar')).toBeTruthy();
    expect(overrideScreen.getByText('Voltar')).toBeTruthy();
    expect(overrideScreen.getByPlaceholderText('Buscar...')).toBeTruthy();
    expect(overrideScreen.getByText('Nada aqui.')).toBeTruthy();
    await fireEvent.press(overrideScreen.getByText('Exportar'));
    expect(overrideScreen.getByText('Exportado!')).toBeTruthy();
  });

  it('shows temporary copy confirmation and resets after 2 seconds', async () => {
    jest.useFakeTimers();
    const buffer = createLogBuffer();
    buffer.push({ level: 'info', message: 'hello', timestamp: 1 });
    const onCopy = jest.fn();

    const screen = await render(
      <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={onCopy} />
    );

    await fireEvent.press(screen.getByTestId('log-viewer-copy'));
    expect(screen.getByText('Copied')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(1999);
    });
    expect(screen.getByText('Copied')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByText('Copy')).toBeTruthy();
  });

  it('clears the copy timer on close and unmount', async () => {
    jest.useFakeTimers();
    const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');
    const clearTimeoutSpy = jest.spyOn(globalThis, 'clearTimeout');
    const copyTimers = (): ReturnType<typeof setTimeout>[] =>
      setTimeoutSpy.mock.calls
        .map((call, idx) => (call[1] === 2000 ? setTimeoutSpy.mock.results[idx]?.value : null))
        .filter((id): id is ReturnType<typeof setTimeout> => id !== null);

    try {
      const buffer = createLogBuffer();
      buffer.push({ level: 'info', message: 'hello', timestamp: 1 });

      const screen = await render(
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={jest.fn()} />
      );

      await fireEvent.press(screen.getByTestId('log-viewer-copy'));
      expect(screen.getByText('Copied')).toBeTruthy();
      expect(copyTimers()).toHaveLength(1);
      const firstTimerId = copyTimers()[0];

      await screen.rerender(
        <LogViewer buffer={buffer} visible={false} onClose={jest.fn()} onCopy={jest.fn()} />
      );
      expect(clearTimeoutSpy).toHaveBeenCalledWith(firstTimerId);

      await screen.rerender(
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={jest.fn()} />
      );
      expect(screen.getByText('Copy')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('log-viewer-copy'));
      expect(copyTimers()).toHaveLength(2);
      const secondTimerId = copyTimers()[1];
      await screen.unmount();
      expect(clearTimeoutSpy).toHaveBeenCalledWith(secondTimerId);
    } finally {
      setTimeoutSpy.mockRestore();
      clearTimeoutSpy.mockRestore();
    }
  });

  it('does not show copy confirmation when onCopy throws, rejects, or returns false', async () => {
    jest.useFakeTimers();
    const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');
    const copyTimerCount = (): number =>
      setTimeoutSpy.mock.calls.filter((call) => call[1] === 2000).length;

    try {
      const buffer = createLogBuffer();
      buffer.push({ level: 'info', message: 'hello', timestamp: 1 });

      const throwingCopy = jest.fn(() => {
        throw new Error('clipboard denied');
      });
      const screen = await render(
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={throwingCopy} />
      );
      await fireEvent.press(screen.getByTestId('log-viewer-copy'));
      expect(throwingCopy).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Copied')).toBeNull();
      expect(screen.getByText('Copy')).toBeTruthy();
      expect(copyTimerCount()).toBe(0);

      const falseCopy = jest.fn(() => false);
      await screen.rerender(
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={falseCopy} />
      );
      await fireEvent.press(screen.getByTestId('log-viewer-copy'));
      expect(screen.queryByText('Copied')).toBeNull();
      expect(copyTimerCount()).toBe(0);

      const rejectingCopy = jest.fn(() => Promise.reject(new Error('rejected')));
      await screen.rerender(
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={rejectingCopy} />
      );
      await act(async () => {
        await fireEvent.press(screen.getByTestId('log-viewer-copy'));
        await Promise.resolve();
      });
      expect(screen.queryByText('Copied')).toBeNull();
      expect(copyTimerCount()).toBe(0);

      const falsePromiseCopy = jest.fn(() => Promise.resolve(false));
      await screen.rerender(
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={falsePromiseCopy} />
      );
      await act(async () => {
        await fireEvent.press(screen.getByTestId('log-viewer-copy'));
        await Promise.resolve();
      });
      expect(screen.queryByText('Copied')).toBeNull();
      expect(copyTimerCount()).toBe(0);

      let resolveLate!: () => void;
      const lateCopy = jest.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveLate = resolve;
          })
      );
      await screen.rerender(
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={lateCopy} />
      );
      await fireEvent.press(screen.getByTestId('log-viewer-copy'));
      expect(screen.queryByText('Copied')).toBeNull();

      await screen.rerender(
        <LogViewer buffer={buffer} visible={false} onClose={jest.fn()} onCopy={lateCopy} />
      );
      await act(async () => {
        resolveLate();
        await Promise.resolve();
      });
      expect(copyTimerCount()).toBe(0);
    } finally {
      setTimeoutSpy.mockRestore();
    }
  });

  it('resets copied state if a subsequent copy fails and supports async success', async () => {
    jest.useFakeTimers();
    const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');
    const clearTimeoutSpy = jest.spyOn(globalThis, 'clearTimeout');

    try {
      const buffer = createLogBuffer();
      buffer.push({ level: 'info', message: 'hello', timestamp: 1 });

      let shouldFail = false;
      const onCopy = jest.fn(() => {
        if (shouldFail) return Promise.reject(new Error('boom'));
        return Promise.resolve(true);
      });

      const screen = await render(
        <LogViewer buffer={buffer} visible onClose={jest.fn()} onCopy={onCopy} />
      );
      await act(async () => {
        await fireEvent.press(screen.getByTestId('log-viewer-copy'));
        await Promise.resolve();
      });
      expect(screen.getByText('Copied')).toBeTruthy();
      const timerIdx = setTimeoutSpy.mock.calls.findIndex((call) => call[1] === 2000);
      expect(timerIdx).toBeGreaterThanOrEqual(0);
      const timerId = setTimeoutSpy.mock.results[timerIdx]?.value;

      shouldFail = true;
      await act(async () => {
        await fireEvent.press(screen.getByTestId('log-viewer-copy'));
        await Promise.resolve();
      });
      expect(screen.getByText('Copy')).toBeTruthy();
      expect(clearTimeoutSpy).toHaveBeenCalledWith(timerId);
    } finally {
      setTimeoutSpy.mockRestore();
      clearTimeoutSpy.mockRestore();
    }
  });

  it('collapses long spaced and unbroken messages to 3 lines and expands them without context', async () => {
    const buffer = createLogBuffer();
    const spaced = 'word '.repeat(100).trim();
    const unbroken = 'x'.repeat(500);
    buffer.push({ level: 'info', message: 'short', timestamp: 1 });
    buffer.push({ level: 'info', message: spaced, timestamp: 2 });
    buffer.push({ level: 'warn', message: unbroken, timestamp: 3 });

    const screen = await render(
      <LogViewer buffer={buffer} visible onClose={jest.fn()} />
    );

    const shortRow = screen.getByTestId('log-row-1');
    expect(shortRow.props.accessibilityRole).toBe('text');
    expect(shortRow.props.accessibilityState?.disabled).toBe(true);

    const spacedRow = screen.getByTestId('log-row-2');
    const spacedText = screen.getByText(spaced);
    expect(spacedRow.props.accessibilityRole).toBe('button');
    expect(spacedRow.props.accessibilityState?.expanded).toBe(false);
    expect(spacedText.props.numberOfLines).toBe(3);
    expect(StyleSheet.flatten(spacedText.props.style)).toMatchObject({
      flexShrink: 1,
      minWidth: 0,
    });

    await fireEvent.press(spacedRow);
    expect(screen.getByTestId('log-row-2').props.accessibilityState?.expanded).toBe(true);
    expect(screen.getByText(spaced).props.numberOfLines).toBeUndefined();

    const unbrokenRow = screen.getByTestId('log-row-3');
    const unbrokenText = screen.getByText(unbroken);
    expect(unbrokenRow.props.accessibilityRole).toBe('button');
    expect(unbrokenRow.props.accessibilityState?.expanded).toBe(false);
    expect(unbrokenText.props.numberOfLines).toBe(3);

    await fireEvent.press(unbrokenRow);
    expect(screen.getByTestId('log-row-3').props.accessibilityState?.expanded).toBe(true);
    expect(screen.getByText(unbroken).props.numberOfLines).toBeUndefined();
    expect(screen.getByTestId('log-row-2').props.accessibilityState?.expanded).toBe(false);

    await fireEvent.press(screen.getByTestId('log-row-3'));
    expect(screen.getByText(unbroken).props.numberOfLines).toBe(3);
  });

  it('uses a conservative 40-char or single-newline threshold for expandability', async () => {
    const buffer = createLogBuffer();
    const len39 = 'a'.repeat(39);
    const len40 = 'b'.repeat(40);
    const len70 = 'c'.repeat(70);
    const oneNewline = 'line one\nline two';

    buffer.push({ level: 'info', message: len39, timestamp: 1 });
    buffer.push({ level: 'info', message: len40, timestamp: 2 });
    buffer.push({ level: 'info', message: len70, timestamp: 3 });
    buffer.push({ level: 'info', message: oneNewline, timestamp: 4 });

    const screen = await render(
      <LogViewer buffer={buffer} visible onClose={jest.fn()} />
    );

    const row39 = screen.getByTestId('log-row-1');
    expect(row39.props.accessibilityRole).toBe('text');
    expect(row39.props.accessibilityState?.disabled).toBe(true);

    for (const [id, message] of [
      [2, len40],
      [3, len70],
      [4, oneNewline],
    ] as const) {
      const row = screen.getByTestId(`log-row-${id}`);
      expect(row.props.accessibilityRole).toBe('button');
      expect(row.props.accessibilityState?.expanded).toBe(false);
      expect(screen.getByText(message).props.numberOfLines).toBe(3);

      await fireEvent.press(row);
      expect(screen.getByTestId(`log-row-${id}`).props.accessibilityState?.expanded).toBe(true);
      expect(screen.getByText(message).props.numberOfLines).toBeUndefined();
    }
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

  it('uses theme tokens and a border in both light and dark themes', async () => {
    const buffer = createLogBuffer();

    const lightScreen = await renderWithTheme('light', <LogOverlay buffer={buffer} />);
    const lightFab = lightScreen.getByTestId('log-overlay-button');
    const lightStyle = StyleSheet.flatten(lightFab.props.style);
    expect(lightStyle.backgroundColor).toBe(lightTheme.colors.neutralSolid);
    expect(lightStyle.borderColor).toBe(lightTheme.colors.textSecondary);
    expect(lightStyle.borderWidth).toBe(1);
    expect(StyleSheet.flatten(lightScreen.getByText('LOG 0').props.style).color).toBe(
      lightTheme.colors.neutralOnSolid
    );

    const darkScreen = await renderWithTheme('dark', <LogOverlay buffer={buffer} />);
    const darkFab = darkScreen.getByTestId('log-overlay-button');
    const darkStyle = StyleSheet.flatten(darkFab.props.style);
    expect(darkStyle.backgroundColor).toBe(darkTheme.colors.neutralSolid);
    expect(darkStyle.backgroundColor).not.toBe('#0F172A');
    expect(darkStyle.backgroundColor).not.toBe(darkTheme.colors.surface);
    expect(darkStyle.borderColor).toBe(darkTheme.colors.textSecondary);
    expect(darkStyle.borderWidth).toBe(1);
    expect(StyleSheet.flatten(darkScreen.getByText('LOG 0').props.style).color).toBe(
      darkTheme.colors.neutralOnSolid
    );

    await act(async () => {
      buffer.push({ level: 'error', message: 'boom', timestamp: 1 });
    });

    const darkErrorStyle = StyleSheet.flatten(
      darkScreen.getByTestId('log-overlay-button').props.style
    );
    expect(darkErrorStyle.backgroundColor).toBe(darkTheme.colors.dangerSolid);
    expect(darkErrorStyle.borderColor).toBe(darkTheme.colors.dangerSolid);
    expect(StyleSheet.flatten(darkScreen.getByText('LOG 1').props.style).color).toBe(
      darkTheme.colors.dangerOnSolid
    );
  });
});
