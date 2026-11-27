import { createClip } from '../src/audio/clip.js';

/** A mono clip of `seconds` filled with a constant value (default 0.5). */
export function constantClip(seconds, value = 0.5, sampleRate = 1000) {
  return createClip(sampleRate, [new Float32Array(Math.round(seconds * sampleRate)).fill(value)]);
}

/** A mono sine wave clip. */
export function sineClip(seconds, frequency, sampleRate = 44100, amplitude = 0.5) {
  const data = new Float32Array(Math.round(seconds * sampleRate));
  for (let i = 0; i < data.length; i++) data[i] = amplitude * Math.sin((2 * Math.PI * frequency * i) / sampleRate);
  return createClip(sampleRate, [data]);
}
