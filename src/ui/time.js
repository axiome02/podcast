/** Formats seconds as `m:ss.t` (or `h:mm:ss.t` for long episodes). */
export function formatTime(seconds, { decimals = 1 } = {}) {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const factor = 10 ** decimals;
  const rounded = Math.floor(safe * factor) / factor;
  const h = Math.floor(rounded / 3600);
  const m = Math.floor((rounded % 3600) / 60);
  const s = rounded % 60;
  const secondsText = s.toFixed(decimals).padStart(decimals ? 3 + decimals : 2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${secondsText}` : `${m}:${secondsText}`;
}

/**
 * Parses `1:23.5`, `83.5` or `1:01:23` into seconds.
 * @returns {number|null} null when the text is not a valid time.
 */
export function parseTime(text) {
  const parts = String(text).trim().replace(',', '.').split(':');
  if (parts.length > 3 || parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) return null;
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
}
