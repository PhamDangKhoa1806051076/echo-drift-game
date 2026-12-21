export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private bgmMuted: boolean;
  private xpCombo = 0;
  private lastXpTime = 0;
  private lastShotTime = 0;
  private lastHitTime = 0;

  // Ambient dark-fantasy BGM nodes
  private bgmStarted = false;
  private bgmMasterGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmPlaying = false;

  constructor(muted = false, bgmMuted = false) {
    this.muted = muted;
    this.bgmMuted = bgmMuted;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.ctx && !this.bgmStarted) {
      this.startAmbientBgm();
    }
    this.syncBgmGain();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public setBgmMuted(bgmMuted: boolean): void {
    this.bgmMuted = bgmMuted;
    this.syncBgmGain();
  }

  public setBgmIntensity(activeGameplay: boolean): void {
    this.bgmPlaying = activeGameplay;
    this.syncBgmGain();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private syncBgmGain(): void {
    if (!this.ctx || !this.bgmMasterGain) return;
    const target = this.bgmMuted ? 0 : this.bgmPlaying ? 0.085 : 0.032;
    this.bgmMasterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  private startAmbientBgm(): void {
    const ctx = this.ctx;
    if (!ctx || this.bgmStarted) return;
    this.bgmStarted = true;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.connect(ctx.destination);
    this.bgmMasterGain = master;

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
      if (!this.ctx || this.ctx.state !== 'running' || this.bgmMuted) return;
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
    if (this.muted) return null;
    if (!this.ctx) return null;
    if (this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  public playShoot(isEcho = false): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!isEcho && now - this.lastShotTime < 0.055) return;
    this.lastShotTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isEcho ? 'triangle' : 'sine';
    const startFreq = isEcho ? 760 : 540 + Math.random() * 80;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(isEcho ? 240 : 170, now + 0.085);

    gain.gain.setValueAtTime(isEcho ? 0.055 : 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playHit(killed = false): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!killed && now - this.lastHitTime < 0.04) return;
    this.lastHitTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = killed ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(killed ? 210 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(killed ? 55 : 80, now + (killed ? 0.1 : 0.05));

    gain.gain.setValueAtTime(killed ? 0.055 : 0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (killed ? 0.11 : 0.055));

    osc.connect(gain);
    gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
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
    chimeGain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.75);
    });
  }

  public playPickup(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [660, 990].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      gain.gain.setValueAtTime(0.07, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.18);
    });
  }

  public playXp(): void {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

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
    gain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.37);
    });
  }
}
