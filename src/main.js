/**
 * Wavecast — application entry point.
 *
 * This file only wires the user interface to the modules that do the work:
 *   audio/   → decoding, editing, analysis, playback, WAV export
 *   visual/  → styles (presets) and the frame renderer
 *   export/  → video recording
 *   ui/      → the interactive waveform and small helpers
 */
import { clipDuration, fromAudioBuffer } from './audio/clip.js';
import { applyOperation, renderEdits } from './audio/edit.js';
import { EditHistory } from './audio/history.js';
import { Player } from './audio/player.js';
import { encodeWav } from './audio/wav.js';
import { createDemoClip } from './audio/demo.js';
import { BUILTIN_STYLES, DEFAULT_STYLE, FORMATS, getPath, normalizeStyle, setPath } from './visual/styles.js';
import {
  deleteUserPreset,
  loadCurrentStyle,
  loadUserPresets,
  saveCurrentStyle,
  saveUserPreset,
  styleFromJSON,
  styleToJSON,
} from './visual/preset-store.js';
import { FrameSource, drawFrame } from './visual/renderer.js';
import { pickVideoMimeType, recordVideo } from './export/video.js';
import { WaveformEditor } from './ui/waveform-editor.js';
import { formatTime, parseTime } from './ui/time.js';
import { LANGUAGES, getLanguage, setLanguage, t, translatePage } from './i18n.js';

const $ = (id) => document.getElementById(id);

// --- Application state ---------------------------------------------------------

const state = {
  original: null, // the imported audio, never modified
  clip: null, // the edited audio = original + history.operations
  history: new EditHistory(),
  selection: null, // {start, end} in seconds
  fileName: 'episode',
  style: loadCurrentStyle() ?? normalizeStyle(DEFAULT_STYLE),
  presetId: '', // 'builtin:0', 'user:<id>' or '' (unsaved changes)
  episode: { title: '', subtitle: '' },
  image: null, // loaded <img> for style.image.src
  exporting: null, // AbortController while a video is being recorded
  needsRedraw: true,
};

const player = new Player();
let frames = new FrameSource(null);
const preview = $('preview');
const previewCtx = preview.getContext('2d');

const editor = new WaveformEditor($('waveform'), {
  onSeek: (time) => {
    player.seek(time);
    state.needsRedraw = true;
  },
  onSelect: (selection) => setSelection(selection, { fromEditor: true }),
});

// --- Step 1: import ---------------------------------------------------------------

async function loadFile(file) {
  if (!file) return;
  setStatus('import-status', t('step1.loading'));
  try {
    const data = await file.arrayBuffer();
    const buffer = await player.audioContext.decodeAudioData(data);
    setOriginal(fromAudioBuffer(buffer), file.name.replace(/\.[^.]+$/, ''));
    setStatus('import-status', `${file.name} — ${formatTime(buffer.duration)}`);
  } catch (error) {
    console.error(error);
    setStatus('import-status', t('step1.error'), 'error');
  }
}

function setOriginal(clip, name) {
  player.pause();
  player.seek(0);
  state.original = clip;
  state.fileName = name;
  state.history.reset();
  setClip(clip);
  $('step-edit').hidden = false;
  $('step-visual').hidden = false;
}

function setClip(clip) {
  state.clip = clip;
  player.setClip(clip);
  frames = new FrameSource(clip);
  editor.setClip(clip);
  setSelection(null);
  $('total-time').textContent = formatTime(clipDuration(clip));
  $('undo-button').disabled = !state.history.canUndo;
  $('redo-button').disabled = !state.history.canRedo;
  state.needsRedraw = true;
}

const dropzone = $('dropzone');
$('audio-input').addEventListener('change', (e) => loadFile(e.target.files[0]));
dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('over');
});
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('over'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('over');
  loadFile(e.dataTransfer.files[0]);
});
$('demo-button').addEventListener('click', () => {
  setOriginal(createDemoClip(), 'demo');
  setStatus('import-status', `demo — ${formatTime(clipDuration(state.clip))}`);
  if (!state.episode.title) {
    $('episode-title').value = state.episode.title = 'Wavecast demo';
    $('episode-subtitle').value = state.episode.subtitle = 'Episode 1';
  }
});

// --- Step 2: edit -------------------------------------------------------------------

/** Runs a slow task after letting the browser show the "busy" cursor. */
function busy(task) {
  document.body.classList.add('busy');
  setTimeout(() => {
    try {
      task();
    } finally {
      document.body.classList.remove('busy');
    }
  }, 30);
}

