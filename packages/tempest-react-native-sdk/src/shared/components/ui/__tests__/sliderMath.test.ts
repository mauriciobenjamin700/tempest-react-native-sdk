import { nudgeValue, percentOf, roundLike, snapToStep, valueForKey, valueFromRatio } from '../internal/sliderMath';
import { moveThumb, nearestThumb } from '../RangeSlider/rangeMath';

const scale = { min: 0, max: 100, step: 5 };

describe('slider math', () => {
  test('snapToStep rounds to the step from min, clamps and drops float drift', () => {
    expect(snapToStep(12, scale)).toBe(10);
    expect(snapToStep(13, scale)).toBe(15);
    expect(snapToStep(140, scale)).toBe(100);
    expect(snapToStep(0.30000000000000004, { min: 0, max: 1, step: 0.1 })).toBe(0.3);
    expect(snapToStep(9, { min: 0, max: 10, step: 4 })).toBe(8);
    expect(snapToStep(7.3, { min: 0, max: 10, step: 0 })).toBe(7.3);
  });

  test('percentOf and valueFromRatio map between value and track position', () => {
    expect(percentOf(25, 0, 100)).toBe(25);
    expect(percentOf(5, 5, 5)).toBe(0);
    expect(percentOf(-10, 0, 100)).toBe(0);
    expect(valueFromRatio(0.52, scale)).toBe(50);
    expect(valueFromRatio(2, scale)).toBe(100);
  });

  test('valueForKey implements arrows, PageUp/PageDown and Home/End', () => {
    expect(valueForKey('ArrowRight', 50, scale)).toBe(55);
    expect(valueForKey('ArrowUp', 50, scale)).toBe(55);
    expect(valueForKey('ArrowLeft', 50, scale)).toBe(45);
    expect(valueForKey('ArrowDown', 0, scale)).toBe(0);
    expect(valueForKey('PageUp', 50, scale)).toBe(60);
    expect(valueForKey('PageDown', 5, scale)).toBe(0);
    expect(valueForKey('Home', 50, scale)).toBe(0);
    expect(valueForKey('End', 50, scale)).toBe(100);
    expect(valueForKey('End', 20, scale, 0, 40)).toBe(40);
    expect(valueForKey('ArrowRight', 40, scale, 0, 40)).toBe(40);
    expect(valueForKey('a', 50, scale)).toBeNull();
  });

  test('nearestThumb and moveThumb keep the range ordered', () => {
    expect(nearestThumb(10, [20, 80])).toBe('low');
    expect(nearestThumb(70, [20, 80])).toBe('high');
    expect(nearestThumb(60, [50, 50])).toBe('high');
    expect(nearestThumb(40, [50, 50])).toBe('low');
    expect(moveThumb('low', 90, [20, 80])).toEqual([80, 80]);
    expect(moveThumb('high', 10, [20, 80])).toEqual([20, 20]);
  });

  test('snapToStep keeps the decimals of min and never drifts at the end', () => {
    expect(snapToStep(2.3, { min: 0.5, max: 10, step: 1 })).toBe(2.5);
    expect(snapToStep(0.5, { min: 0.5, max: 10, step: 1 })).toBe(0.5);
    expect(snapToStep(1, { min: 0, max: 1, step: 0.4 })).toBe(0.8);
    expect(snapToStep(1, { min: 0, max: 1, step: 0.1 })).toBe(1);
    expect(snapToStep(3e-7, { min: 0, max: 1e-6, step: 1e-7 })).toBe(3e-7);
    expect(snapToStep(5, { min: 10, max: 0, step: 1 })).toBe(10);
  });

  test('End lands on the last step of the scale, or on the other thumb', () => {
    expect(valueForKey('End', 0, { min: 0, max: 10, step: 4 })).toBe(8);
    expect(valueForKey('End', 20, scale, 0, 43)).toBe(43);
  });

  test('a scale without steps still moves by 1% with keys and actions', () => {
    const free = { min: 0, max: 10, step: 0 };
    expect(valueForKey('ArrowRight', 5, free)).toBe(5.1);
    expect(nudgeValue(0.2, 1, free)).toBe(0.3);
    expect(nudgeValue(0, -1, free)).toBe(0);
  });

  test('roundLike follows the most precise reference', () => {
    expect(roundLike(0.1 + 0.2, 0.1, 0.2)).toBe(0.3);
    expect(roundLike(1.25 + 0.5, 1.25, 0.5)).toBe(1.75);
  });
});
