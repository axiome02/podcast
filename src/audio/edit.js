/**
 * Audio editing operations.
 *
 * Every function is pure: it takes a clip and returns a NEW clip, never
 * modifying its input. Times are in seconds.
 *
 * Edits are described as small "operation" objects, for example
 *   { type: 'cut', start: 12.5, end: 14 }
 * so the full edit history is just a list of operations that can be replayed
 * on the original audio (this is how undo/redo works, see history.js).
 */
import { createClip, clipDuration, timeToIndex } from './clip.js';
import { detectSilences, peakLevel } from './analysis.js';

const mapChannels = (clip, fn) => createClip(clip.sampleRate, clip.channels.map(fn));

/** Removes the audio between `start` and `end`. */
export function cut(clip, start, end) {
  const a = timeToIndex(clip, start);
  const b = timeToIndex(clip, end);
  if (b <= a) return clip;
  return mapChannels(clip, (channel) => {
    const out = new Float32Array(channel.length - (b - a));
    out.set(channel.subarray(0, a), 0);
    out.set(channel.subarray(b), a);
    return out;
  });
}

/** Keeps only the audio between `start` and `end`. */
export function trim(clip, start, end) {
  const a = timeToIndex(clip, start);
  const b = timeToIndex(clip, end);
  if (b <= a) return clip;
  return mapChannels(clip, (channel) => channel.slice(a, b));
}

/** Changes the volume (in decibels, e.g. +3 or -6) between `start` and `end`. */
export function gain(clip, db, start = 0, end = Infinity) {
  const a = timeToIndex(clip, start);
  const b = timeToIndex(clip, end);
  const factor = 10 ** (db / 20);
  return mapChannels(clip, (channel) => {
    const out = channel.slice();
    for (let i = a; i < b; i++) out[i] *= factor;
    return out;
  });
}

/** Fades the volume in (from silence) or out (to silence) between `start` and `end`. */
export function fade(clip, direction, start, end) {
  const a = timeToIndex(clip, start);
  const b = timeToIndex(clip, end);
  const n = b - a;
  if (n <= 0) return clip;
  return mapChannels(clip, (channel) => {
    const out = channel.slice();
    for (let i = 0; i < n; i++) {
      const g = direction === 'in' ? i / n : 1 - (i + 1) / n;
      out[a + i] *= g;
    }
    return out;
  });
}

/** Makes the loudest peak reach `targetDb` (default -1 dB, just below the maximum). */
export function normalize(clip, targetDb = -1) {
  const peak = peakLevel(clip);
  if (peak === 0) return clip;
  const target = 10 ** (targetDb / 20);
  return gain(clip, 20 * Math.log10(target / peak));
}

/**
 * Shortens long pauses: every silence longer than `minSilence` is reduced to
 * `keep` seconds. Perfect for removing "dead air" in conversations.
 */
export function removeSilences(clip, { thresholdDb = -45, minSilence = 0.8, keep = 0.4 } = {}) {
  const silences = detectSilences(clip, { thresholdDb, minSilence: Math.max(minSilence, keep) });
  let result = clip;
  // Cut from the end so earlier timestamps stay valid.
  for (let i = silences.length - 1; i >= 0; i--) {
    const { start, end } = silences[i];
    const removeStart = start + keep / 2;
    const removeEnd = end - keep / 2;
    if (removeEnd > removeStart) result = cut(result, removeStart, removeEnd);
  }
  return result;
}

/** Applies one operation object to a clip. */
export function applyOperation(clip, op) {
  switch (op.type) {
    case 'cut':
      return cut(clip, op.start, op.end);
    case 'trim':
      return trim(clip, op.start, op.end);
    case 'gain':
      return gain(clip, op.db, op.start ?? 0, op.end ?? clipDuration(clip));
    case 'fadeIn':
      return fade(clip, 'in', op.start, op.end);
    case 'fadeOut':
      return fade(clip, 'out', op.start, op.end);
    case 'normalize':
      return normalize(clip, op.targetDb);
    case 'removeSilences':
      return removeSilences(clip, op);
    default:
      throw new Error(`Unknown operation: ${op.type}`);
  }
}

/** Replays a list of operations on the original clip. */
export function renderEdits(original, operations) {
  return operations.reduce(applyOperation, original);
}
