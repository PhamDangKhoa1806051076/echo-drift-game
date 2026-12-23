/**
 * Slider position (0..1) to loudness. Squared because hearing is not linear;
 * the default 70% equals the mix the sounds were tuned for, 100% is twice that.
 */
function sliderGain(volume: number): number {
  return volume * volume * 2.04;
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterVolume = 1;
  private sfxVolume = 1;
  private bgmVolume = 1;
  private xpCombo = 0;
  private lastXpTime = 0;
  private lastPlayed: Record<string, number> = {};

  // sources -> sfxBus / bgmBus -> masterBus -> limiter -> speakers
  private masterBus!: GainNode;
  private sfxBus!: GainNode;
  private bgmBus!: GainNode;

  // Ambient dark-fantasy BGM
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmPlaying = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) this.start(new AudioCtx());
    }
    if (this.ctx?.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private start(ctx: AudioContext): void {
    this.ctx = ctx;
    // Only touches peaks near full scale, so many sounds at once never crackle
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -1;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.connect(ctx.destination);

    this.masterBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = 0; // fades in
    this.masterBus.connect(limiter);
    this.sfxBus.connect(this.masterBus);
    this.bgmBus.connect(this.masterBus);
    this.masterBus.gain.value = sliderGain(this.masterVolume);
    this.sfxBus.gain.value = sliderGain(this.sfxVolume);
    this.syncGains();
    this.startAmbientBgm(ctx);
  }

  /** Slider positions, 0..1. */
  public setVolumes(master: number, sfx: number, bgm: number): void {
    this.masterVolume = master;
    this.sfxVolume = sfx;
    this.bgmVolume = bgm;
    this.syncGains();
  }

  public setBgmIntensity(activeGameplay: boolean): void {
    this.bgmPlaying = activeGameplay;
    this.syncGains();
  }

  private syncGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bgm = sliderGain(this.bgmVolume) * (this.bgmPlaying ? 0.085 : 0.032);
    this.masterBus.gain.setTargetAtTime(sliderGain(this.masterVolume), now, 0.02);
    this.sfxBus.gain.setTargetAtTime(sliderGain(this.sfxVolume), now, 0.02);
    this.bgmBus.gain.setTargetAtTime(bgm, now, 0.2);
  }

  private startAmbientBgm(ctx: AudioContext): void {
    const master = this.bgmBus;

    // Warm low twilight drone (D2 + A2 filtered triangle/sine)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(260, ctx.currentTime);
    droneFilter.connect(master);

    [73.42, 110.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(idx === 0 ? 0.34 : 0.14, ctx.currentTime);
      osc.connect(g);
      g.connect(droneFilter);
      osc.start();
    });

    // Sparse ancient-ruins harp notes in D minor pentatonic
    const scale = [293.66, 329.63, 349.23, 440.0, 523.25, 587.33];
    const pattern = [0, 3, 2, 4, 1, 3, 5, 2];

    this.bgmTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (this.bgmVolume === 0 || this.masterVolume === 0) return;
      const now = this.ctx.currentTime;
      const noteIdx = pattern[this.bgmStep % pattern.length];
      this.bgmStep += 1;

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.bgmPlaying ? 1150 : 720, now);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(scale[noteIdx], now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.18, now + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

      osc.connect(filter);
      filter.connect(env);
      env.connect(master);
      osc.start(now);
      osc.stop(now + 1.95);
    }, 950);
  }

  public dispose(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private getReadyCtx(): AudioContext | null {
    if (this.sfxVolume === 0 || this.masterVolume === 0) return null;
    return this.ctx?.state === 'running' ? this.ctx : null;
  }

  /** True when `name` already played less than `gap` seconds ago. */
  private tooSoon(name: string, now: number, gap: number): boolean {
    if (now - (this.lastPlayed[name] ?? -1) < gap) return true;
    this.lastPlayed[name] = now;
    return false;
  }

  public playShoot(isEcho = false): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.tooSoon(isEcho ? 'echoShot' : 'shot', now, 0.055)) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isEcho ? 'triangle' : 'sine';
    const startFreq = isEcho ? 760 : 540 + Math.random() * 80;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(isEcho ? 240 : 170, now + 0.085);

    gain.gain.setValueAtTime(isEcho ? 0.055 : 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playHit(killed = false): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.tooSoon(killed ? 'kill' : 'hit', now, 0.04)) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = killed ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(killed ? 210 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(killed ? 55 : 80, now + (killed ? 0.1 : 0.05));

    gain.gain.setValueAtTime(killed ? 0.055 : 0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (killed ? 0.11 : 0.055));

    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + (killed ? 0.12 : 0.06));
  }

  public playDash(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playEchoBlast(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.34);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.38);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(520, now);
    chime.frequency.exponentialRampToValueAtTime(980, now + 0.12);
    chime.frequency.exponentialRampToValueAtTime(320, now + 0.28);

    chimeGain.gain.setValueAtTime(0.09, now);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    chime.connect(chimeGain);
    chimeGain.connect(this.sfxBus);
    chime.start(now);
    chime.stop(now + 0.32);
  }

  public playOverdrive(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [293.66, 440, 587.33, 880];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f * 0.9, now + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f, now + i * 0.04 + 0.2);
      gain.gain.setValueAtTime(0.085, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.75);
    });
  }

  public playPickup(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.tooSoon('pickup', now, 0.15)) return;
    [660, 990].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      gain.gain.setValueAtTime(0.07, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.18);
    });
  }

  public playXp(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.tooSoon('xp', now, 0.035)) return;

    if (now - this.lastXpTime < 0.45) {
      this.xpCombo = Math.min(10, this.xpCombo + 1);
    } else {
      this.xpCombo = 0;
    }
    this.lastXpTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 520 * Math.pow(1.06, this.xpCombo);
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + 0.075);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playLevelUp(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playHurt(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playBossSpawn(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    [110, 82.41].forEach((freq, i) => {
      const t = now + i * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.85, t + 0.45);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, t);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public playVictory(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      const t = now + i * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playGameOver(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [330, 293.66, 246.94, 196];

    notes.forEach((freq, i) => {
      const t = now + i * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(650, t);

      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.37);
    });
  }
}
