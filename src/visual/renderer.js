/**
 * Draws one frame of the podcast visual on a 2D canvas.
 *
 * `drawFrame` is the single place where the picture is produced: it is used for
 * the live preview, the PNG export and every frame of the video export.
 */
import { FONTS, FORMATS } from './styles.js';
import { mixdown } from '../audio/clip.js';
import { spectrumAt } from '../audio/analysis.js';

/**
 * Turns audio into smoothed bar heights, frame after frame.
 * Smoothing makes bars rise instantly but fall slowly, which looks natural.
 */
export class FrameSource {
  constructor(clip) {
    this.clip = clip;
    this.mono = clip ? mixdown(clip) : null;
    this.values = null;
  }

  reset() {
    this.values = null;
  }

  /** @returns {Float32Array} `bars` values between 0 and 1. */
  barsAt(time, bars, smoothing) {
    if (!this.mono) return new Float32Array(bars);
    const raw = spectrumAt(this.mono, this.clip.sampleRate, time, bars);
    if (!this.values || this.values.length !== bars) {
      this.values = raw;
    } else {
      for (let i = 0; i < bars; i++) {
        const previous = this.values[i];
        this.values[i] = raw[i] > previous ? raw[i] : previous * smoothing + raw[i] * (1 - smoothing);
      }
    }
    return this.values;
  }
}

/**
 * Where each element goes, in pixels, for a format.
 * Layouts are hand-tuned for each output size to stay simple to tweak.
 */
export function getLayout(format, hasImage) {
  const layouts = {
    square: hasImage
      ? {
          image: { x: 320, y: 100, size: 440 },
          title: { x: 540, y: 650, maxWidth: 920, size: 56, align: 'center' },
          wave: { x: 90, y: 810, w: 900, h: 150 },
          progress: { x: 90, y: 1000, w: 900 },
        }
      : {
          title: { x: 540, y: 250, maxWidth: 920, size: 64, align: 'center' },
          wave: { x: 90, y: 440, w: 900, h: 420 },
          progress: { x: 90, y: 1000, w: 900 },
        },
    portrait: hasImage
      ? {
          image: { x: 200, y: 260, size: 680 },
          title: { x: 540, y: 1100, maxWidth: 920, size: 66, align: 'center' },
          wave: { x: 90, y: 1320, w: 900, h: 300 },
          progress: { x: 90, y: 1720, w: 900 },
        }
      : {
          title: { x: 540, y: 560, maxWidth: 920, size: 72, align: 'center' },
          wave: { x: 90, y: 800, w: 900, h: 560 },
          progress: { x: 90, y: 1720, w: 900 },
        },
    landscape: hasImage
      ? {
          image: { x: 140, y: 240, size: 600 },
          title: { x: 840, y: 360, maxWidth: 940, size: 62, align: 'left' },
          wave: { x: 840, y: 540, w: 940, h: 260 },
          progress: { x: 840, y: 880, w: 940 },
        }
      : {
          title: { x: 960, y: 270, maxWidth: 1600, size: 72, align: 'center' },
          wave: { x: 160, y: 420, w: 1600, h: 380 },
          progress: { x: 160, y: 900, w: 1600 },
        },
  };
  return layouts[format] ?? layouts.square;
}

/**
 * Draws a complete frame.
 * @param {CanvasRenderingContext2D} ctx  Canvas already sized to the style format.
 * @param {object} frame
 * @param {object} frame.style    A normalized style (see styles.js).
 * @param {{title: string, subtitle: string}} frame.episode
 * @param {CanvasImageSource|null} frame.image  Loaded cover image, if any.
 * @param {Float32Array} frame.bars  Bar heights 0..1 (see FrameSource).
 * @param {number} frame.progress  Playback progress 0..1.
 */
