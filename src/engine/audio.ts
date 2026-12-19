class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.03); // 30ms buffer
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.004));
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  /**
   * Soft tactile mechanical key-thock synthesized with a low-pass filtered noise burst
   * and a short dampened sine transient (~15ms). Pitch scales gently upward with streak.
   */
  playKeyClick(consecutiveCorrect: number, isEnter: boolean = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    // +1-2% gentle pitch lift per streak step, capped smoothly at +18%
    const pitchFactor = 1 + Math.min(consecutiveCorrect, 12) * 0.015;

    // 1. Dampened noise burst (tactile click body)
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime((isEnter ? 680 : 1050) * pitchFactor, now);
    filter.Q.setValueAtTime(1.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(isEnter ? 0.16 : 0.11, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + (isEnter ? 0.028 : 0.018));

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. Short sine transient (subtle woody thock)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = isEnter ? 145 : 195;
    osc.frequency.setValueAtTime(baseFreq * pitchFactor, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.022);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(isEnter ? 0.12 : 0.07, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  /** Very soft muted tap for strict-mode block (never a harsh buzzer) */
  playSoftBump(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.035);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /** Warm, minimal wooden chime played upon completing a snippet */
  playCompletionChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [392.0, 523.25, 659.25]; // Soft G4 -> C5 -> E5 triad

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }
}

export const soundEngine = new SoundEngine();