function runEdit(operation) {
  if (!state.clip || state.exporting) return;
  busy(() => {
    const before = clipDuration(state.clip);
    state.history.push(operation);
    setClip(applyOperation(state.clip, operation));
    const removed = before - clipDuration(state.clip);
    setStatus('edit-status', removed > 0.05 ? t('step2.removed', { n: removed.toFixed(1) }) : '');
  });
}

function undo() {
  if (!state.history.undo()) return;
  busy(() => setClip(renderEdits(state.original, state.history.operations)));
  setStatus('edit-status', '');
}

function redo() {
  const operation = state.history.redo();
  if (operation) busy(() => setClip(applyOperation(state.clip, operation)));
}

function setSelection(selection, { fromEditor = false } = {}) {
  const valid = selection && selection.end - selection.start >= 0.01;
  state.selection = valid ? selection : null;
  if (!fromEditor) editor.setSelection(state.selection);
  $('no-selection').hidden = Boolean(state.selection);
  $('selection-fields').hidden = !state.selection;
  if (state.selection) {
    $('selection-start').value = formatTime(state.selection.start, { decimals: 2 });
    $('selection-end').value = formatTime(state.selection.end, { decimals: 2 });
  }
  document.querySelectorAll('[data-selection-tool]').forEach((b) => (b.disabled = !state.selection));
}

function onSelectionInput() {
  const start = parseTime($('selection-start').value);
  const end = parseTime($('selection-end').value);
  const duration = clipDuration(state.clip);
  if (start === null || end === null || end <= start) return;
  setSelection({ start: Math.min(start, duration), end: Math.min(end, duration) });
}

function runSelectionTool(tool) {
  const selection = state.selection;
  if (!selection) return;
  const { start, end } = selection;
  if (tool === 'gain') runEdit({ type: 'gain', db: Number($('gain-db').value) || 0, start, end });
  else runEdit({ type: tool, start, end });
}

function togglePlay() {
  if (!state.clip) return;
  player.toggle();
  updatePlayButton();
}

function updatePlayButton() {
  $('play-icon').textContent = player.playing ? '❚❚' : '▶';
  $('play-label').dataset.i18n = player.playing ? 'step2.pause' : 'step2.play';
  $('play-label').textContent = t($('play-label').dataset.i18n);
}

player.onEnded = updatePlayButton;
$('play-button').addEventListener('click', togglePlay);
$('undo-button').addEventListener('click', undo);
$('redo-button').addEventListener('click', redo);
$('selection-start').addEventListener('change', onSelectionInput);
$('selection-end').addEventListener('change', onSelectionInput);
$('clear-selection').addEventListener('click', () => setSelection(null));
$('play-selection').addEventListener('click', () => {
  if (!state.selection) return;
  player.play(state.selection.start, state.selection.end);
  updatePlayButton();
});
document.querySelectorAll('[data-selection-tool]').forEach((button) =>
  button.addEventListener('click', () => runSelectionTool(button.dataset.selectionTool)),
);
$('normalize-button').addEventListener('click', () => runEdit({ type: 'normalize', targetDb: -1 }));
$('silences-button').addEventListener('click', () => {
  const keep = Math.max(0.1, Number($('silence-keep').value) || 0.5);
  const thresholdDb = Number($('silence-threshold').value) || -45;
  runEdit({ type: 'removeSilences', thresholdDb, minSilence: keep, keep });
});
$('export-wav').addEventListener('click', () => {
  if (state.clip) download(new Blob([encodeWav(state.clip)], { type: 'audio/wav' }), `${baseName()}.wav`);
});

document.addEventListener('keydown', (e) => {
  if (!state.clip || state.exporting) return;
  const inField = e.target.closest('input, select, textarea');
  const key = e.key.toLowerCase();
  if (e.code === 'Space' && !inField && !e.target.closest('button')) {
    e.preventDefault();
    togglePlay();
  } else if ((e.ctrlKey || e.metaKey) && key === 'z' && !inField) {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  } else if ((e.ctrlKey || e.metaKey) && key === 'y' && !inField) {
    e.preventDefault();
    redo();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && !inField && state.selection) {
    e.preventDefault();
    runSelectionTool('cut');
  }
});

// --- Step 3: visual style ----------------------------------------------------------

const styleInputs = [...document.querySelectorAll('[data-style]')];

function readInput(input) {
  if (input.type === 'checkbox') return input.checked;
  if (input.type === 'range' || input.type === 'number') return Number(input.value);
  return input.value;
}

