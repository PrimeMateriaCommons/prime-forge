/**
 * 100% procedural Web Audio API hardware & studio synth engine.
 * Zero external audio asset files.
 */
export class TvAudioEngine {
  private ctx: AudioContext | null = null;
  private humOsc: OscillatorNode | null = null;
  private humModOsc: OscillatorNode | null = null;
  private humModGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private enabled = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean, powerOn: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopDrone();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (powerOn) {
      this.startDrone(ctx);
    } else {
      this.stopDrone();
    }
  }

  public setPower(powerOn: boolean): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playPowerRelay(ctx, powerOn);
    if (powerOn) {
      this.startDrone(ctx);
    } else {
      this.stopDrone();
    }
  }

  public updateSynthModulation(dimmerA: number, dimmerB: number, isSynthStudio: boolean): void {
    if (!this.enabled || !this.ctx || !this.humOsc || !this.humModGain || !this.humGain) return;
    const now = this.ctx.currentTime;
    const targetFreq = isSynthStudio ? 65 + dimmerA * 185 : 60;
    const targetMod = isSynthStudio ? dimmerB * 48 : 0;
    const targetGain = isSynthStudio ? 0.045 : 0.014;
    this.humOsc.frequency.setTargetAtTime(targetFreq, now, 0.05);
    this.humModGain.gain.setTargetAtTime(targetMod, now, 0.05);
    this.humGain.gain.setTargetAtTime(targetGain, now, 0.06);
  }

  public playSynthPluck(dimmerA: number, dimmerB: number, variantIndex: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = 110 + dimmerA * 330;
    const intervals = variantIndex === 0 ? [1, 1.5] : variantIndex === 1 ? [1, 1.25, 1.5] : [1, 1.4, 2.0];
    intervals.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = variantIndex === 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * ratio, now + idx * 0.02);
      gain.gain.setValueAtTime(0.08 / intervals.length, now + idx * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35 + dimmerB * 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.02);
      osc.stop(now + 0.85);
    });
  }

  public playDetentClick(pitchMultiplier = 1): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340 * pitchMultiplier, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.038);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playGlitchBurst(durationSec = 0.42): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + durationSec);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + durationSec);
  }

  public playDegaussThrum(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(54, now + 0.85);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  public playIntroWelcomeStart(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.06, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
  }

  public playIntroSlideChime(slideIndex: number): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const base = scale[slideIndex % scale.length] ?? 329.63;
    [base, base * 1.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.045, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
  }

  /**
   * Plays a crisp two-tone sovereign packet arrival chime when a new email.av
   * passes the CSL gate into the Default Vault Message Router.
   */
  public playIncomingMailChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880.0, 1174.66]; // D5 -> A5 -> D6 sovereign telemetry bell
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.075, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.45);
    });
  }

  private playPowerRelay(ctx: AudioContext, turningOn: boolean): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    if (turningOn) {
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(2200, now + 0.28);
    } else {
      osc.frequency.setValueAtTime(1900, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.24);
    }
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  private startDrone(ctx: AudioContext): void {
    if (this.humOsc) return;
    const osc = ctx.createOscillator();
    const modOsc = ctx.createOscillator();
    const modGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = 60;
    modOsc.type = 'sine';
    modOsc.frequency.value = 5.5;
    modGain.gain.value = 0;
    gain.gain.value = 0.014;

    modOsc.connect(modGain);
    modGain.connect(osc.frequency);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    modOsc.start();

    this.humOsc = osc;
    this.humModOsc = modOsc;
    this.humModGain = modGain;
    this.humGain = gain;
  }

  private stopDrone(): void {
    for (const node of [this.humOsc, this.humModOsc]) {
      if (node) {
        try {
          node.stop();
          node.disconnect();
        } catch {
          // ignore
        }
      }
    }
    this.humModGain?.disconnect();
    this.humGain?.disconnect();
    this.humOsc = null;
    this.humModOsc = null;
    this.humModGain = null;
    this.humGain = null;
  }

  public dispose(): void {
    this.stopDrone();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
