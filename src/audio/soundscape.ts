/**
 * Audio & procedural soundscape engine for Scene 1 (ambient music box/pad)
 * and Scene 2 ("Christmas List" upload slot or lush festive procedural chime).
 * Zero external 404 requests: falls back to procedural Web Audio synthesis
 * whenever custom MP3 files have not been uploaded.
 */

export const DEFAULT_INTRO_VOICE_URL = `${import.meta.env.BASE_URL}assets/aistudio/00_29c4ea98.mp3`;
export const DEFAULT_AMBIENT_AUDIO_URL = `${import.meta.env.BASE_URL}assets/aistudio/____42effe7c.mp3`;
export const DEFAULT_CHRISTMAS_AUDIO_URL = `${import.meta.env.BASE_URL}assets/aistudio/Christmaslist_815cb96c.mp3`;

const AMBIENT_TARGET_VOL = 0.26;
const CHRISTMAS_TARGET_VOL = 0.24;
const PRE_END_FADE_SEC = 4.0;
const REPLAY_FADE_IN_MS = 1800;

interface TrackFadeState {
  targetVol: number;
  stopping: boolean;
  fadeInActive: boolean;
  fadeInFrom: number;
  fadeInStart: number;
  fadeInDuration: number;
}

class GiftSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private started = false;
  private activeScene: 'room' | 'christmas' = 'room';

  private ambientTimer: number | null = null;
  private christmasTimer: number | null = null;
  private ambientStep = 0;
  private christmasStep = 0;

  private ambientAudioEl: HTMLAudioElement | null = null;
  private christmasAudioEl: HTMLAudioElement | null = null;
  private ambientUrl: string | null = null;
  private christmasUrl: string | null = null;
  private christmasElUnlocked = false;
  private ambientElUnlocked = false;

  private ambientRawBytes: ArrayBuffer | null = null;
  private christmasRawBytes: ArrayBuffer | null = null;
  private ambientBuffer: AudioBuffer | null = null;
  private christmasBuffer: AudioBuffer | null = null;
  private ambientBufferSeq = 0;
  private christmasBufferSeq = 0;
  private ambientDecoding = false;
  private christmasDecoding = false;

  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientStopTimer: number | null = null;

  private christmasSource: AudioBufferSourceNode | null = null;
  private christmasGain: GainNode | null = null;

  private roomStopFadeRaf: number | null = null;
  private volumeMonitorTimer: number | null = null;

  private ambientState: TrackFadeState = {
    targetVol: AMBIENT_TARGET_VOL,
    stopping: false,
    fadeInActive: false,
    fadeInFrom: 0,
    fadeInStart: 0,
    fadeInDuration: 0,
  };

  private christmasState: TrackFadeState = {
    targetVol: CHRISTMAS_TARGET_VOL,
    stopping: false,
    fadeInActive: false,
    fadeInFrom: 0,
    fadeInStart: 0,
    fadeInDuration: 0,
  };

  constructor() {
    if (typeof Audio !== 'undefined') {
      this.setCustomAmbientUrl(DEFAULT_AMBIENT_AUDIO_URL);
      this.setCustomChristmasUrl(DEFAULT_CHRISTMAS_AUDIO_URL);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.decodePendingTrack('room');
    this.decodePendingTrack('christmas');
    return this.ctx;
  }

  private async fetchTrackBytes(url: string, kind: 'room' | 'christmas', seq: number): Promise<void> {
    if (typeof fetch === 'undefined') return;
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const bytes = await res.arrayBuffer();
      if (kind === 'room') {
        if (seq !== this.ambientBufferSeq) return;
        this.ambientRawBytes = bytes;
      } else {
        if (seq !== this.christmasBufferSeq) return;
        this.christmasRawBytes = bytes;
      }
      this.decodePendingTrack(kind);
    } catch {
      // Fall back to HTMLAudioElement cleanly if fetch fails
    }
  }

  private decodePendingTrack(kind: 'room' | 'christmas'): void {
    const ctx = this.ctx;
    if (!ctx) return;

    if (kind === 'room') {
      if (this.ambientBuffer || this.ambientDecoding || !this.ambientRawBytes) return;
      this.ambientDecoding = true;
      const seq = this.ambientBufferSeq;
      const copy = this.ambientRawBytes.slice(0);
      void ctx
        .decodeAudioData(copy)
        .then((decoded) => {
          this.ambientDecoding = false;
          if (seq !== this.ambientBufferSeq) return;
          this.ambientBuffer = decoded;
          this.ambientRawBytes = null;
          if (
            this.started &&
            this.activeScene === 'room' &&
            !this.ambientState.stopping &&
            !this.ambientSource &&
            (!this.ambientAudioEl || this.ambientAudioEl.paused)
          ) {
            this.playBufferTrack('room', 0.02, 1000);
          }
        })
        .catch(() => {
          this.ambientDecoding = false;
        });
    } else {
      if (this.christmasBuffer || this.christmasDecoding || !this.christmasRawBytes) return;
      this.christmasDecoding = true;
      const seq = this.christmasBufferSeq;
      const copy = this.christmasRawBytes.slice(0);
      void ctx
        .decodeAudioData(copy)
        .then((decoded) => {
          this.christmasDecoding = false;
          if (seq !== this.christmasBufferSeq) return;
          this.christmasBuffer = decoded;
          this.christmasRawBytes = null;
          if (
            this.started &&
            this.activeScene === 'christmas' &&
            !this.christmasState.stopping &&
            !this.christmasSource &&
            (!this.christmasAudioEl || this.christmasAudioEl.paused)
          ) {
            this.playBufferTrack('christmas', 0.02, 3000);
          }
        })
        .catch(() => {
          this.christmasDecoding = false;
        });
    }
  }

  private stopBufferTrack(kind: 'room' | 'christmas'): void {
    if (kind === 'room') {
      if (this.ambientStopTimer !== null) {
        clearTimeout(this.ambientStopTimer);
        this.ambientStopTimer = null;
      }
      if (this.ambientSource) {
        this.ambientSource.onended = null;
        try {
          this.ambientSource.stop();
        } catch {
          // ignore already stopped
        }
        this.ambientSource.disconnect();
        this.ambientSource = null;
      }
      if (this.ambientGain) {
        this.ambientGain.disconnect();
        this.ambientGain = null;
      }
    } else {
      if (this.christmasSource) {
        this.christmasSource.onended = null;
        try {
          this.christmasSource.stop();
        } catch {
          // ignore already stopped
        }
        this.christmasSource.disconnect();
        this.christmasSource = null;
      }
      if (this.christmasGain) {
        this.christmasGain.disconnect();
        this.christmasGain = null;
      }
    }
  }

  private playBufferTrack(kind: 'room' | 'christmas', fadeInFrom: number, fadeInMs: number): boolean {
    const ctx = this.ctx;
    const master = this.masterGain;
    const buffer = kind === 'room' ? this.ambientBuffer : this.christmasBuffer;
    const state = kind === 'room' ? this.ambientState : this.christmasState;
    if (!ctx || !master || !buffer || this.activeScene !== kind || state.stopping) {
      return false;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    this.stopBufferTrack(kind);

    const el = kind === 'room' ? this.ambientAudioEl : this.christmasAudioEl;
    if (el && !el.paused) {
      el.pause();
      el.currentTime = 0;
    }

    const gain = ctx.createGain();
    gain.connect(master);

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = false;
    src.connect(gain);

    const now = ctx.currentTime;
    const duration = Math.max(0.1, buffer.duration);
    const targetVol = state.targetVol;
    const fadeInSec = Math.min(fadeInMs / 1000, duration * 0.35);
    const fadeOutSec = Math.min(PRE_END_FADE_SEC, duration * 0.25);

    gain.gain.setValueAtTime(Math.max(0.0001, fadeInFrom), now);
    gain.gain.linearRampToValueAtTime(targetVol, now + fadeInSec);
    if (duration > fadeInSec + fadeOutSec + 0.1) {
      gain.gain.setValueAtTime(targetVol, now + duration - fadeOutSec);
      gain.gain.linearRampToValueAtTime(0.0001, now + duration);
    }

    if (kind === 'room') {
      this.ambientSource = src;
      this.ambientGain = gain;
    } else {
      this.christmasSource = src;
      this.christmasGain = gain;
    }

    src.onended = () => {
      const currentSrc = kind === 'room' ? this.ambientSource : this.christmasSource;
      if (currentSrc !== src) return;
      if (kind === 'room') {
        this.ambientSource = null;
        this.ambientGain = null;
      } else {
        this.christmasSource = null;
        this.christmasGain = null;
      }
      if (this.activeScene === kind && !state.stopping) {
        this.playBufferTrack(kind, 0.0001, REPLAY_FADE_IN_MS);
      }
    };

    src.start(now);
    return true;
  }

  private ensureVolumeMonitor(): void {
    if (typeof window === 'undefined' || this.volumeMonitorTimer !== null) return;
    this.volumeMonitorTimer = window.setInterval(() => {
      this.tickTrackFade('room');
      this.tickTrackFade('christmas');
    }, 50);
  }

  private stopVolumeMonitor(): void {
    if (this.volumeMonitorTimer !== null) {
      clearInterval(this.volumeMonitorTimer);
      this.volumeMonitorTimer = null;
    }
  }

  private beginFadeIn(state: TrackFadeState, fromVol: number, durationMs: number): void {
    state.fadeInActive = true;
    state.fadeInFrom = fromVol;
    state.fadeInStart = performance.now();
    state.fadeInDuration = durationMs;
  }

  private restartTrackSmoothly(kind: 'room' | 'christmas'): void {
    const state = kind === 'room' ? this.ambientState : this.christmasState;
    if (this.activeScene !== kind || state.stopping) return;

    const buffer = kind === 'room' ? this.ambientBuffer : this.christmasBuffer;
    if (buffer && this.playBufferTrack(kind, 0.0001, REPLAY_FADE_IN_MS)) {
      return;
    }

    const el = kind === 'room' ? this.ambientAudioEl : this.christmasAudioEl;
    if (!el) return;

    el.currentTime = 0;
    el.volume = 0;
    el.muted = this.muted;
    this.beginFadeIn(state, 0, REPLAY_FADE_IN_MS);
    void el.play().catch(() => {});
  }

  private tickTrackFade(kind: 'room' | 'christmas'): void {
    const el = kind === 'room' ? this.ambientAudioEl : this.christmasAudioEl;
    const state = kind === 'room' ? this.ambientState : this.christmasState;
    if (!el || this.activeScene !== kind || state.stopping || el.paused) return;

    const now = performance.now();

    if (Number.isFinite(el.duration) && el.duration > 1) {
      const fadeSec = Math.min(PRE_END_FADE_SEC, el.duration * 0.25);
      const remaining = el.duration - el.currentTime;

      if (remaining <= 0.08) {
        this.restartTrackSmoothly(kind);
        return;
      }

      if (remaining <= fadeSec) {
        state.fadeInActive = false;
        const ratio = Math.max(0, Math.min(1, remaining / fadeSec));
        // Smooth power curve so the volume gently tapers down to silence before replay
        el.volume = state.targetVol * Math.pow(ratio, 1.45);
        return;
      }
    }

    if (state.fadeInActive) {
      const elapsed = now - state.fadeInStart;
      const p = state.fadeInDuration > 0 ? Math.min(1, elapsed / state.fadeInDuration) : 1;
      const eased = 1 - Math.pow(1 - p, 2);
      el.volume = state.fadeInFrom + (state.targetVol - state.fadeInFrom) * eased;
      if (p >= 1) {
        state.fadeInActive = false;
      }
    } else if (Math.abs(el.volume - state.targetVol) > 0.005) {
      el.volume = state.targetVol;
    }
  }

  private configureAudioElement(url: string, kind: 'room' | 'christmas', initialVol: number): HTMLAudioElement {
    const el = new Audio(url);
    el.loop = false;
    el.preload = 'auto';
    el.volume = initialVol;
    el.muted = this.muted;
    el.addEventListener('timeupdate', () => this.tickTrackFade(kind));
    el.addEventListener('ended', () => {
      const state = kind === 'room' ? this.ambientState : this.christmasState;
      if (this.activeScene === kind && !state.stopping) {
        this.restartTrackSmoothly(kind);
      }
    });
    return el;
  }

  private unlockAudioElementOnGesture(el: HTMLAudioElement | null, kind: 'room' | 'christmas'): void {
    if (!el) return;
    if (kind === 'room' && this.ambientElUnlocked) return;
    if (kind === 'christmas' && this.christmasElUnlocked) return;

    if (kind === 'room') this.ambientElUnlocked = true;
    else this.christmasElUnlocked = true;

    const prevMuted = el.muted;
    el.muted = true;
    void el
      .play()
      .then(() => {
        if (
          !this.started ||
          this.activeScene !== kind ||
          (kind === 'room' ? this.ambientSource : this.christmasSource)
        ) {
          el.pause();
          el.currentTime = 0;
        }
        el.muted = this.muted ?? prevMuted;
      })
      .catch(() => {
        el.muted = this.muted ?? prevMuted;
        if (kind === 'room') this.ambientElUnlocked = false;
        else this.christmasElUnlocked = false;
      });
  }

  public unlockAudioContextOnly(): void {
    this.ensureContext();
    this.unlockAudioElementOnGesture(this.ambientAudioEl, 'room');
    this.unlockAudioElementOnGesture(this.christmasAudioEl, 'christmas');
  }

  public unlockAndStartRoom(): void {
    this.ensureContext();
    if (this.activeScene !== 'christmas') {
      this.unlockAudioElementOnGesture(this.christmasAudioEl, 'christmas');
    }

    if (!this.started) {
      this.started = true;
      this.playRoomAmbient();
    } else if (this.activeScene === 'room') {
      if (!this.ambientSource) {
        if (this.ambientBuffer && !this.ambientState.stopping) {
          this.playBufferTrack('room', 0.02, 800);
        } else if (this.ambientUrl && this.ambientAudioEl && this.ambientAudioEl.paused && !this.muted) {
          this.ambientState.stopping = false;
          this.ensureVolumeMonitor();
          void this.ambientAudioEl.play().catch(() => {});
        }
      }
    } else if (this.activeScene === 'christmas') {
      if (!this.christmasSource) {
        if (this.christmasBuffer && !this.christmasState.stopping) {
          this.playBufferTrack('christmas', 0.02, 2000);
        } else if (this.christmasUrl && this.christmasAudioEl && this.christmasAudioEl.paused && !this.muted) {
          this.christmasState.stopping = false;
          this.ensureVolumeMonitor();
          void this.christmasAudioEl.play().catch(() => {});
        }
      }
    }
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    const ctx = this.ctx;
    if (ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 1, ctx.currentTime, 0.08);
    }
    if (this.ambientAudioEl) {
      this.ambientAudioEl.muted = mute;
      if (!mute && this.started && this.activeScene === 'room' && !this.ambientSource && this.ambientAudioEl.paused) {
        if (!this.playBufferTrack('room', 0.02, 800)) {
          this.ambientState.stopping = false;
          this.ensureVolumeMonitor();
          void this.ambientAudioEl.play().catch(() => {});
        }
      }
    }
    if (this.christmasAudioEl) {
      this.christmasAudioEl.muted = mute;
      if (!mute && this.started && this.activeScene === 'christmas' && !this.christmasSource && this.christmasAudioEl.paused) {
        if (!this.playBufferTrack('christmas', 0.02, 2000)) {
          this.christmasState.stopping = false;
          this.ensureVolumeMonitor();
          void this.christmasAudioEl.play().catch(() => {});
        }
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setCustomAmbientUrl(url: string | null): void {
    this.stopBufferTrack('room');
    if (this.ambientAudioEl) {
      this.ambientAudioEl.pause();
      this.ambientAudioEl = null;
    }
    this.ambientUrl = url;
    this.ambientElUnlocked = false;
    this.ambientBuffer = null;
    this.ambientRawBytes = null;
    this.ambientDecoding = false;
    const seq = ++this.ambientBufferSeq;
    this.ambientState.stopping = false;
    this.ambientState.fadeInActive = false;

    if (url) {
      const el = this.configureAudioElement(url, 'room', AMBIENT_TARGET_VOL);
      this.ambientAudioEl = el;
      void this.fetchTrackBytes(url, 'room', seq);
      if (this.started && this.activeScene === 'room') {
        this.stopProceduralAmbient();
        this.ensureVolumeMonitor();
        void el.play().catch(() => {});
      }
    } else if (this.started && this.activeScene === 'room') {
      this.startProceduralAmbient();
    }
  }

  public setCustomChristmasUrl(url: string | null): void {
    this.stopBufferTrack('christmas');
    if (this.christmasAudioEl) {
      this.christmasAudioEl.pause();
      this.christmasAudioEl = null;
    }
    this.christmasUrl = url;
    this.christmasElUnlocked = false;
    this.christmasBuffer = null;
    this.christmasRawBytes = null;
    this.christmasDecoding = false;
    const seq = ++this.christmasBufferSeq;
    this.christmasState.stopping = false;
    this.christmasState.fadeInActive = false;

    if (url) {
      const el = this.configureAudioElement(url, 'christmas', 0.02);
      this.christmasAudioEl = el;
      void this.fetchTrackBytes(url, 'christmas', seq);
      if (this.activeScene === 'christmas') {
        this.stopProceduralChristmas();
        this.beginFadeIn(this.christmasState, 0.02, 3000);
        this.ensureVolumeMonitor();
        void el.play().catch(() => {});
      }
    } else if (this.activeScene === 'christmas') {
      this.startProceduralChristmas();
    }
  }

  public playRoomAmbient(fadeInMs = 1000): void {
    this.activeScene = 'room';
    this.stopChristmasTrack();
    this.ensureContext();
    this.started = true;

    if (this.roomStopFadeRaf !== null) {
      cancelAnimationFrame(this.roomStopFadeRaf);
      this.roomStopFadeRaf = null;
    }
    this.ambientState.stopping = false;

    if (this.ambientUrl) {
      this.stopProceduralAmbient();
      if (this.playBufferTrack('room', 0.005, fadeInMs)) {
        return;
      }
      if (this.ambientAudioEl) {
        this.ambientAudioEl.volume = 0.005;
        this.ambientAudioEl.muted = this.muted;
        this.beginFadeIn(this.ambientState, 0.005, fadeInMs);
        this.ensureVolumeMonitor();
        void this.ambientAudioEl.play().catch(() => {});
      }
    } else {
      this.startProceduralAmbient();
    }
  }

  public fadeOutRoomAmbient(): void {
    this.stopProceduralAmbient();
    if (this.roomStopFadeRaf !== null) {
      cancelAnimationFrame(this.roomStopFadeRaf);
      this.roomStopFadeRaf = null;
    }
    this.ambientState.stopping = true;
    this.ambientState.fadeInActive = false;

    if (this.ambientSource && this.ambientGain && this.ctx) {
      const now = this.ctx.currentTime;
      const g = this.ambientGain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.linearRampToValueAtTime(0.0001, now + 0.9);
      this.ambientStopTimer = window.setTimeout(() => {
        this.stopBufferTrack('room');
        this.ambientState.stopping = false;
      }, 920);
    }

    if (this.ambientAudioEl) {
      const el = this.ambientAudioEl;
      if (el.paused) {
        if (!this.ambientSource) {
          this.ambientState.stopping = false;
        }
        return;
      }
      const startVol = el.volume;
      const startTime = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - startTime) / 900);
        el.volume = startVol * (1 - t);
        if (t < 1) {
          this.roomStopFadeRaf = requestAnimationFrame(step);
        } else {
          this.roomStopFadeRaf = null;
          el.pause();
          el.volume = AMBIENT_TARGET_VOL;
          this.ambientState.stopping = false;
        }
      };
      this.roomStopFadeRaf = requestAnimationFrame(step);
    }
  }

  public startChristmasTrack(): void {
    this.activeScene = 'christmas';
    this.fadeOutRoomAmbient();
    this.ensureContext();
    this.started = true;
    this.christmasState.stopping = false;

    if (this.christmasUrl) {
      this.stopProceduralChristmas();
      if (this.playBufferTrack('christmas', 0.02, 3000)) {
        return;
      }
      if (this.christmasAudioEl) {
        this.christmasAudioEl.currentTime = 0;
        this.christmasAudioEl.volume = 0.02;
        this.christmasAudioEl.muted = this.muted;
        this.beginFadeIn(this.christmasState, 0.02, 3000);
        this.ensureVolumeMonitor();
        void this.christmasAudioEl.play().catch(() => {});
      }
    } else {
      this.startProceduralChristmas();
    }
  }

  public stopChristmasTrack(): void {
    this.stopProceduralChristmas();
    this.christmasState.stopping = true;
    this.christmasState.fadeInActive = false;
    this.stopBufferTrack('christmas');
    if (this.christmasAudioEl) {
      this.christmasAudioEl.pause();
      this.christmasAudioEl.currentTime = 0;
    }
  }

  private playSoftNote(freq: number, duration: number, volume: number, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscOver = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    oscOver.type = 'triangle';
    oscOver.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    oscOver.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    oscOver.start(now);
    osc.stop(now + duration + 0.05);
    oscOver.stop(now + duration + 0.05);
  }

  private startProceduralAmbient(): void {
    this.stopProceduralAmbient();
    // Cozy winter Fmaj7 -> Dm9 -> Bbmaj7 -> C6 gentle music-box loop
    const sequence = [
      349.23, 440.0, 523.25, 659.25, // Fmaj7
      293.66, 349.23, 440.0, 659.25, // Dm9
      233.08, 349.23, 440.0, 587.33, // Bbmaj7
      261.63, 392.0, 440.0, 523.25, // C6
    ];
    const tick = () => {
      if (this.activeScene !== 'room' || this.ambientAudioEl) return;
      const freq = sequence[this.ambientStep % sequence.length];
      this.playSoftNote(freq, 2.3, 0.055, 'sine');
      if (this.ambientStep % 4 === 0) {
        this.playSoftNote(freq * 0.5, 3.2, 0.038, 'triangle');
      }
      this.ambientStep++;
      this.ambientTimer = window.setTimeout(tick, 760);
    };
    tick();
  }

  private stopProceduralAmbient(): void {
    if (this.ambientTimer !== null) {
      clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  private startProceduralChristmas(): void {
    this.stopProceduralChristmas();
    // Warm nostalgic winter ballad progression (inspired by acoustic Christmas wishes)
    const melody = [
      523.25, 493.88, 440.0, 392.0, 440.0, 523.25, 587.33, 523.25,
      659.25, 587.33, 523.25, 440.0, 392.0, 440.0, 349.23, 392.0,
      523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0,
    ];
    const bass = [261.63, 220.0, 174.61, 196.0];
    let swellCount = 0;

    const tick = () => {
      if (this.activeScene !== 'christmas' || this.christmasAudioEl) return;
      const swell = Math.min(1, 0.25 + (swellCount / 6) * 0.75);
      swellCount++;
      const note = melody[this.christmasStep % melody.length];
      this.playSoftNote(note, 2.2, 0.042 * swell, 'sine');
      if (this.christmasStep % 4 === 0) {
        const b = bass[Math.floor(this.christmasStep / 4) % bass.length];
        this.playSoftNote(b, 3.0, 0.028 * swell, 'triangle');
      }
      this.christmasStep++;
      this.christmasTimer = window.setTimeout(tick, 540);
    };
    tick();
  }

  private stopProceduralChristmas(): void {
    if (this.christmasTimer !== null) {
      clearTimeout(this.christmasTimer);
      this.christmasTimer = null;
    }
  }

  public playNoteOpenChime(): void {
    this.ensureContext();
    this.playSoftNote(587.33, 0.9, 0.06, 'sine');
    setTimeout(() => this.playSoftNote(880.0, 1.1, 0.05, 'sine'), 75);
  }

  public playOrnamentSnapChime(): void {
    this.ensureContext();
    this.playSoftNote(659.25, 0.7, 0.08, 'sine');
    setTimeout(() => this.playSoftNote(783.99, 0.8, 0.08, 'sine'), 80);
    setTimeout(() => this.playSoftNote(1046.5, 1.1, 0.075, 'sine'), 160);
  }

  public playCelebrationGlissando(): void {
    this.ensureContext();
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playSoftNote(n, 1.5, 0.055, 'sine'), idx * 85);
    });
  }

  public playLampToggleSound(on: boolean): void {
    this.ensureContext();
    this.playSoftNote(on ? 698.46 : 440.0, 0.25, 0.055, 'triangle');
  }

  public playCrystalToggleSound(on: boolean): void {
    this.ensureContext();
    if (on) {
      this.playSoftNote(880.0, 0.85, 0.06, 'sine');
      setTimeout(() => this.playSoftNote(1174.66, 0.95, 0.055, 'sine'), 70);
      setTimeout(() => this.playSoftNote(1567.98, 1.15, 0.045, 'sine'), 145);
    } else {
      this.playSoftNote(587.33, 0.45, 0.045, 'sine');
    }
  }

  public playGuitarPluck(stringIndex = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;

    // Warm winter acoustic tuning (Fmaj9 / C6 gentle pluck notes)
    const freqs = [196.0, 261.63, 329.63, 392.0, 440.0, 523.25];
    const freq = freqs[Math.abs(stringIndex) % freqs.length];
    const now = ctx.currentTime;

    const oscFund = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscFund.type = 'triangle';
    oscFund.frequency.setValueAtTime(freq, now);

    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.32, now);
    harmGain.gain.exponentialRampToValueAtTime(0.03, now + 0.65);

    // Bright pluck transient sweeping quickly down to warm wooden body resonance
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2900, now);
    filter.frequency.exponentialRampToValueAtTime(720, now + 0.55);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

    oscFund.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    oscFund.start(now);
    oscHarm.start(now);
    oscFund.stop(now + 1.7);
    oscHarm.stop(now + 1.7);
  }

  public playShutterSound(): void {
    this.ensureContext();
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.07);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.value = 0.22;
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
    setTimeout(() => this.playSoftNote(987.77, 0.35, 0.05, 'sine'), 40);
  }

  public dispose(): void {
    this.stopVolumeMonitor();
    if (this.roomStopFadeRaf !== null) {
      cancelAnimationFrame(this.roomStopFadeRaf);
      this.roomStopFadeRaf = null;
    }
    this.stopProceduralAmbient();
    this.stopBufferTrack('room');
    this.stopChristmasTrack();
    if (this.ambientAudioEl) {
      this.ambientAudioEl.pause();
      this.ambientAudioEl = null;
    }
    if (this.christmasAudioEl) {
      this.christmasAudioEl.pause();
      this.christmasAudioEl = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const giftSoundscape = new GiftSoundscape();
