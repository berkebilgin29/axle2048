/**
 * Offline procedural Web Audio API synthesizer for Axle 2048.
 * Warm wood/ceramic foley with noise-burst slide transients, harmonic marimba/ceramic
 * merge chimes scaled by tile value & combo streak, and clean resource teardown.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private disposed = false;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public unlock(): void {
    if (this.disposed) return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      try {
        this.ctx = new AudioCtor();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore autoplay rejection until next user gesture.
      });
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let s = 1337;
    for (let i = 0; i < len; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      data[i] = (s / 4294967296) * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  /** Tactile ceramic-on-wood slide clack with brief filtered foley transient. */
  public playSlide(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(98, now + 0.08);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.10);

    // Subtle wooden brush/click transient
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.Q.setValueAtTime(1.8, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.038, now + 0.004);
    nGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.042);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.05);
  }

  /** Soft wooden thud when swipe is blocked by axis lock or frame wall. */
  public playBlocked(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.068);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.078, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.078);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  /** Resonant harmonic ceramic/marimba merge chime scaled by tile value and combo streak. */
  public playMerge(value: number, combo = 1): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const tier = Math.max(0, Math.min(8, Math.log2(Math.max(4, value)) - 2));
    const comboBoost = Math.min(4, Math.max(0, combo - 1));
    const semitones = [0, 2, 4, 7, 9, 12, 14, 16, 19];
    const baseFreq = 392 * Math.pow(2, (semitones[Math.round(tier)] + comboBoost) / 12);

    const partials: Array<[number, OscillatorType, number, number]> = [
      [baseFreq, 'sine', 0.115, 0.36],
      [baseFreq * 1.5, 'triangle', 0.048, 0.28],
      [baseFreq * 2.0, 'sine', 0.024, 0.18],
    ];
    for (const [freq, type, peak, dur] of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.008, now + 0.16);

      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  /** Clear crystalline ping when AI worker returns a hint. */
  public playHint(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [659.25, 987.77];
    notes.forEach((freq, i) => {
      const start = now + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0008, start);
      gain.gain.linearRampToValueAtTime(0.065, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  /** Sparkle arpeggio when unlocking a free milestone chest. */
  public playChestOpen(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.5];
    notes.forEach((freq, i) => {
      const start = now + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0008, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  /** Warm glowing exit-gate victory chord. */
  public playWin(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const start = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0008, start);
      gain.gain.linearRampToValueAtTime(0.095, start + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.64);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.68);
    });
  }

  /** Soft descending cadence for deadlock / surrender. */
  public playGameOver(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [329.63, 293.66, 246.94];
    notes.forEach((freq, i) => {
      const start = now + i * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0008, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.36);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.39);
    });
  }

  /** Quiet tactile click for navigation, undo, restart, and equip actions. */
  public playTap(): void {
    const ctx = this.readyCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.042);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.058);
  }

  private readyCtx(): AudioContext | null {
    if (this.disposed || this.muted || !this.ctx || this.ctx.state !== 'running') {
      return null;
    }
    return this.ctx;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.noiseBuffer = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {
        // Ignore already-closed contexts.
      });
      this.ctx = null;
    }
  }
}
