/**
 * Generates a short voice-like demo sound, so anyone can try the app without
 * an audio file. It contains "sentences" separated by pauses, some of them
 * long, to try the "shorten silences" tool.
 */
import { createClip } from './clip.js';

const PHRASES = [
  [0.4, 3.2],
  [3.6, 6.1],
  [8.0, 10.6], // after a long pause
  [11.0, 12.5],
  [14.4, 16.2], // after a long pause
];

export function createDemoClip(sampleRate = 44100) {
  const duration = 17;
  const data = new Float32Array(Math.round(duration * sampleRate));
  let seed = 1;
  const noise = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  };

  for (const [start, end] of PHRASES) {
    const from = Math.round(start * sampleRate);
    const to = Math.round(end * sampleRate);
    let phase = 0;
    for (let i = from; i < to; i++) {
      const time = i / sampleRate;
      const local = time - start;
      const remaining = end - time;
      // Syllables (~4 per second) with soft attack and release.
      const syllable = 0.55 - 0.45 * Math.cos(2 * Math.PI * 4.2 * local);
      const edges = Math.min(1, local / 0.05, remaining / 0.08);
      const pitch = 135 + 25 * Math.sin(2 * Math.PI * 0.6 * time) + 10 * Math.sin(2 * Math.PI * 4.2 * local);
      phase += (2 * Math.PI * pitch) / sampleRate;

      let sample = 0;
      for (let k = 1; k <= 14; k++) {
        const f = k * pitch;
        // Two "formants" give the sound a vowel-like color.
        const formants = 1 + 2.5 * Math.exp(-(((f - 650) / 220) ** 2)) + 1.8 * Math.exp(-(((f - 1250) / 300) ** 2));
        sample += (Math.sin(k * phase) / k ** 1.8) * formants;
      }
      data[i] = (sample * 0.2 + noise() * 0.004) * syllable * edges;
    }
  }
  return createClip(sampleRate, [data]);
}
