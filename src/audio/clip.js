/**
 * A "clip" is the simple, framework-free representation of audio used everywhere
 * in Wavecast:
 *
 *   { sampleRate: 48000, channels: [Float32Array, Float32Array] }
 *
 * Keeping audio as plain arrays (instead of Web Audio `AudioBuffer`s) means the
 * editing and analysis code is pure JavaScript that can be unit-tested in Node.
 */

/**
 * @typedef {Object} Clip
 * @property {number} sampleRate  Samples per second.
 * @property {Float32Array[]} channels  One array of samples (-1..1) per channel.
 */

/** @returns {Clip} */
export function createClip(sampleRate, channels) {
  if (!channels.length) throw new Error('A clip needs at least one channel');
  const length = channels[0].length;
  if (channels.some((c) => c.length !== length)) {
    throw new Error('All channels must have the same length');
  }
  return { sampleRate, channels };
}

/** Number of samples per channel. */
export const clipLength = (clip) => clip.channels[0].length;

/** Duration in seconds. */
export const clipDuration = (clip) => clipLength(clip) / clip.sampleRate;

/** Converts a time in seconds to a sample index, clamped to the clip. */
export function timeToIndex(clip, seconds) {
  const index = Math.round(seconds * clip.sampleRate);
  return Math.max(0, Math.min(clipLength(clip), index));
}

/** Builds a clip from a Web Audio `AudioBuffer` (browser only). */
export function fromAudioBuffer(buffer) {
  const channels = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    channels.push(new Float32Array(buffer.getChannelData(c)));
  }
  return createClip(buffer.sampleRate, channels);
}

/** Builds a Web Audio `AudioBuffer` from a clip so it can be played (browser only). */
export function toAudioBuffer(clip, audioContext) {
  const buffer = audioContext.createBuffer(
    clip.channels.length,
    Math.max(1, clipLength(clip)),
    clip.sampleRate,
  );
  clip.channels.forEach((data, i) => buffer.copyToChannel(data, i));
  return buffer;
}

const monoCache = new WeakMap();

/** Returns a mono version of the clip (average of all channels). Cached. */
export function mixdown(clip) {
  if (clip.channels.length === 1) return clip.channels[0];
  if (monoCache.has(clip)) return monoCache.get(clip);
  const length = clipLength(clip);
  const mono = new Float32Array(length);
  for (const channel of clip.channels) {
    for (let i = 0; i < length; i++) mono[i] += channel[i];
  }
  const n = clip.channels.length;
  for (let i = 0; i < length; i++) mono[i] /= n;
  monoCache.set(clip, mono);
  return mono;
}