/** Copies the style values into the form fields. */
function syncForm() {
  for (const input of styleInputs) {
    const value = getPath(state.style, input.dataset.style);
    if (input.type === 'radio') input.checked = input.value === value;
    else if (input.type === 'checkbox') input.checked = value;
    else input.value = value;
  }
  const bg = state.style.background.type;
  document.querySelectorAll('.needs-gradient').forEach((el) => (el.hidden = bg === 'solid'));
  document.querySelectorAll('.needs-linear').forEach((el) => (el.hidden = bg !== 'linear'));
  $('remove-image').hidden = !state.style.image.src;
}

function updateStyle(next, { presetId = '' } = {}) {
  const previousSrc = state.style.image.src;
  state.style = normalizeStyle(next);
  state.presetId = presetId;
  saveCurrentStyle(state.style);
  if (state.style.image.src !== previousSrc || (state.style.image.src && !state.image)) loadStyleImage();
  syncForm();
  renderPresetOptions();
  state.needsRedraw = true;
}

function loadStyleImage() {
  const src = state.style.image.src;
  state.image = null;
  if (!src) return;
  const img = new Image();
  img.onload = () => {
    if (state.style.image.src === src) {
      state.image = img;
      state.needsRedraw = true;
    }
  };
  img.src = src;
}

for (const input of styleInputs) {
  input.addEventListener('input', () => {
    if (input.type === 'radio' && !input.checked) return;
    updateStyle(setPath(state.style, input.dataset.style, readInput(input)));
  });
}

$('episode-title').addEventListener('input', (e) => {
  state.episode.title = e.target.value;
  state.needsRedraw = true;
});
$('episode-subtitle').addEventListener('input', (e) => {
  state.episode.subtitle = e.target.value;
  state.needsRedraw = true;
});

// Cover image: resized and stored inside the style, so the style file is self-contained.
$('image-input').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const bitmap = await createImageBitmap(file);
  const maxSide = 900;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const src = file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.88);
  updateStyle(setPath(state.style, 'image.src', src));
});
$('remove-image').addEventListener('click', () => updateStyle(setPath(state.style, 'image.src', null)));

// Presets ("styles"): built-in ones + the user's saved ones.
const presetSelect = $('preset-select');

function renderPresetOptions() {
  const userPresets = loadUserPresets();
  presetSelect.innerHTML = '';
  presetSelect.append(new Option('—', ''));
  const builtin = document.createElement('optgroup');
  builtin.label = t('step3.builtin');
  BUILTIN_STYLES.forEach((style, i) => builtin.append(new Option(style.name, `builtin:${i}`)));
  presetSelect.append(builtin);
  if (userPresets.length) {
    const mine = document.createElement('optgroup');
    mine.label = t('step3.mine');
    userPresets.forEach(({ id, style }) => mine.append(new Option(style.name, `user:${id}`)));
    presetSelect.append(mine);
  }
  presetSelect.value = state.presetId;
  $('delete-preset').disabled = !state.presetId.startsWith('user:');
}

function findPreset(presetId) {
  if (presetId.startsWith('builtin:')) return BUILTIN_STYLES[Number(presetId.slice(8))];
  if (presetId.startsWith('user:')) return loadUserPresets().find((p) => p.id === presetId.slice(5))?.style;
  return null;
}

presetSelect.addEventListener('change', () => {
  const preset = findPreset(presetSelect.value);
  if (!preset) return;
  // Keep the current cover image when the chosen style has none.
  const image = preset.image.src ? preset.image : { ...preset.image, src: state.style.image.src };
  updateStyle({ ...preset, image }, { presetId: presetSelect.value });
});

$('save-preset').addEventListener('click', () => {
  const name = prompt(t('step3.saveName'), state.style.name);
  if (!name || !name.trim()) return;
  try {
    const id = saveUserPreset(state.style, name);
    updateStyle({ ...state.style, name }, { presetId: `user:${id}` });
    setStatus('export-status', t('step3.saved', { name: name.trim() }));
  } catch (error) {
    console.error(error);
    alert(t('step3.storageError'));
  }
});

$('delete-preset').addEventListener('click', () => {
  if (!state.presetId.startsWith('user:')) return;
  deleteUserPreset(state.presetId.slice(5));
  state.presetId = '';
  renderPresetOptions();
});

$('export-style').addEventListener('click', () => {
  const blob = new Blob([styleToJSON(state.style)], { type: 'application/json' });
  download(blob, `${slugify(state.style.name) || 'style'}.wavecast-style.json`);
});

$('import-style').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const style = styleFromJSON(await file.text());
    let presetId = '';
    try {
      presetId = `user:${saveUserPreset(style, style.name)}`;
    } catch {
      /* storage full: the style is still applied */
    }
    updateStyle(style, { presetId });
  } catch {
    alert(t('step3.importError'));
  }
});

