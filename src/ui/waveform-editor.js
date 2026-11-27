/**
 * Interactive waveform: shows the audio, the playhead and the selection.
 *   - click            → move the playhead
 *   - click and drag   → select a region
 */
import { clipDuration } from '../audio/clip.js';
import { computePeaks } from '../audio/analysis.js';

const DRAG_THRESHOLD_PX = 4;

export class WaveformEditor {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{onSeek: (t: number) => void, onSelect: (s: {start: number, end: number}|null) => void}} callbacks
   */
  constructor(canvas, { onSeek, onSelect }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSeek = onSeek;
    this.onSelect = onSelect;
    this.clip = null;
    this.peaks = null;
    this.time = 0;
    this.selection = null;
    this.drag = null;

    new ResizeObserver(() => this.#resize()).observe(canvas);
    canvas.addEventListener('pointerdown', (e) => this.#pointerDown(e));
    canvas.addEventListener('pointermove', (e) => this.#pointerMove(e));
    canvas.addEventListener('pointerup', (e) => this.#pointerUp(e));
  }

  get duration() {
    return this.clip ? clipDuration(this.clip) : 0;
  }

  setClip(clip) {
    this.clip = clip;
    this.peaks = null;
    this.selection = null;
    this.draw();
  }

  setTime(time) {
    this.time = time;
    this.draw();
  }

  setSelection(selection) {
    this.selection = selection;
    this.draw();
  }

  #resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(this.canvas.clientWidth * ratio);
    const height = Math.round(this.canvas.clientHeight * ratio);
    if (width !== this.canvas.width || height !== this.canvas.height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.peaks = null;
    }
    this.draw();
  }

  #timeAt(event) {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, ratio)) * this.duration;
  }

  #pointerDown(event) {
    if (!this.clip) return;
    this.canvas.setPointerCapture(event.pointerId);
    this.drag = { x: event.clientX, from: this.#timeAt(event), moved: false };
  }

  #pointerMove(event) {
    if (!this.drag) return;
    if (Math.abs(event.clientX - this.drag.x) > DRAG_THRESHOLD_PX) this.drag.moved = true;
    if (this.drag.moved) {
      const to = this.#timeAt(event);
      this.selection = { start: Math.min(this.drag.from, to), end: Math.max(this.drag.from, to) };
      this.onSelect(this.selection);
      this.draw();
    }
  }

  #pointerUp(event) {
    if (!this.drag) return;
    if (!this.drag.moved) {
      this.selection = null;
      this.onSelect(null);
      this.onSeek(this.#timeAt(event));
    }
    this.drag = null;
  }

  draw() {
    const { canvas, ctx } = this;
    const { width, height } = canvas;
    if (!width || !height) return;
    const css = getComputedStyle(canvas);
    const color = (name) => css.getPropertyValue(name).trim();

    ctx.clearRect(0, 0, width, height);
    if (!this.clip) return;

    if (!this.peaks || this.peaks.length !== width * 2) {
      this.peaks = computePeaks(this.clip, width);
    }

    const middle = height / 2;
    const duration = this.duration || 1;
    const toX = (t) => (t / duration) * width;

    // Selection background.
    if (this.selection) {
      ctx.fillStyle = color('--wave-selection');
      const x0 = toX(this.selection.start);
      ctx.fillRect(x0, 0, Math.max(1, toX(this.selection.end) - x0), height);
    }

    // Waveform: played part in accent color, the rest in muted color.
    const playedX = toX(this.time);
    for (let x = 0; x < width; x++) {
      const min = this.peaks[x * 2];
      const max = this.peaks[x * 2 + 1];
      ctx.fillStyle = x < playedX ? color('--wave-played') : color('--wave');
      const top = middle - max * middle * 0.95;
      ctx.fillRect(x, top, 1, Math.max(1, (max - min) * middle * 0.95));
    }

    // Playhead.
    ctx.fillStyle = color('--wave-playhead');
    ctx.fillRect(Math.round(playedX) - 1, 0, 2 * (window.devicePixelRatio || 1), height);
  }
}