export function drawFrame(ctx, { style, episode, image, bars, progress }) {
  const { width, height } = FORMATS[style.format];
  const layout = getLayout(style.format, Boolean(image));

  drawBackground(ctx, style.background, width, height);
  if (image) drawImage(ctx, image, layout.image, style.image.shape);
  drawTexts(ctx, episode, layout.title, style.text);

  const values = Array.from(bars, (v) => Math.min(1, v * style.waveform.sensitivity));
  ctx.fillStyle = style.waveform.color;
  ctx.strokeStyle = style.waveform.color;
  switch (style.waveform.type) {
    case 'mirror':
      drawMirror(ctx, values, layout.wave);
      break;
    case 'line':
      drawLine(ctx, values, layout.wave);
      break;
    case 'circle':
      drawCircle(ctx, values, layout, Boolean(image));
      break;
    default:
      drawBars(ctx, values, layout.wave);
  }

  if (style.progress.show) drawProgress(ctx, progress, layout.progress, style.progress.color);
}

// --- Background ---------------------------------------------------------------

function drawBackground(ctx, bg, width, height) {
  if (bg.type === 'solid') {
    ctx.fillStyle = bg.color1;
  } else if (bg.type === 'radial') {
    const gradient = ctx.createRadialGradient(
      width / 2, height / 2, 0,
      width / 2, height / 2, Math.hypot(width, height) / 2,
    );
    gradient.addColorStop(0, bg.color1);
    gradient.addColorStop(1, bg.color2);
    ctx.fillStyle = gradient;
  } else {
    // Same convention as CSS linear-gradient(<angle>deg, ...).
    const a = (bg.angle * Math.PI) / 180;
    const half = (Math.abs(width * Math.sin(a)) + Math.abs(height * Math.cos(a))) / 2;
    const dx = Math.sin(a) * half;
    const dy = -Math.cos(a) * half;
    const gradient = ctx.createLinearGradient(
      width / 2 - dx, height / 2 - dy,
      width / 2 + dx, height / 2 + dy,
    );
    gradient.addColorStop(0, bg.color1);
    gradient.addColorStop(1, bg.color2);
    ctx.fillStyle = gradient;
  }
  ctx.fillRect(0, 0, width, height);
}

// --- Cover image --------------------------------------------------------------

function shapePath(ctx, shape, x, y, size) {
  ctx.beginPath();
  if (shape === 'circle') ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  else if (shape === 'rounded') roundRect(ctx, x, y, size, size, size * 0.08);
  else ctx.rect(x, y, size, size);
}

function drawImage(ctx, image, box, shape) {
  const { x, y, size } = box;
  // Soft shadow under the cover.
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = size * 0.08;
  ctx.shadowOffsetY = size * 0.03;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  shapePath(ctx, shape, x, y, size);
  ctx.fill();
  ctx.restore();

  // "Cover" crop: fill the square without distortion.
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  const side = Math.min(iw, ih);
  ctx.save();
  shapePath(ctx, shape, x, y, size);
  ctx.clip();
  ctx.drawImage(image, (iw - side) / 2, (ih - side) / 2, side, side, x, y, size, size);
  ctx.restore();
}

// --- Texts ----------------------------------------------------------------------