// --- Rendering ----------------------------------------------------------------------

function sizeCanvas() {
  const { width, height } = FORMATS[state.style.format];
  if (preview.width !== width || preview.height !== height) {
    preview.width = width;
    preview.height = height;
  }
  // Fit the preview in the column and in 70% of the screen height.
  const frame = preview.parentElement;
  frame.style.aspectRatio = `${width} / ${height}`;
  frame.style.width = `min(100%, calc(70vh * ${width / height}))`;
}

function renderFrame(time, source) {
  sizeCanvas();
  const duration = state.clip ? clipDuration(state.clip) : 0;
  drawFrame(previewCtx, {
    style: state.style,
    episode: state.episode,
    image: state.image,
    bars: source.barsAt(time, state.style.waveform.bars, state.style.waveform.smoothing),
    progress: duration ? time / duration : 0,
  });
}

function animationLoop() {
  if (state.clip && (player.playing || state.needsRedraw)) {
    const time = player.currentTime;
    editor.setTime(time);
    $('current-time').textContent = formatTime(time);
    if (!state.exporting) {
      if (!player.playing) frames.reset(); // paused: show the exact frame, no smoothing
      renderFrame(time, frames);
    }
    state.needsRedraw = false;
  }
  requestAnimationFrame(animationLoop);
}

// --- Step 4: export ----------------------------------------------------------------

$('export-png').addEventListener('click', () => {
  if (!state.clip) return;
  renderFrame(player.currentTime, frames);
  preview.toBlob((blob) => download(blob, `${baseName()}.png`), 'image/png');
});

$('export-video').addEventListener('click', async () => {
  if (!state.clip || state.exporting) return;
  if (!pickVideoMimeType()) {
    setStatus('export-status', t('step4.unsupported'), 'error');
    return;
  }
  player.pause();
  updatePlayButton();
  const controller = new AbortController();
  state.exporting = controller;
  setExportingUI(true);
  const exportFrames = new FrameSource(state.clip);
  try {
    const { blob, extension } = await recordVideo({
      clip: state.clip,
      canvas: preview,
      signal: controller.signal,
      draw: (time) => renderFrame(time, exportFrames),
      onProgress: (p) => {
        $('export-progress').value = p;
        setStatus('export-status', t('step4.recording', { p: Math.round(p * 100) }));
      },
    });
    download(blob, `${baseName()}.${extension}`);
    setStatus('export-status', t('step4.done'));
  } catch (error) {
    if (error.name === 'AbortError') setStatus('export-status', '');
    else {
      console.error(error);
      setStatus('export-status', error.message, 'error');
    }
  } finally {
    state.exporting = null;
    setExportingUI(false);
    state.needsRedraw = true;
  }
});

$('cancel-export').addEventListener('click', () => state.exporting?.abort());

function setExportingUI(exporting) {
  $('export-video').disabled = exporting;
  $('export-png').disabled = exporting;
  $('cancel-export').hidden = !exporting;
  $('export-progress').hidden = !exporting;
  $('export-progress').value = 0;
  // Freeze everything that could change the video while it is recorded.
  $('style-form').inert = exporting;
  $('step-edit').inert = exporting;
  $('step-import').inert = exporting;
}

// --- Helpers ------------------------------------------------------------------------

function setStatus(id, message, kind = '') {
  const el = $(id);
  el.textContent = message;
  el.classList.toggle('error', kind === 'error');
}

function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

function baseName() {
  return slugify(state.episode.title) || slugify(state.fileName) || 'episode';
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// --- Start ------------------------------------------------------------------------------

const languageSelect = $('language');
languageSelect.innerHTML = '';
LANGUAGES.forEach((code) => languageSelect.append(new Option(code === 'fr' ? 'Français' : 'English', code)));
languageSelect.value = getLanguage();
languageSelect.addEventListener('change', () => {
  setLanguage(languageSelect.value);
  updatePlayButton();
  renderPresetOptions();
});

translatePage();
// Find which preset the restored style is identical to, if any (cover image ignored).
const sameStyle = (a, b) =>
  JSON.stringify({ ...normalizeStyle(a), image: null }) === JSON.stringify({ ...normalizeStyle(b), image: null });
const userMatch = loadUserPresets().find((p) => sameStyle(p.style, state.style));
const builtinIndex = BUILTIN_STYLES.findIndex((s) => sameStyle(s, state.style));
state.presetId = userMatch ? `user:${userMatch.id}` : builtinIndex >= 0 ? `builtin:${builtinIndex}` : '';
updateStyle(state.style, { presetId: state.presetId });
setSelection(null);
updatePlayButton();
requestAnimationFrame(animationLoop);
