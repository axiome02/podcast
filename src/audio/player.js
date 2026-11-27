/** Plays a clip with the Web Audio API and keeps track of the playback position. */
import { clipDuration, toAudioBuffer } from './clip.js';

export class Player {
  constructor() {
    this.context = null;
    this.buffer = null;
    this.source = null;
    this.offset = 0; // position (s) when paused
    this.startedAt = 0; // context time matching position 0 while playing
    this.stopAt = Infinity; // used by "play selection"
    this.playing = false;
    /** Called when playback reaches the end. */
    this.onEnded = () => {};
  }

  /** The shared AudioContext (also used to decode files). */
  get audioContext() {
    if (!this.context) this.context = new AudioContext();
    return this.context;
  }

  get duration() {
    return this.buffer ? this.buffer.duration : 0;
  }

  get currentTime() {
    if (!this.playing) return this.offset;
    return Math.min(this.duration, this.stopAt, this.audioContext.currentTime - this.startedAt);
  }

  setClip(clip) {
    const wasPlaying = this.playing;
    const position = this.currentTime;
    this.#stopSource();
    this.buffer = toAudioBuffer(clip, this.audioContext);
    this.offset = Math.min(position, clipDuration(clip));
    if (wasPlaying) this.play();
  }

  /** Starts playing from `from` (seconds) until `to` (default: the end). */
  play(from = this.offset, to = Infinity) {
    if (!this.buffer) return;
    if (from >= this.duration) from = 0;
    this.#stopSource();
    const context = this.audioContext;
    const source = context.createBufferSource();
    source.buffer = this.buffer;
    source.connect(context.destination);
    source.onended = () => {
      if (this.source !== source) return;
      this.offset = Math.min(this.duration, to);
      this.playing = false;
      this.source = null;
      this.onEnded();
    };
    const length = Number.isFinite(to) ? Math.max(0, to - from) : undefined;
    source.start(0, from, length);
    context.resume();
    this.source = source;
    this.startedAt = context.currentTime - from;
    this.stopAt = to;
    this.playing = true;
  }

  pause() {
    if (!this.playing) return;
    this.offset = this.currentTime;
    this.#stopSource();
    this.playing = false;
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  seek(time) {
    this.offset = Math.max(0, Math.min(this.duration, time));
    if (this.playing) this.play(this.offset);
  }

  #stopSource() {
    if (!this.source) return;
    this.source.onended = null;
    try {
      this.source.stop();
    } catch {
      /* already stopped */
    }
    this.source = null;
  }
}
