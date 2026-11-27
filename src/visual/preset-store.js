/**
 * Saves the user's own styles ("my styles") in the browser and converts styles
 * to/from shareable JSON files.
 */
import { normalizeStyle } from './styles.js';

const PRESETS_KEY = 'wavecast.presets.v1';
const CURRENT_KEY = 'wavecast.currentStyle.v1';

const defaultStorage = () => (typeof localStorage === 'undefined' ? null : localStorage);

function readJSON(storage, key, fallback) {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/** @returns {{id: string, style: object}[]} */
export function loadUserPresets(storage = defaultStorage()) {
  const list = readJSON(storage, PRESETS_KEY, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => p && typeof p.id === 'string')
    .map((p) => ({ id: p.id, style: normalizeStyle(p.style) }));
}

function writePresets(list, storage) {
  // Throws (e.g. QuotaExceededError) so the UI can tell the user.
  storage?.setItem(PRESETS_KEY, JSON.stringify(list));
}

/**
 * Saves a style under `name`. A preset with the same name is replaced.
 * @returns {string} the preset id.
 */
export function saveUserPreset(style, name, storage = defaultStorage()) {
  const list = loadUserPresets(storage);
  const normalized = normalizeStyle({ ...style, name });
  const existing = list.find((p) => p.style.name === normalized.name);
  const id = existing?.id ?? `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const next = existing
    ? list.map((p) => (p.id === id ? { id, style: normalized } : p))
    : [...list, { id, style: normalized }];
  writePresets(next, storage);
  return id;
}

export function deleteUserPreset(id, storage = defaultStorage()) {
  writePresets(
    loadUserPresets(storage).filter((p) => p.id !== id),
    storage,
  );
}

/** Remembers the style currently being edited, so it is restored next visit. */
export function saveCurrentStyle(style, storage = defaultStorage()) {
  try {
    storage?.setItem(CURRENT_KEY, JSON.stringify(style));
  } catch {
    /* storage full or unavailable: not critical */
  }
}

export function loadCurrentStyle(storage = defaultStorage()) {
  const raw = readJSON(storage, CURRENT_KEY, null);
  return raw ? normalizeStyle(raw) : null;
}

/** Serializes a style for a `.wavecast-style.json` file. */
export function styleToJSON(style) {
  return JSON.stringify({ wavecastStyle: normalizeStyle(style) }, null, 2);
}

/** Parses a style file. Throws if the text is not valid JSON. */
export function styleFromJSON(text) {
  const data = JSON.parse(text);
  return normalizeStyle(data && data.wavecastStyle ? data.wavecastStyle : data);
}
