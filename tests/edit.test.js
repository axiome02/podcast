import { describe, expect, it } from 'vitest';
import { createClip, clipDuration } from '../src/audio/clip.js';
import { applyOperation, cut, fade, gain, normalize, removeSilences, renderEdits, trim } from '../src/audio/edit.js';
import { peakLevel } from '../src/audio/analysis.js';
import { constantClip } from './helpers.js';

const ramp = () => createClip(10, [Float32Array.from({ length: 10 }, (_, i) => i / 10)]);

describe('cut', () => {
  it('removes the selected range', () => {
    const result = cut(ramp(), 0.2, 0.5);
    expect(Array.from(result.channels[0])).toEqual([0, 0.1, 0.5, 0.6, 0.7, 0.8, 0.9].map(Math.fround));
  });

  it('does not modify the input clip', () => {
    const clip = ramp();
    cut(clip, 0, 0.5);
    expect(clip.channels[0].length).toBe(10);
  });

  it('handles every channel', () => {
    const clip = createClip(10, [new Float32Array(10).fill(1), new Float32Array(10).fill(-1)]);
    const result = cut(clip, 0, 0.4);
    expect(result.channels.map((c) => c.length)).toEqual([6, 6]);
    expect(result.channels[1][0]).toBe(-1);
  });

  it('ignores empty or reversed ranges', () => {
    const clip = ramp();
    expect(cut(clip, 0.5, 0.5)).toBe(clip);
    expect(cut(clip, 0.6, 0.2)).toBe(clip);
  });
});

describe('trim', () => {
  it('keeps only the selected range', () => {
    expect(Array.from(trim(ramp(), 0.3, 0.6).channels[0])).toEqual([0.3, 0.4, 0.5].map(Math.fround));
  });

  it('clamps ranges outside the clip', () => {
    expect(clipDuration(trim(ramp(), -5, 50))).toBe(1);
  });
});

describe('gain', () => {
  it('applies decibels to a range only', () => {
    const result = gain(constantClip(1, 0.5, 10), 6.0206, 0.5, 1);
    expect(result.channels[0][0]).toBeCloseTo(0.5);
    expect(result.channels[0][9]).toBeCloseTo(1, 3);
  });
});

describe('fade', () => {
  it('fades in from silence', () => {
    const data = fade(constantClip(1, 1, 10), 'in', 0, 1).channels[0];
    expect(data[0]).toBe(0);
    expect(data[5]).toBeCloseTo(0.5);
    expect(data[9]).toBeCloseTo(0.9);
  });

  it('fades out to silence', () => {
    const data = fade(constantClip(1, 1, 10), 'out', 0, 1).channels[0];
    expect(data[0]).toBeCloseTo(0.9);
    expect(data[9]).toBe(0);
  });
});

describe('normalize', () => {
  it('brings the peak to the target level', () => {
    expect(peakLevel(normalize(constantClip(1, 0.25), 0))).toBeCloseTo(1, 4);
    expect(peakLevel(normalize(constantClip(1, 0.25), -6.0206))).toBeCloseTo(0.5, 3);
  });

  it('leaves silent clips untouched', () => {
    const silent = constantClip(1, 0);
    expect(normalize(silent)).toBe(silent);
  });
});

describe('removeSilences', () => {
  it('shortens long pauses to the kept length', () => {
    // 1 s sound, 3 s silence, 1 s sound
    const sr = 1000;
    const data = new Float32Array(5 * sr);
    data.fill(0.5, 0, sr);
    data.fill(0.5, 4 * sr, 5 * sr);
    const result = removeSilences(createClip(sr, [data]), { minSilence: 0.5, keep: 0.4 });
    expect(clipDuration(result)).toBeCloseTo(2.4, 1);
  });

  it('keeps short pauses', () => {
    const sr = 1000;
    const data = new Float32Array(3 * sr).fill(0.5);
    data.fill(0, 1000, 1300); // 0.3 s pause
    const result = removeSilences(createClip(sr, [data]), { minSilence: 0.5, keep: 0.4 });
    expect(clipDuration(result)).toBe(3);
  });
});

describe('operations', () => {
  it('replays a list of operations', () => {
    const result = renderEdits(constantClip(10), [
      { type: 'cut', start: 0, end: 2 },
      { type: 'trim', start: 1, end: 5 },
      { type: 'gain', db: 0 },
    ]);
    expect(clipDuration(result)).toBe(4);
  });

  it('rejects unknown operations', () => {
    expect(() => applyOperation(constantClip(1), { type: 'explode' })).toThrow(/Unknown operation/);
  });
});
