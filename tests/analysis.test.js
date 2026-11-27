import { describe, expect, it } from 'vitest';
import { createClip, mixdown } from '../src/audio/clip.js';
import { computePeaks, detectSilences, spectrumAt, toDb } from '../src/audio/analysis.js';
import { fft } from '../src/audio/fft.js';
import { sineClip } from './helpers.js';

describe('fft', () => {
  it('finds the frequency of a pure tone', () => {
    const n = 64;
    const re = Float32Array.from({ length: n }, (_, i) => Math.cos((2 * Math.PI * 5 * i) / n));
    const im = new Float32Array(n);
    fft(re, im);
    const magnitudes = Array.from(re, (r, k) => Math.hypot(r, im[k]));
    expect(magnitudes[5]).toBeCloseTo(n / 2, 3);
    expect(magnitudes[4]).toBeLessThan(1e-3);
  });

  it('rejects sizes that are not powers of two', () => {
    expect(() => fft(new Float32Array(10), new Float32Array(10))).toThrow();
  });
});

describe('computePeaks', () => {
  it('returns min/max per bucket', () => {
    const clip = createClip(4, [Float32Array.from([0.1, -0.5, 0.9, -0.2])]);
    expect(Array.from(computePeaks(clip, 2))).toEqual([-0.5, 0.1, -0.2, 0.9].map(Math.fround));
  });
});

describe('detectSilences', () => {
  it('finds silent parts longer than the minimum', () => {
    const sr = 1000;
    const data = new Float32Array(4 * sr).fill(0.3);
    data.fill(0, 1000, 2000); // 1 s silence
    data.fill(0, 3000, 3200); // 0.2 s: too short
    const silences = detectSilences(createClip(sr, [data]), { minSilence: 0.5 });
    expect(silences).toHaveLength(1);
    expect(silences[0].start).toBeCloseTo(1, 1);
    expect(silences[0].end).toBeCloseTo(2, 1);
  });
});

describe('spectrumAt', () => {
  it('lights up the band of a tone and not the others', () => {
    const clip = sineClip(0.5, 1000);
    const bands = spectrumAt(mixdown(clip), clip.sampleRate, 0.25, 32);
    const loudest = bands.indexOf(Math.max(...bands));
    // 1000 Hz on a 60..8000 Hz log scale with 32 bands
    const expected = Math.floor((32 * Math.log(1000 / 60)) / Math.log(8000 / 60));
    expect(Math.abs(loudest - expected)).toBeLessThanOrEqual(1);
    expect(bands[0]).toBeLessThan(0.2);
  });

  it('returns zeros for silence', () => {
    const bands = spectrumAt(new Float32Array(44100), 44100, 0.5, 16);
    expect(Math.max(...bands)).toBe(0);
  });
});

describe('toDb', () => {
  it('converts amplitudes to decibels', () => {
    expect(toDb(1)).toBe(0);
    expect(toDb(0.5)).toBeCloseTo(-6.02, 2);
  });
});
