/**
 * Video export.
 *
 * The browser records the canvas while the audio plays (MediaRecorder), so the
 * export takes as long as the audio itself. It needs no server and no extra
 * library. The tab must stay visible during the export.
 */
import { toAudioBuffer } from '../audio/clip.js';

/** Best video format supported by this browser (MP4 first, then WebM). */
export function pickVideoMimeType() {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/mp4;codecs=avc1.640028,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

/**
 * Records a video of `canvas` with the clip as soundtrack.
 * @param {object} options
 * @param {import('../audio/clip.js').Clip} options.clip
 * @param {HTMLCanvasElement} options.canvas
 * @param {(time: number) => void} options.draw  Draws the frame for `time` (seconds).
 * @param {(progress: number) => void} [options.onProgress]
 * @param {AbortSignal} [options.signal]  Abort to cancel the export.
 * @param {number} [options.fps=30]
 * @returns {Promise<{blob: Blob, extension: string}>}
 */
export async function recordVideo({ clip, canvas, draw, onProgress, signal, fps = 30 }) {
  const mimeType = pickVideoMimeType();
  if (!mimeType || !canvas.captureStream) {
    throw new Error('Video recording is not supported by this browser.');
  }

  const audioContext = new AudioContext();
  const buffer = toAudioBuffer(clip, audioContext);
  const duration = buffer.duration;
  const destination = audioContext.createMediaStreamDestination();
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(destination);

  const stream = new MediaStream([
    ...canvas.captureStream(fps).getVideoTracks(),
    ...destination.stream.getAudioTracks(),
  ]);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
    audioBitsPerSecond: 192_000,
  });
  const chunks = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  return new Promise((resolve, reject) => {
    let frame = 0;
    let startTime = 0;
    let cancelled = false;

    const cleanup = () => {
      cancelAnimationFrame(frame);
      stream.getTracks().forEach((track) => track.stop());
      audioContext.close();
    };

    recorder.onstop = () => {
      cleanup();
      if (cancelled) {
        reject(new DOMException('Export cancelled', 'AbortError'));
        return;
      }
      const type = recorder.mimeType || mimeType;
      resolve({
        blob: new Blob(chunks, { type: type.split(';')[0] }),
        extension: type.includes('mp4') ? 'mp4' : 'webm',
      });
    };
    recorder.onerror = (event) => {
      cleanup();
      reject(event.error ?? new Error('Recording failed'));
    };

    const tick = () => {
      const time = Math.max(0, Math.min(duration, audioContext.currentTime - startTime));
      draw(time);
      onProgress?.(time / duration);
      frame = requestAnimationFrame(tick);
    };

    source.onended = () => {
      draw(duration);
      onProgress?.(1);
      // Give the recorder a moment to capture the last frames.
      setTimeout(() => recorder.state !== 'inactive' && recorder.stop(), 300);
    };

    signal?.addEventListener('abort', () => {
      cancelled = true;
      source.onended = null;
      try {
        source.stop();
      } catch {
        /* not started yet */
      }
      if (recorder.state !== 'inactive') recorder.stop();
    });

    draw(0);
    recorder.start(1000);
    audioContext.resume().then(() => {
      if (cancelled) return;
      startTime = audioContext.currentTime + 0.15;
      source.start(startTime);
      tick();
    });
  });
}
