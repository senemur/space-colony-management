// soundEngine.ts - Procedural Web Audio API synthesizer for Mars 3D Base
// Zero external audio assets required; respects Settings volume & mute state.

export interface AudioSettings {
  volume: number; // 0..100
  muted: boolean;
  graphicsQuality: 'low' | 'medium' | 'high';
}

const STORAGE_KEYS = {
  volume: 'scm_audio_volume',
  muted: 'scm_audio_muted',
  graphics: 'scm_graphics_quality',
};

export function loadVisualAudioSettings(): AudioSettings {
  if (typeof window === 'undefined') {
    return { volume: 75, muted: false, graphicsQuality: 'medium' };
  }
  const volRaw = localStorage.getItem(STORAGE_KEYS.volume);
  const mutedRaw = localStorage.getItem(STORAGE_KEYS.muted);
  const gfxRaw = localStorage.getItem(STORAGE_KEYS.graphics);
  const volume = volRaw !== null ? Math.max(0, Math.min(100, Number(volRaw))) : 75;
  const muted = mutedRaw === 'true';
  const graphicsQuality: 'low' | 'medium' | 'high' =
    gfxRaw === 'low' || gfxRaw === 'high' ? gfxRaw : 'medium';
  return { volume: Number.isNaN(volume) ? 75 : volume, muted, graphicsQuality };
}

export function saveVisualAudioSettings(settings: Partial<AudioSettings>) {
  if (typeof window === 'undefined') return;
  if (settings.volume !== undefined) {
    localStorage.setItem(STORAGE_KEYS.volume, String(Math.max(0, Math.min(100, settings.volume))));
  }
  if (settings.muted !== undefined) {
    localStorage.setItem(STORAGE_KEYS.muted, String(settings.muted));
  }
  if (settings.graphicsQuality !== undefined) {
    localStorage.setItem(STORAGE_KEYS.graphics, settings.graphicsQuality);
  }
  window.dispatchEvent(new CustomEvent('scm-settings-changed', { detail: loadVisualAudioSettings() }));
}

