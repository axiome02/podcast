import { describe, expect, it } from 'vitest';
import { BUILTIN_STYLES, DEFAULT_STYLE, getPath, normalizeStyle, setPath } from '../src/visual/styles.js';
import {
  deleteUserPreset,
  loadCurrentStyle,
  loadUserPresets,
  saveCurrentStyle,
  saveUserPreset,
  styleFromJSON,
  styleToJSON,
} from '../src/visual/preset-store.js';

class MemoryStorage {
  constructor() {
    this.data = new Map();
  }
  getItem(key) {
    return this.data.has(key) ? this.data.get(key) : null;
  }
  setItem(key, value) {
    this.data.set(key, String(value));
  }
}

describe('normalizeStyle', () => {
  it('returns the default style for empty input', () => {
    expect(normalizeStyle(undefined)).toEqual(DEFAULT_STYLE);
    expect(normalizeStyle('nonsense')).toEqual(DEFAULT_STYLE);
  });

  it('keeps every built-in style unchanged', () => {
    for (const style of BUILTIN_STYLES) expect(normalizeStyle(style)).toEqual(style);
  });

  it('repairs invalid values and keeps valid ones', () => {
    const style = normalizeStyle({
      format: 'portrait',
      background: { type: 'plaid', color1: 'red', color2: '#ABCDEF' },
      waveform: { bars: 9999, sensitivity: 'loud' },
      image: { src: 'https://example.com/tracker.png' },
      progress: { show: false },
    });
    expect(style.format).toBe('portrait');
    expect(style.background.type).toBe(DEFAULT_STYLE.background.type);
    expect(style.background.color1).toBe(DEFAULT_STYLE.background.color1);
    expect(style.background.color2).toBe('#abcdef');
    expect(style.waveform.bars).toBe(128);
    expect(style.waveform.sensitivity).toBe(DEFAULT_STYLE.waveform.sensitivity);
    expect(style.image.src).toBeNull();
    expect(style.progress.show).toBe(false);
  });

  it('accepts embedded images', () => {
    const src = 'data:image/png;base64,iVBORw0KGgo=';
    expect(normalizeStyle({ image: { src } }).image.src).toBe(src);
  });
});

describe('paths', () => {
  it('reads and writes nested values without mutating', () => {
    const next = setPath(DEFAULT_STYLE, 'waveform.color', '#000000');
    expect(getPath(next, 'waveform.color')).toBe('#000000');
    expect(DEFAULT_STYLE.waveform.color).toBe('#ffffff');
  });
});

describe('preset store', () => {
  it('saves, replaces by name and deletes presets', () => {
    const storage = new MemoryStorage();
    const id = saveUserPreset(DEFAULT_STYLE, 'My show', storage);
    saveUserPreset({ ...DEFAULT_STYLE, format: 'portrait' }, 'My show', storage);
    const presets = loadUserPresets(storage);
    expect(presets).toHaveLength(1);
    expect(presets[0].id).toBe(id);
    expect(presets[0].style.format).toBe('portrait');
    deleteUserPreset(id, storage);
    expect(loadUserPresets(storage)).toEqual([]);
  });

  it('survives corrupted storage', () => {
    const storage = new MemoryStorage();
    storage.setItem('wavecast.presets.v1', '{oops');
    expect(loadUserPresets(storage)).toEqual([]);
  });

  it('remembers the current style', () => {
    const storage = new MemoryStorage();
    expect(loadCurrentStyle(storage)).toBeNull();
    saveCurrentStyle(BUILTIN_STYLES[2], storage);
    expect(loadCurrentStyle(storage)).toEqual(BUILTIN_STYLES[2]);
  });

  it('round-trips styles through JSON files', () => {
    const style = { ...BUILTIN_STYLES[1], name: 'Shared' };
    expect(styleFromJSON(styleToJSON(style))).toEqual(style);
    expect(() => styleFromJSON('not json')).toThrow();
  });
});
