/**
 * Read-only analysis of clips: waveform peaks (for the editor), silence
 * detection (for "shorten silences") and a frequency spectrum (for visuals).
 */
import { clipLength, mixdown, timeToIndex } from './clip.js';
import { fft } from './fft.js';

/**
 * Min/max pairs used to draw a waveform overview.
 * @returns {Float32Array} `[min0, max0, min1, max1, ...]`, `buckets * 2` values.
 */
export function computePeaks(clip, buckets) {
  const peaks = new Float32Array(buckets * 2);
  const length = clipLength(clip);
  if (length === 0 || buckets <= 0) return peaks;
  const step = length / buckets;
  for (let b = 0; b < buckets; b++) {
    const start = Math.floor(b * step);
    const end = Math.max(start + 1, Math.min(length, Math.floor((b + 1) * step)));
    let min = 0;
    let max = 0;
    for (const channel of clip.channels) {
      for (let i = start; i < end; i++) {
        const v = channel[i];
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    peaks[b * 2] = min;
    peaks[b * 2 + 1] = max;
  }
  return peaks;
}

/** Highest absolute sample value in the clip (0..1 for normal audio). */
export function peakLevel(clip) {
  let peak = 0;
  for (const channel of clip.channels) {
    for (let i = 0; i < channel.length; i++) {
      const v = Math.abs(channel[i]);
      if (v > peak) peak = v;
    }
  }
  return peak;
}

/** Converts a linear amplitude to decibels (0 dB = full scale). */
export const toDb = (amplitude) => 20 * Math.log10(Math.max(amplitude, 1e-10));

/**
 * Finds the silent parts of a clip.
 * @param {object} [options]
 * @param {number} [options.thresholdDb=-45] Below this loudness, audio counts as silence.
 * @param {number} [options.minSilence=0.6] Only report silences at least this long (seconds).
 * @param {number} [options.windowMs=20] Analysis window size.
 * @returns {{start: number, end: number}[]} Silences in seconds.
 */
export function detectSilences(clip, { thresholdDb = -45, minSilence = 0.6, windowMs = 20 } = {}) {
  const mono = mixdown(clip);
  const window = Math.max(1, Math.round((clip.sampleRate * windowMs) / 1000));
  const silences = [];
  let silenceStart = -1;

  const close = (endIndex) => {
    if (silenceStart < 0) return;
    const start = silenceStart / clip.sampleRate;
    const end = endIndex / clip.sampleRate;
    if (end - start >= minSilence) silences.push({ start, end });
    silenceStart = -1;
  };

  for (let i = 0; i < mono.length; i += window) {
    const end = Math.min(mono.length, i + window);
    let sum = 0;
    for (let j = i; j < end; j++) sum += mono[j] * mono[j];
    const rms = Math.sqrt(sum / (end - i));
    if (toDb(rms) < thresholdDb) {
      if (silenceStart < 0) silenceStart = i;
    } else {
      close(i);
    }
  }
  close(mono.length);
  return silences;
}

/** Frequency range shown by the visualizer (where voices live). */
const MIN_FREQ = 60;
const MAX_FREQ = 8000;
/** Compensates for the natural energy drop of voice in high frequencies (dB per octave). */
const TILT_DB_PER_OCTAVE = 3;
/** Loudness range mapped to 0..1 bar heights. */
const FLOOR_DB = -72;
const CEIL_DB = -12;

const hannCache = new Map();
function hann(size) {
  if (!hannCache.has(size)) {
    const w = new Float32Array(size);
    for (let i = 0; i < size; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
    hannCache.set(size, w);
  }
  return hannCache.get(size);
}

/**
 * Loudness of `bands` logarithmic frequency bands around `time`.
 * @param {Float32Array} mono  Mono samples (see `mixdown`).
 * @returns {Float32Array} One value per band, between 0 and 1.
 */
export function spectrumAt(mono, sampleRate, time, bands, fftSize = 2048) {
  const re = new Float32Array(fftSize);
  const im = new Float32Array(fftSize);
  const window = hann(fftSize);
  const start = Math.round(time * sampleRate) - fftSize / 2;
  for (let i = 0; i < fftSize; i++) {
    const index = start + i;
    if (index >= 0 && index < mono.length) re[i] = mono[index] * window[i];
  }
  fft(re, im);

  const maxFreq = Math.min(MAX_FREQ, sampleRate / 2);
  const ratio = maxFreq / MIN_FREQ;
  const fullScale = fftSize / 4; // magnitude of a full-scale sine after a Hann window
  const result = new Float32Array(bands);

  for (let b = 0; b < bands; b++) {
    const f0 = MIN_FREQ * ratio ** (b / bands);
    const f1 = MIN_FREQ * ratio ** ((b + 1) / bands);
    const k0 = Math.floor((f0 / sampleRate) * fftSize);
    const k1 = Math.max(k0 + 1, Math.ceil((f1 / sampleRate) * fftSize));
    let peak = 0;
    for (let k = k0; k < k1 && k < fftSize / 2; k++) {
      const magnitude = Math.hypot(re[k], im[k]);
      if (magnitude > peak) peak = magnitude;
    }
    const centerFreq = Math.sqrt(f0 * f1);
    const db = toDb(peak / fullScale) + TILT_DB_PER_OCTAVE * Math.log2(centerFreq / MIN_FREQ);
    result[b] = Math.min(1, Math.max(0, (db - FLOOR_DB) / (CEIL_DB - FLOOR_DB)));
  }
  return result;
}

/** RMS loudness around `time`, scaled to roughly 0..1. */
export function levelAt(clip, time, windowSeconds = 0.05) {
  const mono = mixdown(clip);
  const center = timeToIndex(clip, time);
  const half = Math.round((windowSeconds * clip.sampleRate) / 2);
  const start = Math.max(0, center - half);
  const end = Math.min(mono.length, center + half);
  if (end <= start) return 0;
  let sum = 0;
  for (let i = start; i < end; i++) sum += mono[i] * mono[i];
  return Math.min(1, Math.sqrt(sum / (end - start)) * 3);
}