export class MarsSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;

  private roverOsc: OscillatorNode | null = null;
  private roverGain: GainNode | null = null;

  private volume = 0.75;
  private muted = false;
  private stormIntensity = 0;
  private insideBuilding = false;
  private initialized = false;
  private lastStepTime = 0;
  private lastBumpTime = 0;

  constructor() {
    const prefs = loadVisualAudioSettings();
    this.volume = prefs.volume / 100;
    this.muted = prefs.muted;
  }

  public init() {
    if (typeof window === 'undefined') return;
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.startAmbientWind();
      this.initialized = true;
    } catch {
      // Audio context blocked until user gesture
    }
  }

  private createNoiseBuffer(durationSec = 3): AudioBuffer | null {
    if (!this.ctx) return null;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * durationSec;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Pink/Brownian-tinted noise for warm Martian wind
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 3.2;
    }
    return buffer;
  }

  private startAmbientWind() {
    if (!this.ctx || !this.masterGain) return;
    const buffer = this.createNoiseBuffer(4);
    if (!buffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 1.8;

    // Gentle LFO for whistling Mars wind gusts
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 90;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const gain = this.ctx.createGain();
    gain.gain.value = 0.08;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.windSource = src;
    this.windFilter = filter;
    this.windGain = gain;
    this.updateAmbientMix();
  }

  public setVolume(volPercent: number) {
    this.volume = Math.max(0, Math.min(1, volPercent / 100));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.06);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setEnvironment(inside: boolean, stormIntensity: number) {
    this.insideBuilding = inside;
    this.stormIntensity = Math.max(0, Math.min(1, stormIntensity));
    this.updateAmbientMix();
  }

  private updateAmbientMix() {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const baseWind = this.insideBuilding ? 0.025 : 0.085 + this.stormIntensity * 0.22;
    const targetFreq = this.insideBuilding ? 140 : 260 + this.stormIntensity * 420;
    this.windGain.gain.setTargetAtTime(baseWind, now, 0.35);
    this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.35);
  }

  /** Pressurized airlock hiss + hydraulic tone when entering/exiting a building */
  public playAirlock(entering = true) {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Pneumatic hiss burst
    const buf = this.createNoiseBuffer(0.7);
    if (buf) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(entering ? 1400 : 900, now);
      hp.frequency.exponentialRampToValueAtTime(entering ? 450 : 2200, now + 0.55);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.24, now + 0.08);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.62);
    }

    // 2. Metallic lock chime
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(entering ? 240 : 380, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(entering ? 420 : 210, now + 0.32);

    oGain.gain.setValueAtTime(0.001, now + 0.1);
    oGain.gain.linearRampToValueAtTime(0.14, now + 0.14);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(oGain);
    oGain.connect(this.masterGain);
    osc.start(now + 0.1);
    osc.stop(now + 0.38);
  }

  /** Soft Mars gravel footstep */
  public playFootstep(sprinting = false) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const minInterval = sprinting ? 0.28 : 0.44;
    if (now - this.lastStepTime < minInterval) return;
    this.lastStepTime = now;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(this.insideBuilding ? 155 : 95 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);

    g.gain.setValueAtTime(this.insideBuilding ? 0.05 : 0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Sci-fi confirmation chime for completed tasks & anomaly scans */
  public playTaskComplete() {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    });
  }

  /** Rising sci-fi fanfare when upgrading a building */
  public playUpgradeFanfare() {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.4);
    });
  }

  /** Warning beep for storm or critical alerts */
  public playWarning() {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const t0 = now + i * 0.22;
      osc.frequency.setValueAtTime(320, t0);
      osc.frequency.linearRampToValueAtTime(240, t0 + 0.16);
      g.gain.setValueAtTime(0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.19);
    }
  }

  /** Electric rover motor continuous hum modulated by driving speed (0..1) */
  public updateRoverMotor(active: boolean, speedNorm: number) {
    if (!active) {
      if (this.roverGain && this.ctx) {
        this.roverGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }
      return;
    }

    this.init();
    if (!this.ctx || !this.masterGain) return;

    if (!this.roverOsc) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 68;
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      gain.gain.value = 0.001;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      this.roverOsc = osc;
      this.roverGain = gain;
    }

    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1.4, Math.abs(speedNorm)));
    this.roverOsc.frequency.setTargetAtTime(65 + clamped * 115, now, 0.08);
    if (this.roverGain) {
      this.roverGain.gain.setTargetAtTime(this.muted ? 0 : 0.03 + clamped * 0.09, now, 0.08);
    }
  }

  /** Metallic low thud when the Mars Rover bumps into a building */
  public playBump(intensity = 0.7) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBumpTime < 0.35) return;
    this.lastBumpTime = now;

    const power = Math.max(0.25, Math.min(1, intensity));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110 + power * 40, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);

    g.gain.setValueAtTime(0.18 * power, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /** Deep thruster ignition roar for rocket launch */
  public playRocketLaunch() {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const buf = this.createNoiseBuffer(5.5);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(180, now);
      lp.frequency.linearRampToValueAtTime(750, now + 1.4);
      lp.frequency.exponentialRampToValueAtTime(160, now + 5.2);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.45, now + 0.9);
      g.gain.setValueAtTime(0.4, now + 3.0);
      g.gain.exponentialRampToValueAtTime(0.001, now + 5.4);

      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 5.45);
    }

    // Sub-bass rumble
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(52, now);
    sub.frequency.linearRampToValueAtTime(38, now + 4.8);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.28, now + 0.7);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 5.0);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 5.1);
  }

  public dispose() {
    try {
      this.windSource?.stop();
      this.roverOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore cleanup errors
    }
    this.ctx = null;
    this.initialized = false;
  }
}
