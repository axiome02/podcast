/** Encodes a clip as a 16-bit PCM WAV file. */
import { clipLength } from './clip.js';

/** @returns {ArrayBuffer} */
export function encodeWav(clip) {
  const channelCount = clip.channels.length;
  const length = clipLength(clip);
  const blockAlign = channelCount * 2;
  const dataSize = length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channelCount, true);
  view.setUint32(24, clip.sampleRate, true);
  view.setUint32(28, clip.sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const samples = new Int16Array(buffer, 44, length * channelCount);
  let o = 0;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < channelCount; c++) {
      const s = Math.max(-1, Math.min(1, clip.channels[c][i]));
      samples[o++] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
  }
  return buffer;
}
