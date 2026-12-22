import { act, renderHook } from "@testing-library/react-native";

import type { DateRangePreset } from "../dateRangePresets";
import type { DateRange } from "../rangeSelection";
import { useDateRangeState } from "../useDateRangeState";

type Options = Parameters<typeof useDateRangeState>[0];

async function setup(value: DateRange, overrides: Partial<Options> = {}) {
  const onChange = jest.fn();
  const hook = await renderHook(() =>
    useDateRangeState({
      value,
      onChange,
      months: 1,
      withTime: true,
      ...overrides,
    }),
  );
  return { onChange, hook };
}

describe("useDateRangeState", () => {
  it("swaps the bounds when a time edit puts the start after the end on the same day", async () => {
    const { onChange, hook } = await setup({
      start: new Date(2026, 5, 10, 8, 0),
      end: new Date(2026, 5, 10, 9, 0),
    });

    await act(async () =>
      hook.result.current.changeTime("start", new Date(2026, 5, 10, 18, 0)),
    );

    const [range, detail] = onChange.mock.calls[0];
    expect(range.start).toEqual(new Date(2026, 5, 10, 9, 0));
    expect(range.end).toEqual(new Date(2026, 5, 10, 18, 0));
    expect(detail).toEqual({ preset: null });
  });

  it("keeps an ordered time edit as is", async () => {
    const { onChange, hook } = await setup({
      start: new Date(2026, 5, 10, 8, 0),
      end: new Date(2026, 5, 10, 9, 0),
    });

    await act(async () =>
      hook.result.current.changeTime("end", new Date(2026, 5, 10, 17, 0)),
    );

    expect(onChange.mock.calls[0][0]).toEqual({
      start: new Date(2026, 5, 10, 8, 0),
      end: new Date(2026, 5, 10, 17, 0),
    });
  });

  it("shows the start month when a preset range fits in the visible months", async () => {
    const preset: DateRangePreset = {
      id: "span",
      label: "Span",
      range: () => ({
        start: new Date(2026, 4, 20),
        end: new Date(2026, 5, 10),
      }),
    };
    const { hook } = await setup(
      { start: null, end: null },
      { months: 2, defaultMonth: new Date(2026, 0, 1) },
    );

    await act(async () => hook.result.current.selectPreset(preset));

    expect(hook.result.current.visibleMonth).toEqual(new Date(2026, 4, 1));
    expect(hook.result.current.activePreset).toBe("span");
  });

  it("aligns the last visible month with the end when a preset range is wider than the view", async () => {
    const preset: DateRangePreset = {
      id: "quarter",
      label: "Quarter",
      range: () => ({
        start: new Date(2026, 2, 1),
        end: new Date(2026, 5, 10),
      }),
    };
    const { hook } = await setup(
      { start: null, end: null },
      { months: 2, defaultMonth: new Date(2026, 0, 1) },
    );

    await act(async () => hook.result.current.selectPreset(preset));

    expect(hook.result.current.visibleMonth).toEqual(new Date(2026, 4, 1));
  });
});