function wrapText(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.trimEnd()}…`;
  }
  return lines;
}

function drawTexts(ctx, episode, box, textStyle) {
  const family = FONTS[textStyle.font];
  ctx.fillStyle = textStyle.color;
  ctx.textAlign = box.align;
  ctx.textBaseline = 'alphabetic';

  let y = box.y;
  const title = (episode.title || '').trim();
  if (title) {
    ctx.font = `700 ${box.size}px ${family}`;
    const lines = wrapText(ctx, title, box.maxWidth, 2);
    lines.forEach((line, i) => ctx.fillText(line, box.x, box.y + i * box.size * 1.15));
    y = box.y + (lines.length - 1) * box.size * 1.15;
  }

  const subtitle = (episode.subtitle || '').trim();
  if (subtitle) {
    const size = Math.round(box.size * 0.58);
    ctx.font = `400 ${size}px ${family}`;
    ctx.globalAlpha = 0.8;
    const [line] = wrapText(ctx, subtitle, box.maxWidth, 1);
    ctx.fillText(line, box.x, title ? y + size * 1.7 : box.y);
    ctx.globalAlpha = 1;
  }
}

// --- Visualizations ------------------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius);
  else ctx.rect(x, y, w, h);
}

/** Classic bars standing on the bottom of the area. */
function drawBars(ctx, values, { x, y, w, h }) {
  const slot = w / values.length;
  const barWidth = slot * 0.62;
  ctx.beginPath();
  values.forEach((v, i) => {
    const barHeight = Math.max(barWidth * 0.6, v * h);
    roundRect(ctx, x + i * slot + (slot - barWidth) / 2, y + h - barHeight, barWidth, barHeight, barWidth / 2);
  });
  ctx.fill();
}

/** Bars growing up and down from the middle, low frequencies in the center. */
function drawMirror(ctx, values, { x, y, w, h }) {
  const symmetric = [...values.slice().reverse(), ...values];
  const slot = w / symmetric.length;
  const barWidth = slot * 0.6;
  const middle = y + h / 2;
  ctx.beginPath();
  symmetric.forEach((v, i) => {
    const barHeight = Math.max(barWidth, v * h);
    roundRect(ctx, x + i * slot + (slot - barWidth) / 2, middle - barHeight / 2, barWidth, barHeight, barWidth / 2);
  });
  ctx.fill();
}

/** A smooth, filled wave shape centered on the area. */
function drawLine(ctx, values, { x, y, w, h }) {
  const middle = y + h / 2;
  const points = values.map((v, i) => ({
    x: x + (i / (values.length - 1)) * w,
    dy: (v * h) / 2,
  }));
  // Smooth curve through the points (sign = 1: upper edge, -1: lower edge).
  const trace = (sign, list, move) => {
    const y = (p) => middle - sign * p.dy;
    if (move) ctx.moveTo(list[0].x, y(list[0]));
    else ctx.lineTo(list[0].x, y(list[0]));
    for (let i = 1; i < list.length; i++) {
      const p = list[i - 1];
      const q = list[i];
      ctx.quadraticCurveTo(p.x, y(p), (p.x + q.x) / 2, (y(p) + y(q)) / 2);
    }
    const last = list[list.length - 1];
    ctx.lineTo(last.x, y(last));
  };

  ctx.save();
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Filled band: upper edge left → right, then lower edge right → left.
  ctx.beginPath();
  trace(1, points, true);
  trace(-1, points.slice().reverse(), false);
  ctx.closePath();
  ctx.globalAlpha = 0.25;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  trace(1, points, true);
  trace(-1, points, true);
  ctx.stroke();
  ctx.restore();
}

/** Bars radiating around the cover image (or around the center of the area). */
function drawCircle(ctx, values, layout, hasImage) {
  let cx;
  let cy;
  let radius;
  let maxLength;
  if (hasImage) {
    const { x, y, size } = layout.image;
    cx = x + size / 2;
    cy = y + size / 2;
    radius = size / 2 + size * 0.04;
    maxLength = size * 0.17;
  } else {
    const { x, y, w, h } = layout.wave;
    const side = Math.min(w, h);
    cx = x + w / 2;
    cy = y + h / 2;
    radius = side * 0.28;
    maxLength = side * 0.2;
  }
  const symmetric = [...values, ...values.slice().reverse()];
  const count = symmetric.length;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, ((2 * Math.PI * radius) / count) * 0.55);
  ctx.beginPath();
  symmetric.forEach((v, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const length = Math.max(ctx.lineWidth * 0.5, v * maxLength);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(cx + cos * radius, cy + sin * radius);
    ctx.lineTo(cx + cos * (radius + length), cy + sin * (radius + length));
  });
  ctx.stroke();
  ctx.restore();
}

function drawProgress(ctx, progress, { x, y, w }, color) {
  const thickness = 10;
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  roundRect(ctx, x, y, w, thickness, thickness / 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const filled = Math.max(0, Math.min(1, progress)) * w;
  if (filled > 0) {
    ctx.beginPath();
    roundRect(ctx, x, y, Math.max(thickness, filled), thickness, thickness / 2);
    ctx.fill();
  }
  ctx.restore();
}
