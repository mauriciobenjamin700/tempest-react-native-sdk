import { batchedNms, decodeYolo, nms } from '../detection';
import { BoundingBox } from '../boundingBox';
import { COCO_CLASSES, defaultLabels, resolveLabels } from '../labels';
import { IDENTITY_MEAN, IMAGENET_MEAN, resolveNormalization } from '../normalization';
import { LabelMapError, OrtVisionError } from '../exceptions';
import { softmax, topK } from '../classification';

function channelMajor(anchors: number[][]): Float32Array {
  const channels = anchors[0].length;
  const out = new Float32Array(channels * anchors.length);
  anchors.forEach((values, a) => {
    values.forEach((value, c) => {
      out[c * anchors.length + a] = value;
    });
  });
  return out;
}

describe('vision helpers', () => {
  it('computes softmax and top-k', () => {
    const probs = softmax([1, 3, 2]);
    expect(probs.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);
    const best = topK(probs, 2);
    expect(Array.from(best.indices)).toEqual([1, 2]);
    expect(best.values[0]).toBeGreaterThan(best.values[1]);
  });

  it('suppresses overlapping boxes, per class with batchedNms', () => {
    const boxes = Float32Array.from([0, 0, 10, 10, 1, 1, 11, 11, 50, 50, 60, 60]);
    const scores = Float32Array.from([0.9, 0.8, 0.7]);
    expect(Array.from(nms(boxes, scores, 0.5))).toEqual([0, 2]);
    const classes = Int32Array.from([0, 1, 0]);
    expect(Array.from(batchedNms(boxes, scores, classes, 0.5))).toEqual([0, 1, 2]);
  });

  it('decodes a YOLO head back to original-image pixels', () => {
    const output = channelMajor([
      [20, 20, 10, 10, 0.1, 0.9],
      [21, 21, 10, 10, 0.1, 0.8],
      [80, 80, 10, 10, 0.95, 0.05],
      [50, 50, 10, 10, 0.1, 0.1],
    ]);
    const detections = decodeYolo(output, [1, 6, 4], {
      originalWidth: 200,
      originalHeight: 200,
      padLeft: 0,
      padTop: 0,
      scale: 0.5,
      confThreshold: 0.5,
      iouThreshold: 0.5,
      maxDetections: 10,
    });
    expect(detections.map((d) => d.classId)).toEqual([0, 1]);
    expect(detections[0].confidence).toBeCloseTo(0.95);
    expect(detections[0].bbox.xyxy).toEqual([150, 150, 170, 170]);
  });

  it('exposes bounding box geometry', () => {
    const box = new BoundingBox(10, 20, 30, 60);
    expect(box.area).toBe(800);
    expect(box.xywh).toEqual([20, 40, 20, 40]);
    expect(box.xyxyn([100, 100])).toEqual([0.1, 0.2, 0.3, 0.6]);
  });

  it('resolves labels and rejects bad specs', () => {
    expect(resolveLabels('coco')).toBe(COCO_CLASSES);
    expect(resolveLabels(null, { numClasses: 2 })).toEqual(['class_0', 'class_1']);
    expect(resolveLabels({ 1: 'cat' })).toEqual(['class_0', 'cat']);
    expect(defaultLabels(3)).toBeNull();
    expect(() => resolveLabels('nope')).toThrow(LabelMapError);
    expect(() => resolveLabels(['a'], { numClasses: 2 })).toThrow(OrtVisionError);
  });

  it('picks the normalization from the model metadata', () => {
    expect(resolveNormalization({}).mean).toBe(IMAGENET_MEAN);
    const ultralytics = { author: 'Ultralytics', task: 'classify' };
    expect(resolveNormalization(ultralytics)).toMatchObject({ name: 'ultralytics', mean: IDENTITY_MEAN });
    expect(() => resolveNormalization({}, { normalization: 'imagenet', mean: [0, 0, 0] })).toThrow(
      RangeError
    );
  });
});
