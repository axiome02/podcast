/**
 * Visual styles.
 *
 * A style describes HOW an episode looks (colors, format, visualization, cover
 * image...). It does not contain the episode title: the same style is meant to
 * be reused for every episode of a show. Styles are plain JSON objects, so they
 * can be saved in the browser or shared as `.json` files.
 */

export const STYLE_VERSION = 1;

/** Output sizes in pixels. */
export const FORMATS = {
  square: { width: 1080, height: 1080 }, // Instagram, X, LinkedIn
  portrait: { width: 1080, height: 1920 }, // Stories, Reels, TikTok, Shorts
  landscape: { width: 1920, height: 1080 }, // YouTube
};

export const BACKGROUND_TYPES = ['solid', 'linear', 'radial'];
export const WAVEFORM_TYPES = ['bars', 'mirror', 'line', 'circle'];
export const IMAGE_SHAPES = ['rounded', 'circle', 'square'];

export const FONTS = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"Cascadia Code", Consolas, "Courier New", monospace',
  rounded: '"Trebuchet MS", "Segoe UI", sans-serif',
};

/** The default style. Its shape documents every available setting. */
export const DEFAULT_STYLE = {
  version: STYLE_VERSION,
  name: 'Midnight',
  format: 'square',
  background: { type: 'linear', color1: '#1e1b4b', color2: '#7c3aed', angle: 135 },
  waveform: { type: 'bars', color: '#ffffff', bars: 48, sensitivity: 1, smoothing: 0.6 },
  text: { color: '#ffffff', font: 'sans' },
  image: { src: null, shape: 'rounded' },
  progress: { show: true, color: '#ffffff' },
};

/** Styles shipped with the app. Users can start from one and save their own. */
export const BUILTIN_STYLES = [
  DEFAULT_STYLE,
  {
    ...DEFAULT_STYLE,
    name: 'Paper',
    background: { type: 'solid', color1: '#f5f1e8', color2: '#e7dfcc', angle: 180 },
    waveform: { type: 'line', color: '#1f2937', bars: 64, sensitivity: 1, smoothing: 0.6 },
    text: { color: '#111827', font: 'serif' },
    progress: { show: true, color: '#1f2937' },
  },
  {
    ...DEFAULT_STYLE,
    name: 'Neon',
    background: { type: 'radial', color1: '#0f172a', color2: '#020617', angle: 0 },
    waveform: { type: 'circle', color: '#22d3ee', bars: 72, sensitivity: 1.1, smoothing: 0.55 },
    text: { color: '#e0f2fe', font: 'mono' },
    image: { src: null, shape: 'circle' },
    progress: { show: true, color: '#22d3ee' },
  },
  {
    ...DEFAULT_STYLE,
    name: 'Sunset',
    background: { type: 'linear', color1: '#f97316', color2: '#db2777', angle: 160 },
    waveform: { type: 'mirror', color: '#fff7ed', bars: 40, sensitivity: 1, smoothing: 0.6 },
    text: { color: '#fff7ed', font: 'rounded' },
    progress: { show: false, color: '#fff7ed' },
  },
];

// --- Validation -------------------------------------------------------------
// Imported styles come from files, so every field is checked and missing or
// invalid values fall back to the defaults.

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
const color = (value, fallback) =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;
const number = (value, min, max, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const imageSource = (value) =>
  typeof value === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,/.test(value) ? value : null;

/** Returns a complete, valid style built from any (possibly partial or invalid) input. */
export function normalizeStyle(input) {
  const s = isObject(input) ? input : {};
  const d = DEFAULT_STYLE;
  const bg = isObject(s.background) ? s.background : {};
  const wf = isObject(s.waveform) ? s.waveform : {};
  const tx = isObject(s.text) ? s.text : {};
  const im = isObject(s.image) ? s.image : {};
  const pr = isObject(s.progress) ? s.progress : {};

  return {
    version: STYLE_VERSION,
    name: typeof s.name === 'string' && s.name.trim() ? s.name.trim().slice(0, 60) : d.name,
    format: oneOf(s.format, Object.keys(FORMATS), d.format),
    background: {
      type: oneOf(bg.type, BACKGROUND_TYPES, d.background.type),
      color1: color(bg.color1, d.background.color1),
      color2: color(bg.color2, d.background.color2),
      angle: number(bg.angle, 0, 360, d.background.angle),
    },
    waveform: {
      type: oneOf(wf.type, WAVEFORM_TYPES, d.waveform.type),
      color: color(wf.color, d.waveform.color),
      bars: Math.round(number(wf.bars, 8, 128, d.waveform.bars)),
      sensitivity: number(wf.sensitivity, 0.2, 3, d.waveform.sensitivity),
      smoothing: number(wf.smoothing, 0, 0.95, d.waveform.smoothing),
    },
    text: {
      color: color(tx.color, d.text.color),
      font: oneOf(tx.font, Object.keys(FONTS), d.text.font),
    },
    image: {
      src: imageSource(im.src),
      shape: oneOf(im.shape, IMAGE_SHAPES, d.image.shape),
    },
    progress: {
      show: typeof pr.show === 'boolean' ? pr.show : d.progress.show,
      color: color(pr.color, d.progress.color),
    },
  };
}

/** Reads `style.waveform.color`-like paths. */
export function getPath(object, path) {
  return path.split('.').reduce((o, key) => (o == null ? undefined : o[key]), object);
}

/** Returns a copy of `object` with the value at `path` replaced. */
export function setPath(object, path, value) {
  const [key, ...rest] = path.split('.');
  return {
    ...object,
    [key]: rest.length ? setPath(object[key] ?? {}, rest.join('.'), value) : value,
  };
}
