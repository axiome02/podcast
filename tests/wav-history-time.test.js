import { describe, expect, it } from 'vitest';
import { createClip } from '../src/audio/clip.js';
import { encodeWav } from '../src/audio/wav.js';
import { EditHistory } from '../src/audio/history.js';
import { formatTime, parseTime } from '../src/ui/time.js';

describe('encodeWav', () => {
  it('writes a valid 16-bit PCM header and samples', () => {
    const clip = createClip(8000, [Float32Array.from([0, 1, -1]), Float32Array.from([0.5, 0, 2])]);
    const view = new DataView(encodeWav(clip));
    const text = (offset) => String.fromCharCode(...new Uint8Array(view.buffer, offset, 4));
    expect(text(0)).toBe('RIFF');
    expect(text(8)).toBe('WAVE');
    expect(view.getUint16(22, true)).toBe(2); // channels
    expect(view.getUint32(24, true)).toBe(8000); // sample rate
    expect(view.getUint32(40, true)).toBe(3 * 2 * 2); // data size
    expect(view.getInt16(44 + 2, true)).toBe(16383); // ch2, sample 0 = 0.5
    expect(view.getInt16(44 + 4, true)).toBe(32767); // ch1, sample 1 = 1
    expect(view.getInt16(44 + 8, true)).toBe(-32768); // ch1, sample 2 = -1
    expect(view.getInt16(44 + 10, true)).toBe(32767); // clipped
  });
});

describe('EditHistory', () => {
  it('undoes and redoes operations', () => {
    const history = new EditHistory();
    history.push({ type: 'a' });
    history.push({ type: 'b' });
    expect(history.undo()).toBe(true);
    expect(history.operations).toEqual([{ type: 'a' }]);
    expect(history.redo()).toEqual({ type: 'b' });
    expect(history.canRedo).toBe(false);
  });

  it('clears the redo stack on a new edit', () => {
    const history = new EditHistory();
    history.push({ type: 'a' });
    history.undo();
    history.push({ type: 'c' });
    expect(history.canRedo).toBe(false);
    expect(history.redo()).toBeNull();
  });
});

describe('time helpers', () => {
  it('formats times', () => {
    expect(formatTime(0)).toBe('0:00.0');
    expect(formatTime(65.25)).toBe('1:05.2');
    expect(formatTime(3725, { decimals: 0 })).toBe('1:02:05');
  });

  it('parses times', () => {
    expect(parseTime('1:05.5')).toBe(65.5);
    expect(parseTime('42')).toBe(42);
    expect(parseTime('1,5')).toBe(1.5);
    expect(parseTime('1:00:00')).toBe(3600);
    expect(parseTime('abc')).toBeNull();
    expect(parseTime('-3')).toBeNull();
  });

  it('round-trips', () => {
    expect(parseTime(formatTime(123.4))).toBeCloseTo(123.4);
  });
});
