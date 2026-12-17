import {
  areaPath,
  bands,
  cellValue,
  estimateAxisWidth,
  linearY,
  monotonePath,
  niceTicks,
  pieSlices,
  valueDomain,
} from '../geometry';

describe('chart geometry', () => {
  test('cellValue accepts numbers and numeric strings, rejects the rest', () => {
    expect(cellValue({ a: 3 }, 'a')).toBe(3);
    expect(cellValue({ a: '4.5' }, 'a')).toBe(4.5);
    expect(cellValue({ a: 'x' }, 'a')).toBeNull();
    expect(cellValue({ a: '' }, 'a')).toBeNull();
    expect(cellValue({}, 'a')).toBeNull();
  });

  test('valueDomain includes zero and sums stacked series per sign', () => {
    const data = [
      { m: 'a', x: 10, y: 5 },
      { m: 'b', x: -4, y: 20 },
    ];
    expect(valueDomain(data, ['x', 'y'], false)).toEqual([-4, 20]);
    expect(valueDomain(data, ['x', 'y'], true)).toEqual([-4, 20]);
    expect(valueDomain([{ x: 10, y: 15 }], ['x', 'y'], true)).toEqual([0, 25]);
    expect(valueDomain([], ['x'], false)).toEqual([0, 1]);
  });

  test('niceTicks picks round steps that cover the domain', () => {
    expect(niceTicks(0, 100)).toEqual([0, 25, 50, 75, 100]);
    expect(niceTicks(0, 237)).toEqual([0, 100, 200, 300]);
    expect(niceTicks(-4, 20)).toEqual([-10, 0, 10, 20]);
    expect(niceTicks(3, 3)).toEqual([3]);
  });

  test('linearY puts larger values higher and bands split the width evenly', () => {
    const box = { left: 10, top: 0, width: 100, height: 50 };
    const y = linearY([0, 100], box);
    expect(y(0)).toBe(50);
    expect(y(100)).toBe(0);
    expect(bands(4, box)).toEqual({ width: 25, centers: [22.5, 47.5, 72.5, 97.5] });
  });

  test('monotonePath never overshoots a flat segment and areaPath closes the shape', () => {
    const points = [
      { x: 0, y: 10 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 30, y: 10 },
    ];
    const d = monotonePath(points);
    expect(d.startsWith('M0,10C')).toBe(true);
    expect(d).toContain('20,0C');
    const numbers = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
    expect(monotonePath([])).toBe('');
    expect(monotonePath([{ x: 1, y: 2 }])).toBe('M1,2');
    const area = areaPath(points.slice(0, 2), [{ x: 0, y: 50 }, { x: 10, y: 50 }]);
    expect(area.endsWith('L10,50L0,50Z')).toBe(true);
  });

  test('pieSlices splits the circle by share and skips non-positive values', () => {
    const slices = pieSlices([1, null, 3, -2], 50, 50, 40, 0);
    expect(slices.map((s) => s.index)).toEqual([0, 2]);
    expect(slices[0].end - slices[0].start).toBeCloseTo(Math.PI / 2);
    expect(slices[1].end).toBeCloseTo(Math.PI * 2);
    expect(slices[0].path.startsWith('M50,10A40,40 0 0 1 90,50')).toBe(true);
    expect(pieSlices([0, null], 0, 0, 1, 0)).toEqual([]);
    const full = pieSlices([5], 0, 0, 10, 5);
    expect(full[0].path.match(/A/g)).toHaveLength(4);
  });

  test('estimateAxisWidth grows with the longest label', () => {
    expect(estimateAxisWidth(['0', 'R$ 50.000'])).toBeGreaterThan(estimateAxisWidth(['0', '50']));
  });
});
