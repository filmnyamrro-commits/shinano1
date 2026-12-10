export type MusicScene = 'OFF' | 'INTRO' | 'MENU' | 'NORMAL' | 'CLUTCH' | 'REPLAY';

export type MaestroCueId =
  | 'BEHIND_SHADOW'
  | 'CHARGING_BULL'
  | 'WHITE_SNIPE'
  | 'FOODIE'
  | 'RETIRED_SAMURAI'
  | 'TALL_ALIEN'
  | 'CHAINSAW_DASHER'
  | 'THE_GOAT';

interface MusicConfig {
  bpm: number;
  stepSubdivision: number; // 2 = eighth, 4 = sixteenth
  filterFreq: number;
  musicLevel: number;
  bassPattern: number[];
  leadPattern: number[];
  organChords: number[][];
}

// D minor / F major stadium rock-hiphop grooves + Jazzy menu groove
const MUSIC_CONFIGS: Record<Exclude<MusicScene, 'OFF'>, MusicConfig> = {
  INTRO: {
    bpm: 126,
    stepSubdivision: 2,
    filterFreq: 16000,
    musicLevel: 0.3,
    bassPattern: [
      73.42, 0, 73.42, 87.31, 98.0, 0, 110.0, 98.0,
      73.42, 0, 73.42, 87.31, 110.0, 0, 130.81, 110.0,
    ],
    leadPattern: [
      587.33, 0, 659.25, 698.46, 880.0, 0, 783.99, 698.46,
      587.33, 659.25, 698.46, 880.0, 1046.5, 0, 880.0, 783.99,
    ],
    organChords: [
      [293.66, 349.23, 440.0], // Dm
      [],
      [],
      [],
      [261.63, 329.63, 392.0], // C
      [],
      [],
      [],
      [233.08, 293.66, 349.23], // Bb
      [],
      [],
      [],
      [261.63, 329.63, 440.0], // Am/C
      [],
      [],
      [],
    ],
  },
  MENU: {
    bpm: 96,
    stepSubdivision: 2,
    filterFreq: 5200,
    musicLevel: 0.24,
    bassPattern: [
      73.42, 0, 0, 87.31, 0, 73.42, 98.0, 0,
      65.41, 0, 0, 73.42, 0, 87.31, 98.0, 87.31,
    ],
    leadPattern: [
      0, 440.0, 0, 523.25, 587.33, 0, 0, 523.25,
      0, 392.0, 0, 440.0, 523.25, 0, 440.0, 0,
    ],
    organChords: [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [],
      [],
      [],
      [],
      [],
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [],
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [],
      [],
      [],
      [220.0, 261.63, 329.63, 392.0], // Am7
      [],
      [],
      [],
    ],
  },
  NORMAL: {
    bpm: 118,
    stepSubdivision: 2,
    filterFreq: 11000,
    musicLevel: 0.22,
    bassPattern: [
      73.42, 0, 73.42, 0, 87.31, 0, 98.0, 87.31,
      73.42, 0, 73.42, 110.0, 98.0, 0, 87.31, 65.41,
    ],
    leadPattern: [
      587.33, 0, 0, 659.25, 698.46, 0, 587.33, 0,
      523.25, 0, 587.33, 0, 698.46, 0, 659.25, 0,
    ],
    organChords: [
      [293.66, 349.23, 440.0], // Dm
      [],
      [],
      [293.66, 349.23, 440.0],
      [],
      [],
      [349.23, 440.0, 523.25], // F
      [],
      [261.63, 329.63, 392.0], // C
      [],
      [],
      [261.63, 329.63, 392.0],
      [],
      [],
      [220.0, 293.66, 349.23], // Dm/A
      [],
    ],
  },
  CLUTCH: {
    bpm: 142,
    stepSubdivision: 2,
    filterFreq: 18000,
    musicLevel: 0.28,
    bassPattern: [
      73.42, 73.42, 87.31, 73.42, 98.0, 73.42, 110.0, 98.0,
      73.42, 73.42, 87.31, 110.0, 130.81, 110.0, 98.0, 87.31,
    ],
    leadPattern: [
      587.33, 0, 698.46, 783.99, 880.0, 0, 1046.5, 880.0,
      783.99, 0, 880.0, 698.46, 880.0, 1046.5, 1174.66, 1046.5,
    ],
    organChords: [
      [293.66, 349.23, 440.0],
      [],
      [293.66, 349.23, 440.0],
      [],
      [233.08, 293.66, 349.23],
      [],
      [261.63, 329.63, 392.0],
      [],
      [293.66, 349.23, 440.0],
      [],
      [329.63, 392.0, 493.88],
      [],
      [349.23, 440.0, 523.25],
      [],
      [392.0, 493.88, 587.33],
      [],
    ],
  },
  REPLAY: {
    bpm: 102,
    stepSubdivision: 2,
    filterFreq: 1650,
    musicLevel: 0.22,
    bassPattern: [
      73.42, 0, 0, 73.42, 87.31, 0, 98.0, 0,
      65.41, 0, 0, 65.41, 87.31, 0, 110.0, 0,
    ],
    leadPattern: [
      440.0, 0, 523.25, 0, 587.33, 0, 523.25, 0,
      392.0, 0, 440.0, 0, 523.25, 0, 440.0, 0,
    ],
    organChords: [
      [293.66, 349.23, 440.0],
      [],
      [],
      [],
      [],
      [],
      [],
      [],
      [233.08, 293.66, 349.23],
      [],
      [],
      [],
      [261.63, 329.63, 392.0],
      [],
      [],
      [],
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;

  public muted = false;
  public musicMuted = false;
  public voiceEnabled = true;

  private musicScene: MusicScene = 'OFF';
  private schedulerTimer: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;
  private lastVoiceAt = 0;
  private lastCrowdAt = 0;

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    const ctx = this.ctx;
    if (!this.masterGain) {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.muted ? 0 : 0.92, ctx.currentTime);

      const sfxBus = ctx.createGain();
      sfxBus.gain.setValueAtTime(1.0, ctx.currentTime);

      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(0.26, ctx.currentTime);

      const reverbNode = ctx.createConvolver();
      reverbNode.buffer = this.buildArenaImpulseResponse(ctx, 1.35, 2.8);

      const reverbReturn = ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.42, ctx.currentTime);

      const musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.setValueAtTime(12000, ctx.currentTime);
      musicFilter.Q.setValueAtTime(0.7, ctx.currentTime);

      const musicBus = ctx.createGain();
      musicBus.gain.setValueAtTime(this.muted || this.musicMuted ? 0 : 0.24, ctx.currentTime);

      // Routing
      sfxBus.connect(masterGain);
      sfxBus.connect(reverbSend);
      reverbSend.connect(reverbNode);
      reverbNode.connect(reverbReturn);
      reverbReturn.connect(masterGain);

      musicBus.connect(musicFilter);
      musicFilter.connect(masterGain);

      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      this.compressor = compressor;
      this.masterGain = masterGain;
      this.sfxBus = sfxBus;
      this.reverbSend = reverbSend;
      this.reverbNode = reverbNode;
      this.musicFilter = musicFilter;
      this.musicBus = musicBus;
    }

    if (ctx.state === 'suspended' && !this.muted) {
      ctx.resume().catch(() => {});
    }

    return ctx;
  }

  private buildArenaImpulseResponse(
    ctx: AudioContext,
    duration: number,
    decay: number
  ): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Early gymnasium slaps + warm diffuse hardwood decay
        const earlyBoost = i < ctx.sampleRate * 0.045 ? 1.35 : 1.0;
        const env = Math.pow(1 - t, decay) * earlyBoost;
        const white = (Math.random() * 2 - 1) * env;
        lp = lp * 0.48 + white * 0.52;
        data[i] = lp * 0.55;
      }
    }
    return impulse;
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    return this.ensureGraph();
  }

  public unlock(): void {
    const ctx = this.ensureGraph();
    if (!ctx) return;
    if (ctx.state === 'suspended' && !this.muted) {
      ctx.resume().then(() => {
        if (this.musicScene !== 'OFF' && !this.muted && !this.musicMuted) {
          this.ensureMusicRunning();
        }
      }).catch(() => {});
    } else if (this.musicScene !== 'OFF' && !this.muted && !this.musicMuted) {
      this.ensureMusicRunning();
    }
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    const ctx = this.ensureGraph();
    if (ctx && this.masterGain) {
      const t = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(t);
      this.masterGain.gain.setTargetAtTime(next ? 0 : 0.92, t, 0.02);
    }
    if (next) {
      this.stopMusicLoopOnly();
      this.cancelSpeech();
    } else {
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (this.musicScene !== 'OFF' && !this.musicMuted) {
        this.ensureMusicRunning();
      }
    }
  }

  public setMusicMuted(next: boolean): void {
    this.musicMuted = next;
    const ctx = this.ensureGraph();
    if (ctx && this.musicBus) {
      const t = ctx.currentTime;
      const sceneLevel =
        this.musicScene !== 'OFF' ? MUSIC_CONFIGS[this.musicScene].musicLevel : 0.22;
      this.musicBus.gain.cancelScheduledValues(t);
      this.musicBus.gain.setTargetAtTime(
        next || this.muted ? 0 : sceneLevel,
        t,
        0.05
      );
    }
    if (next) {
      this.stopMusicLoopOnly();
    } else if (!this.muted && this.musicScene !== 'OFF') {
      this.ensureMusicRunning();
    }
  }

  public setMusicScene(scene: MusicScene): void {
    if (this.musicScene === scene) {
      if (scene !== 'OFF' && !this.muted && !this.musicMuted) {
        this.ensureMusicRunning();
      }
      return;
    }
    const previous = this.musicScene;
    this.musicScene = scene;

    const ctx = this.ensureGraph();
    if (ctx && this.musicFilter && this.musicBus) {
      const t = ctx.currentTime;
      if (scene === 'OFF') {
        this.musicBus.gain.setTargetAtTime(0, t, 0.08);
      } else {
        const cfg = MUSIC_CONFIGS[scene];
        this.musicFilter.frequency.cancelScheduledValues(t);
        this.musicFilter.frequency.setTargetAtTime(cfg.filterFreq, t, 0.14);
        this.musicBus.gain.cancelScheduledValues(t);
        this.musicBus.gain.setTargetAtTime(
          this.muted || this.musicMuted ? 0 : cfg.musicLevel,
          t,
          0.12
        );
      }
    }

    if (scene === 'OFF') {
      this.stopMusicLoopOnly();
      return;
    }

    if (previous === 'OFF' || previous === 'INTRO' || scene === 'INTRO') {
      this.currentStep = 0;
    }
    if (!this.muted && !this.musicMuted) {
      this.ensureMusicRunning();
    }
  }

  private duckMusic(duration = 1.1, dipRatio = 0.45): void {
    if (this.muted || this.musicMuted || this.musicScene === 'OFF') return;
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    const base = MUSIC_CONFIGS[this.musicScene].musicLevel;
    const t = ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setTargetAtTime(base * dipRatio, t, 0.04);
    this.musicBus.gain.setTargetAtTime(base, t + duration, 0.35);
  }

  private stopMusicLoopOnly(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private ensureMusicRunning(): void {
    if (this.muted || this.musicMuted || this.musicScene === 'OFF') return;
    const ctx = this.ensureGraph();
    if (!ctx) return;

    if (this.schedulerTimer !== null) return;

    this.nextNoteTime = ctx.currentTime + 0.05;
    this.schedulerTimer = window.setInterval(() => {
      this.runMusicScheduler();
    }, 25);
  }

  private runMusicScheduler(): void {
    if (this.muted || this.musicMuted || this.musicScene === 'OFF') {
      this.stopMusicLoopOnly();
      return;
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const cfg = MUSIC_CONFIGS[this.musicScene];
    const stepDuration = 60 / cfg.bpm / cfg.stepSubdivision;
    const scheduleAheadTime = 0.14;

    // Catch up cleanly if tab paused
    if (this.nextNoteTime < ctx.currentTime - 0.3) {
      this.nextNoteTime = ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < ctx.currentTime + scheduleAheadTime) {
      this.scheduleMusicStep(this.currentStep, this.nextNoteTime, stepDuration, cfg);
      this.nextNoteTime += stepDuration;
      this.currentStep = (this.currentStep + 1) % 32;
    }
  }

  private scheduleMusicStep(
    step: number,
    time: number,
    stepDur: number,
    cfg: MusicConfig
  ): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    const i = step % 16;
    const bar2 = step >= 16;
    const isMenu = this.musicScene === 'MENU';
    const isClutch = this.musicScene === 'CLUTCH';

    // 1. Kick drum
    const kickHit = isMenu
      ? i === 0 || i === 5 || i === 8 || i === 11
      : isClutch
        ? i % 2 === 0 && (i === 0 || i === 4 || i === 6 || i === 8 || i === 12 || i === 14)
        : i === 0 || i === 3 || i === 6 || i === 8 || i === 10 || i === 14;
    if (kickHit) {
      this.scheduleMusicTone(138, 42, 0.18, 'sine', isMenu ? 0.5 : 0.65, time);
      this.scheduleMusicTone(80, 38, 0.12, 'triangle', 0.2, time);
    }

    // 2. Snare / Rimshot on 4 & 12 (+ hype fill on bar 2 step 15)
    if (i === 4 || i === 12 || (bar2 && !isMenu && i === 15)) {
      const snareVol = i === 15 ? 0.25 : isMenu ? 0.28 : 0.42;
      this.scheduleMusicNoise(0.13, isMenu ? 1400 : 1850, 0.85, snareVol, time);
      this.scheduleMusicTone(205, 96, 0.09, 'triangle', snareVol * 0.65, time);
    }

    // 3. Hi-hat groove
    const hatHit = isClutch ? true : i % 2 === 1;
    if (hatHit) {
      const hatVol = i % 2 === 1 ? (isClutch ? 0.17 : 0.13) : 0.07;
      this.scheduleMusicNoise(0.042, 6800, 2.2, hatVol, time, i % 4 === 1 ? -0.25 : 0.25);
    }

    // 4. Bassline (warm sub + filtered harmonic)
    const bassFreq = cfg.bassPattern[i];
    if (bassFreq > 0) {
      const dur = Math.min(stepDur * 1.15, 0.26);
      this.scheduleMusicTone(bassFreq, bassFreq * 0.99, dur, 'triangle', 0.34, time);
      this.scheduleMusicTone(bassFreq * 2, bassFreq * 1.98, dur * 0.8, 'sawtooth', 0.11, time);
    }

    // 5. Hammond Stadium Organ Chords (warm detuned sine+triangle chorus!)
    const chord = cfg.organChords[i];
    if (chord && chord.length > 0) {
      const chordDur = isMenu ? stepDur * 3.4 : stepDur * 2.2;
      chord.forEach((f, idx) => {
        const pan = idx === 0 ? -0.25 : idx === 1 ? 0.25 : 0;
        this.scheduleMusicTone(f, f, chordDur, 'sine', 0.11, time, pan);
        this.scheduleMusicTone(f * 1.003, f * 1.003, chordDur, 'triangle', 0.055, time, -pan);
      });
    }

    // 6. Arena Brass / Rhodes Lead Motif
    const leadFreq = cfg.leadPattern[i];
    if (leadFreq > 0) {
      const leadTone: OscillatorType = isMenu ? 'sine' : 'triangle';
      const pan = bar2 ? -0.18 : 0.18;
      this.scheduleMusicTone(
        leadFreq,
        leadFreq,
        Math.min(stepDur * 0.95, 0.2),
        leadTone,
        isClutch ? 0.17 : 0.13,
        time,
        pan
      );
    }

    // 7. Stadium "CLAP!" hype on bar beats during intense gameplay
    if (!isMenu && this.musicScene !== 'REPLAY' && (i === 4 || i === 12)) {
      this.scheduleMusicNoise(0.08, 1250, 1.1, 0.11, time + 0.012, bar2 ? 0.35 : -0.35);
    }
  }

  private scheduleMusicTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    absTime: number,
    pan = 0
  ): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, absTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), absTime + duration);
    }
    gain.gain.setValueAtTime(0.001, absTime);
    gain.gain.linearRampToValueAtTime(volume, absTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, absTime + duration);

    osc.connect(gain);
    if (pan !== 0 && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, absTime);
      gain.connect(panner);
      panner.connect(bus);
    } else {
      gain.connect(bus);
    }
    osc.start(absTime);
    osc.stop(absTime + duration + 0.015);
  }

  private scheduleMusicNoise(
    duration: number,
    filterFreq: number,
    q: number,
    volume: number,
    absTime: number,
    pan = 0
  ): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;

    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (duration * 0.35)));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, absTime);
    filter.Q.setValueAtTime(q, absTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, absTime);
    gain.gain.exponentialRampToValueAtTime(0.001, absTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    if (pan !== 0 && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, absTime);
      gain.connect(panner);
      panner.connect(bus);
    } else {
      gain.connect(bus);
    }
    noise.start(absTime);
  }

  private scheduleTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    pan = 0
  ): void {
    const ctx = this.getContext();
    const bus = this.sfxBus;
    if (!ctx || !bus) return;

    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    gain.gain.setValueAtTime(Math.max(0.001, volume), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    if (pan !== 0 && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, t);
      gain.connect(panner);
      panner.connect(bus);
    } else {
      gain.connect(bus);
    }

    osc.start(t);
    osc.stop(t + duration + 0.015);
  }

  private scheduleNoise(
    duration: number,
    filterFreq: number,
    q: number,
    volume: number,
    delay = 0,
    pan = 0
  ): void {
    const ctx = this.getContext();
    const bus = this.sfxBus;
    if (!ctx || !bus) return;

    const t = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (duration * 0.35)));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.setValueAtTime(q, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(filter);
    filter.connect(gain);
    if (pan !== 0 && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, t);
      gain.connect(panner);
      panner.connect(bus);
    } else {
      gain.connect(bus);
    }
    noise.start(t);
  }

  public playCrowdCheer(intensity = 0.85, delay = 0): void {
    const ctx = this.getContext();
    const bus = this.masterGain; // Direct to master (already stadium-wide stereo!)
    if (!ctx || !bus) return;

    const nowMs = Date.now();
    if (nowMs - this.lastCrowdAt < 450 && delay === 0) return;
    if (delay === 0) this.lastCrowdAt = nowMs;

    const clamped = Math.max(0.3, Math.min(1.3, intensity));
    const dur = 0.85 + clamped * 0.75;
    const t = ctx.currentTime + delay;

    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        // Swell envelope: rapid excitement rise + lingering stadium roar
        const norm = i / bufferSize;
        const env = norm < 0.16 ? norm / 0.16 : Math.pow(1 - (norm - 0.16) / 0.84, 1.35);
        data[i] = (b0 + b1 + b2 + white * 0.12) * env * 0.45;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    // Warm vocal-formant stadium filter sweep
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(750, t);
    formant.frequency.exponentialRampToValueAtTime(1450, t + dur * 0.35);
    formant.frequency.exponentialRampToValueAtTime(900, t + dur);
    formant.Q.setValueAtTime(0.85, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.38 * clamped, t);
    gain.gain.exponentialRampToValueAtTime(0.002, t + dur);

    src.connect(formant);
    formant.connect(gain);
    gain.connect(bus);
    if (this.reverbSend) gain.connect(this.reverbSend);
    src.start(t);

    // Excitement arena claps + whistle pop on big cheers
    if (clamped >= 0.8) {
      [0.08, 0.2, 0.34].forEach((d, idx) => {
        this.scheduleNoise(0.08, 2100 + idx * 240, 1.0, 0.14 * clamped, delay + d, idx % 2 === 0 ? -0.45 : 0.45);
      });
    }
  }

  public playCrowdGroan(delay = 0): void {
    const ctx = this.getContext();
    const bus = this.masterGain;
    if (!ctx || !bus) return;

    const dur = 0.78;
    const t = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < bufferSize; i++) {
        const norm = i / bufferSize;
        const env = norm < 0.18 ? norm / 0.18 : Math.pow(1 - (norm - 0.18) / 0.82, 1.2);
        const w = Math.random() * 2 - 1;
        lp = lp * 0.7 + w * 0.3;
        data[i] = lp * env * 0.42;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, t);
    filter.frequency.exponentialRampToValueAtTime(320, t + dur);
    filter.Q.setValueAtTime(1.4, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.002, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    if (this.reverbSend) gain.connect(this.reverbSend);
    src.start(t);
  }

  private cancelSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech API errors
      }
    }
  }

  public speakShout(text: string, pitch = 1.0, rate = 1.12): void {
    if (this.muted || !this.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = Date.now();
    if (now - this.lastVoiceAt < 850) return;
    this.lastVoiceAt = now;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.pitch = Math.max(0.5, Math.min(1.8, pitch));
      utter.rate = Math.max(0.7, Math.min(1.5, rate));
      utter.volume = 0.72;
      window.speechSynthesis.speak(utter);
    } catch {
      // Safe fallback when SpeechSynthesis is unavailable
    }
  }

  public playClick(): void {
    this.scheduleTone(620, 380, 0.055, 'triangle', 0.14);
    this.scheduleNoise(0.03, 2800, 1.8, 0.06, 0);
  }

  public playSneakerSqueak(delay = 0): void {
    // Authentic multi-chirp basketball sneaker rubber grip on polished maple
    this.scheduleTone(1680, 2240, 0.055, 'sine', 0.08, delay, -0.2);
    this.scheduleTone(2120, 1490, 0.05, 'sine', 0.075, delay + 0.048, 0.2);
    this.scheduleNoise(0.045, 3400, 2.8, 0.045, delay);
  }

  public playCorrect(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.scheduleTone(freq, freq, 0.22, 'triangle', 0.15, i * 0.052, (i - 1.5) * 0.18);
    });
  }

  public playWrong(): void {
    this.scheduleTone(205, 122, 0.3, 'sawtooth', 0.16);
    this.scheduleTone(152, 98, 0.28, 'square', 0.08, 0.07);
    this.playCrowdGroan(0.18);
  }

  public playSwish(delay = 0): void {
    // Crisp nylon net whip + clean arc shimmer
    this.scheduleNoise(0.28, 2850, 1.25, 0.38, delay);
    this.scheduleNoise(0.16, 4800, 1.7, 0.2, delay + 0.04);
    this.scheduleTone(940, 1240, 0.14, 'triangle', 0.13, delay + 0.05);
  }

  public playShoot(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(280, 560, 0.14, 'sine', 0.14, 0.05);
    this.scheduleNoise(0.14, 1400, 1.0, 0.18, 0.06);
    this.playSwish(0.75);
    this.playCrowdCheer(0.62, 0.8);
  }

  public playThreePoint(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(320, 680, 0.16, 'sine', 0.16, 0.05);
    this.scheduleNoise(0.16, 1600, 1.0, 0.2, 0.06);
    this.playSwish(0.78);
    this.scheduleTone(659.25, 659.25, 0.2, 'triangle', 0.17, 0.88, -0.2);
    this.scheduleTone(987.77, 987.77, 0.3, 'triangle', 0.19, 0.98, 0.2);
    this.playCrowdCheer(0.95, 0.82);
  }

  public playLayup(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(160, 75, 0.09, 'sine', 0.22, 0.12);
    // Backboard glass kiss
    this.scheduleTone(440, 260, 0.09, 'triangle', 0.2, 0.52);
    this.playSwish(0.78);
    this.playCrowdCheer(0.65, 0.82);
  }

  public playDunk(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(140, 65, 0.09, 'sine', 0.24, 0.14);
    // Sub-bass arena slam + breakaway rim spring rattle
    this.scheduleTone(195, 38, 0.38, 'sine', 0.46, 0.62);
    this.scheduleTone(125, 34, 0.34, 'sawtooth', 0.18, 0.62);
    this.scheduleNoise(0.24, 950, 0.9, 0.34, 0.62);
    this.scheduleTone(430, 215, 0.16, 'triangle', 0.22, 0.7);
    this.scheduleTone(590, 340, 0.12, 'triangle', 0.15, 0.76);
    this.playSwish(0.78);
    this.playCrowdCheer(1.12, 0.72);
    this.duckMusic(1.1, 0.5);
  }

  public playDribble(): void {
    this.playSneakerSqueak(0);
    [0.08, 0.34, 0.6, 0.86].forEach((d, i) => {
      // Leather basketball hollow bounce + maple floor slap
      this.scheduleTone(170, 62, 0.11, 'sine', 0.28, d, i % 2 === 0 ? -0.12 : 0.12);
      this.scheduleNoise(0.04, 1100, 1.4, 0.12, d);
    });
  }

  public playPass(): void {
    this.scheduleNoise(0.18, 1750, 1.2, 0.24, 0.05);
    this.scheduleTone(310, 490, 0.12, 'triangle', 0.14, 0.05);
    this.scheduleTone(142, 70, 0.1, 'sine', 0.26, 0.72);
  }

  public playSteal(): void {
    this.playSneakerSqueak(0);
    this.scheduleNoise(0.16, 2200, 1.5, 0.28, 0.16);
    this.scheduleTone(2450, 2700, 0.1, 'sine', 0.12, 0.42);
    this.scheduleTone(587.33, 880, 0.18, 'triangle', 0.16, 0.54);
    this.playCrowdCheer(0.72, 0.48);
  }

  public playBlock(): void {
    this.playSneakerSqueak(0);
    // Heavy mid-air swat slap
    this.scheduleNoise(0.17, 1200, 0.8, 0.44, 0.36);
    this.scheduleTone(215, 50, 0.3, 'sine', 0.46, 0.36);
    // Rejection power chime + crowd gasp/roar!
    this.scheduleTone(392.0, 523.25, 0.2, 'triangle', 0.2, 0.55);
    this.scheduleTone(783.99, 783.99, 0.24, 'triangle', 0.16, 0.65);
    this.playCrowdCheer(0.95, 0.44);
  }

  public playSuperShoot(): void {
    this.duckMusic(1.3, 0.4);
    this.playSneakerSqueak(0);
    this.scheduleTone(220, 880, 0.32, 'sawtooth', 0.16, 0.04);
    this.scheduleTone(330, 1320, 0.32, 'triangle', 0.14, 0.06);
    this.scheduleTone(200, 55, 0.28, 'sine', 0.36, 0.34);
    this.scheduleNoise(0.35, 1900, 1.1, 0.28, 0.34);
    this.playSwish(0.86);
    this.scheduleTone(523.25, 523.25, 0.26, 'triangle', 0.2, 0.94, -0.25);
    this.scheduleTone(659.25, 659.25, 0.26, 'triangle', 0.18, 1.0, 0.25);
    this.scheduleTone(783.99, 783.99, 0.3, 'triangle', 0.2, 1.06, -0.15);
    this.scheduleTone(1046.5, 1046.5, 0.38, 'sine', 0.22, 1.12, 0.15);
    this.playCrowdCheer(1.18, 0.86);
  }

  public playShadowPhantom(): void {
    this.playSneakerSqueak(0);
    this.scheduleNoise(0.28, 3200, 2.2, 0.22, 0.04, -0.35);
    this.scheduleTone(660, 240, 0.26, 'sine', 0.16, 0.05, 0.35);
    this.scheduleTone(880, 440, 0.22, 'triangle', 0.12, 0.18);
    this.scheduleNoise(0.18, 2200, 1.4, 0.22, 0.42);
    this.playSwish(0.88);
    this.scheduleTone(587.33, 880, 0.26, 'sine', 0.18, 0.94);
    this.playCrowdCheer(0.95, 0.88);
  }

  public playBullMeteorDunk(): void {
    this.duckMusic(1.5, 0.38);
    this.playSneakerSqueak(0);
    this.scheduleTone(98, 48, 0.24, 'sawtooth', 0.22, 0.02);
    this.scheduleTone(980, 160, 0.58, 'sawtooth', 0.14, 0.14);
    this.scheduleNoise(0.45, 1400, 0.85, 0.24, 0.16);
    this.scheduleTone(165, 30, 0.65, 'sine', 0.52, 0.72);
    this.scheduleTone(110, 28, 0.55, 'sawtooth', 0.28, 0.74);
    this.scheduleNoise(0.55, 650, 0.65, 0.46, 0.72);
    this.playSwish(0.92);
    this.scheduleTone(392, 523.25, 0.28, 'triangle', 0.2, 1.02);
    this.playCrowdCheer(1.22, 0.86);
  }

  public playWhiteSnipeLaser(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(1320, 1320, 0.07, 'sine', 0.14, 0.05);
    this.scheduleTone(1760, 1760, 0.07, 'sine', 0.14, 0.15);
    this.scheduleTone(2349, 2637, 0.14, 'triangle', 0.15, 0.26);
    this.scheduleTone(1900, 420, 0.24, 'sawtooth', 0.14, 0.4);
    this.scheduleNoise(0.24, 3400, 1.5, 0.24, 0.4);
    this.playSwish(0.82);
    this.scheduleTone(783.99, 783.99, 0.24, 'triangle', 0.18, 0.9);
    this.scheduleTone(1174.66, 1174.66, 0.32, 'sine', 0.2, 0.98);
    this.playCrowdCheer(1.05, 0.82);
  }

  public playFoodieEatBall(): void {
    this.scheduleTone(95, 36, 0.2, 'sine', 0.36, 0);
    this.scheduleTone(88, 34, 0.2, 'sine', 0.36, 0.22);
    this.scheduleTone(240, 680, 0.14, 'triangle', 0.22, 0.42);
    this.scheduleTone(540, 120, 0.18, 'sine', 0.28, 0.56);
    this.scheduleNoise(0.14, 1100, 1.1, 0.24, 0.48);
    this.scheduleTone(115, 48, 0.32, 'sawtooth', 0.22, 0.78);
    this.scheduleTone(260, 1180, 0.18, 'triangle', 0.24, 1.06);
    this.scheduleNoise(0.24, 2100, 1.2, 0.32, 1.06);
    this.playSwish(1.38);
    this.scheduleTone(523.25, 523.25, 0.24, 'triangle', 0.18, 1.44);
    this.scheduleTone(783.99, 783.99, 0.3, 'sine', 0.2, 1.52);
    this.playCrowdCheer(1.0, 1.38);
  }

  public playFoodTowerFartLaunch(): void {
    this.duckMusic(1.5, 0.45);
    [0, 0.08, 0.16, 0.24, 0.32].forEach((d, idx) => {
      this.scheduleTone(320 + idx * 90, 440 + idx * 110, 0.07, 'triangle', 0.16, d);
    });
    [0.44, 0.56, 0.68].forEach((d) => {
      this.scheduleTone(460, 140, 0.1, 'sine', 0.24, d);
      this.scheduleNoise(0.08, 1100, 1.2, 0.2, d);
    });
    this.scheduleTone(95, 52, 0.26, 'sawtooth', 0.2, 0.82);
    this.scheduleTone(135, 58, 0.52, 'sawtooth', 0.34, 1.04);
    this.scheduleTone(92, 46, 0.52, 'square', 0.16, 1.04);
    this.scheduleNoise(0.54, 480, 0.9, 0.38, 1.04);
    this.scheduleTone(240, 1240, 0.45, 'triangle', 0.16, 1.08);
    this.scheduleTone(185, 42, 0.32, 'sine', 0.4, 1.58);
    this.playSwish(1.62);
    this.scheduleTone(587.33, 587.33, 0.25, 'triangle', 0.18, 1.66);
    this.scheduleTone(880, 880, 0.32, 'sine', 0.2, 1.74);
    this.playCrowdCheer(1.15, 1.56);
  }

  public playBaldyBounceOffFoodie(): void {
    this.scheduleTone(2900, 2750, 0.1, 'sine', 0.15, 0);
    this.scheduleNoise(0.16, 2100, 1.1, 0.22, 0.14);
    [0.34, 0.5, 0.66, 0.82].forEach((t, idx) => {
      this.scheduleTone(110, 390 + idx * 45, 0.16, 'sine', 0.34, t, idx % 2 === 0 ? -0.3 : 0.3);
      this.scheduleTone(180, 72, 0.12, 'triangle', 0.24, t + 0.02);
    });
    this.scheduleTone(523.25, 659.25, 0.18, 'triangle', 0.16, 1.08);
    this.scheduleTone(783.99, 783.99, 0.26, 'sine', 0.18, 1.2);
    this.playCrowdCheer(0.9, 0.85);
  }

  public playSamuraiSlice(): void {
    this.duckMusic(1.3, 0.4);
    this.scheduleTone(98, 42, 0.24, 'sine', 0.36, 0);
    this.scheduleNoise(0.2, 4200, 2.2, 0.26, 0.24);
    this.scheduleTone(1480, 2960, 0.22, 'triangle', 0.18, 0.24, -0.2);
    this.scheduleTone(2217, 3520, 0.18, 'sine', 0.14, 0.28, 0.2);
    this.scheduleNoise(0.14, 2800, 1.4, 0.32, 0.52);
    this.scheduleTone(880, 240, 0.16, 'sawtooth', 0.18, 0.52);
    this.playSwish(1.02);
    this.playSwish(1.16);
    this.scheduleTone(587.33, 587.33, 0.28, 'triangle', 0.16, 1.2);
    this.scheduleTone(880, 880, 0.34, 'sine', 0.18, 1.28);
    this.scheduleTone(1174.66, 1174.66, 0.38, 'sine', 0.14, 1.36);
    this.playCrowdCheer(1.1, 1.05);
  }

  public playUfoSummon(): void {
    this.scheduleTone(260, 740, 0.28, 'sine', 0.18, 0, -0.3);
    this.scheduleTone(740, 420, 0.28, 'triangle', 0.14, 0.24, 0.3);
    this.scheduleTone(110, 82, 0.55, 'sawtooth', 0.14, 0.05);
    this.scheduleNoise(0.24, 3400, 1.8, 0.16, 0.08);
  }

  public playUfoTractorBeam(): void {
    this.scheduleTone(330, 880, 0.26, 'sine', 0.18, 0);
    this.scheduleTone(495, 1174, 0.24, 'triangle', 0.14, 0.08);
    this.scheduleTone(660, 1320, 0.22, 'sine', 0.15, 0.16);
    this.scheduleNoise(0.22, 2600, 2.2, 0.18, 0.04);
  }

  public playUfoShot(): void {
    this.scheduleTone(1350, 220, 0.24, 'sawtooth', 0.16, 0);
    this.scheduleTone(980, 310, 0.22, 'triangle', 0.16, 0.04);
    this.scheduleNoise(0.2, 3200, 1.6, 0.22, 0.02);
    this.playSwish(0.55);
    this.scheduleTone(523.25, 523.25, 0.24, 'sine', 0.18, 0.62);
    this.scheduleTone(783.99, 783.99, 0.28, 'triangle', 0.18, 0.68);
    this.scheduleTone(1046.5, 1046.5, 0.34, 'sine', 0.16, 0.74);
    this.playCrowdCheer(1.08, 0.58);
  }

  public playChainsawDashSaw(): void {
    this.scheduleTone(92, 185, 0.24, 'sawtooth', 0.24, 0);
    this.scheduleTone(138, 290, 0.22, 'sawtooth', 0.18, 0.2);
    this.scheduleNoise(0.28, 1900, 1.1, 0.24, 0.05);
    this.playSneakerSqueak(0.32);
    this.scheduleTone(340, 920, 0.22, 'triangle', 0.18, 0.45);
    this.scheduleNoise(0.2, 2600, 1.3, 0.22, 0.48);
    this.playSwish(0.95);
    this.scheduleTone(587.33, 587.33, 0.24, 'sawtooth', 0.12, 1.02);
    this.scheduleTone(880, 880, 0.3, 'triangle', 0.18, 1.06);
    this.playCrowdCheer(1.1, 0.96);
  }

  public playAlienBaldyBeamDunk(): void {
    this.duckMusic(1.4, 0.4);
    this.scheduleTone(1180, 320, 0.28, 'sawtooth', 0.16, 0);
    this.scheduleTone(660, 1480, 0.26, 'sine', 0.16, 0.06);
    this.scheduleNoise(0.22, 3200, 1.8, 0.18, 0.08);
    this.scheduleTone(2850, 2650, 0.12, 'sine', 0.18, 0.36);
    this.scheduleTone(145, 58, 0.24, 'sawtooth', 0.24, 0.44);
    this.scheduleTone(195, 38, 0.38, 'sine', 0.45, 0.92);
    this.scheduleNoise(0.26, 950, 0.9, 0.34, 0.92);
    this.playSwish(1.04);
    this.scheduleTone(523.25, 783.99, 0.28, 'triangle', 0.18, 1.12);
    this.playCrowdCheer(1.16, 0.98);
  }

  public playCaroKannDestroyer(): void {
    this.duckMusic(1.6, 0.32);
    this.speakShout('My gambit! My legacy!', 0.72, 1.05);
    this.scheduleTone(140, 290, 0.24, 'sawtooth', 0.18, 0.02);
    this.scheduleTone(420, 620, 0.22, 'triangle', 0.16, 0.04);
    this.scheduleTone(185, 360, 0.28, 'sawtooth', 0.2, 0.34);
    this.scheduleTone(540, 820, 0.24, 'triangle', 0.18, 0.36);
    this.scheduleNoise(0.26, 2600, 1.4, 0.2, 0.34);
    this.scheduleTone(170, 28, 0.56, 'sine', 0.5, 0.78);
    this.scheduleTone(115, 32, 0.44, 'sawtooth', 0.26, 0.79);
    this.scheduleNoise(0.42, 3100, 0.85, 0.38, 0.78);
    this.scheduleNoise(0.45, 1100, 0.75, 0.42, 0.8);
    this.scheduleTone(1320, 480, 0.2, 'triangle', 0.16, 0.88, -0.35);
    this.scheduleTone(1760, 620, 0.18, 'sine', 0.14, 0.96, 0.35);
    this.playSwish(1.38);
    this.scheduleTone(587.33, 587.33, 0.26, 'triangle', 0.18, 1.44);
    this.scheduleTone(880, 880, 0.34, 'sine', 0.2, 1.52);
    this.playCrowdCheer(1.25, 1.25);
  }

  public playTimeOutRageHalfCourt(): void {
    this.duckMusic(1.4, 0.4);
    this.speakShout('Time out!', 0.88, 1.2);
    this.scheduleTone(440, 220, 0.24, 'sawtooth', 0.2, 0);
    this.scheduleTone(88, 195, 0.34, 'sawtooth', 0.24, 0.08);
    this.scheduleNoise(0.28, 1800, 1.1, 0.24, 0.1);
    this.scheduleTone(220, 720, 0.28, 'sawtooth', 0.2, 0.45);
    this.scheduleNoise(0.28, 2400, 1.0, 0.28, 0.45);
    this.playSwish(1.12);
    this.scheduleTone(523.25, 523.25, 0.24, 'triangle', 0.2, 1.18);
    this.scheduleTone(1046.5, 1046.5, 0.34, 'sine', 0.22, 1.24);
    this.playCrowdCheer(1.18, 1.12);
  }

  public playTimeOutThrowAtBaldy(): void {
    this.duckMusic(1.5, 0.4);
    this.speakShout('Time out!', 0.85, 1.22);
    this.scheduleTone(440, 220, 0.22, 'sawtooth', 0.2, 0);
    [0.14, 0.3, 0.46].forEach((d) => {
      this.scheduleTone(165, 62, 0.1, 'sine', 0.26, d);
    });
    this.scheduleTone(320, 95, 0.28, 'sawtooth', 0.22, 0.62);
    this.scheduleNoise(0.32, 900, 0.85, 0.38, 0.88);
    this.scheduleTone(145, 36, 0.36, 'sine', 0.46, 0.88);
    this.scheduleTone(2850, 2600, 0.12, 'sine', 0.18, 1.14);
    this.scheduleTone(2950, 2750, 0.14, 'sine', 0.18, 1.3);
    this.playCrowdCheer(0.9, 0.92);
  }

  public playBaldyBattleClash(): void {
    this.scheduleTone(190 + Math.random() * 140, 420, 0.08, 'sawtooth', 0.16, 0, (Math.random() - 0.5) * 0.5);
    this.scheduleNoise(0.06, 2200, 1.2, 0.18, 0);
  }

  public playBaldyBattleWin(): void {
    this.duckMusic(1.3, 0.45);
    this.scheduleTone(160, 42, 0.32, 'sine', 0.42, 0);
    this.scheduleNoise(0.28, 1600, 0.9, 0.34, 0.02);
    this.playSwish(0.42);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.scheduleTone(f, f, 0.28, 'triangle', 0.18, 0.48 + idx * 0.06);
    });
    this.playCrowdCheer(1.25, 0.35);
  }

  public playBaldyBattleLose(): void {
    this.scheduleTone(180, 40, 0.38, 'sine', 0.46, 0);
    this.scheduleTone(240, 95, 0.34, 'sawtooth', 0.22, 0.08);
    this.scheduleTone(2900, 2400, 0.24, 'sine', 0.16, 0.22);
    this.playCrowdGroan(0.2);
  }

  public playBaldyCloneSummon(): void {
    this.scheduleTone(2950, 2750, 0.11, 'sine', 0.18, 0);
    this.scheduleTone(3100, 2850, 0.14, 'sine', 0.18, 0.12);
    this.scheduleNoise(0.24, 2400, 1.2, 0.3, 0.16);
    this.scheduleTone(165, 52, 0.28, 'sawtooth', 0.26, 0.18);
    this.scheduleTone(110, 38, 0.34, 'sine', 0.42, 0.24);
  }

  public playGoatChemCross(): void {
    this.duckMusic(1.5, 0.4);
    this.playSneakerSqueak(0);
    this.scheduleTone(160, 68, 0.1, 'sine', 0.28, 0.05);
    this.playSneakerSqueak(0.18);
    this.scheduleTone(175, 72, 0.1, 'sine', 0.28, 0.22);
    this.scheduleNoise(0.18, 2100, 1.3, 0.25, 0.36);
    this.scheduleTone(340, 620, 0.14, 'triangle', 0.16, 0.36);
    this.scheduleTone(150, 75, 0.1, 'sine', 0.24, 0.56);
    [0.62, 0.7, 0.78, 0.86].forEach((d, idx) => {
      this.scheduleTone(440 + idx * 180, 760 + idx * 220, 0.09, 'sine', 0.15, d);
    });
    this.scheduleNoise(0.28, 1450, 0.9, 0.28, 0.74);
    this.scheduleTone(185, 58, 0.3, 'sawtooth', 0.18, 0.74);
    this.scheduleTone(520, 1180, 0.2, 'triangle', 0.18, 1.04);
    this.playSwish(1.42);
    this.scheduleTone(587.33, 587.33, 0.26, 'triangle', 0.2, 1.48);
    this.scheduleTone(880, 880, 0.3, 'sine', 0.2, 1.54);
    this.scheduleTone(1174.66, 1174.66, 0.38, 'triangle', 0.18, 1.6);
    this.playCrowdCheer(1.2, 1.4);
  }

  public playMaestroCue(maestro: MaestroCueId): void {
    if (maestro === 'BEHIND_SHADOW') {
      this.scheduleNoise(0.18, 2800, 1.8, 0.18, 0);
      this.scheduleTone(392, 587.33, 0.18, 'sine', 0.14, 0.04);
    } else if (maestro === 'CHARGING_BULL') {
      this.scheduleTone(130, 65, 0.22, 'sawtooth', 0.18, 0);
      this.scheduleTone(196, 98, 0.24, 'sine', 0.24, 0.04);
    } else if (maestro === 'FOODIE') {
      this.scheduleTone(92, 38, 0.24, 'sine', 0.34, 0);
      this.scheduleTone(330, 523.25, 0.14, 'triangle', 0.16, 0.12);
    } else if (maestro === 'RETIRED_SAMURAI') {
      this.scheduleTone(95, 44, 0.2, 'sine', 0.3, 0);
      this.scheduleTone(1760, 2637, 0.16, 'triangle', 0.14, 0.06);
    } else if (maestro === 'TALL_ALIEN') {
      this.scheduleTone(392, 784, 0.18, 'sine', 0.16, 0);
      this.scheduleTone(784, 523.25, 0.22, 'triangle', 0.14, 0.12);
      this.scheduleTone(110, 92, 0.32, 'sawtooth', 0.12, 0);
    } else if (maestro === 'CHAINSAW_DASHER') {
      this.scheduleTone(88, 210, 0.22, 'sawtooth', 0.2, 0);
      this.scheduleNoise(0.18, 1750, 1.2, 0.18, 0.02);
    } else if (maestro === 'THE_GOAT') {
      this.scheduleTone(523.25, 523.25, 0.16, 'triangle', 0.18, 0);
      this.scheduleTone(783.99, 783.99, 0.22, 'triangle', 0.18, 0.08);
      this.scheduleTone(1046.5, 1046.5, 0.3, 'sine', 0.16, 0.16);
    } else {
      this.scheduleTone(1174.66, 1567.98, 0.1, 'sine', 0.14, 0);
      this.scheduleTone(1760, 1760, 0.14, 'triangle', 0.12, 0.09);
    }
  }

  public playRimClang(delay = 0): void {
    // Hollow iron rim double-bounce clank
    this.scheduleTone(360, 185, 0.16, 'triangle', 0.26, delay);
    this.scheduleTone(510, 260, 0.12, 'square', 0.09, delay + 0.02);
    this.scheduleTone(325, 170, 0.14, 'triangle', 0.18, delay + 0.18);
  }

  public playMoveFail(): void {
    this.playWrong();
    this.playRimClang(0.45);
  }

  public playBuzzer(): void {
    this.duckMusic(1.2, 0.25);
    // Authentic multi-harmonic arena shot-clock horn!
    this.scheduleTone(110, 106, 0.85, 'sawtooth', 0.26, 0, -0.15);
    this.scheduleTone(138.59, 134, 0.85, 'sawtooth', 0.2, 0, 0.15);
    this.scheduleTone(220, 212, 0.78, 'square', 0.1, 0);
  }

  public playReplayStinger(): void {
    this.scheduleNoise(0.22, 2200, 1.4, 0.2, 0);
    this.scheduleTone(440, 659.25, 0.16, 'triangle', 0.14, 0.03);
    this.scheduleTone(659.25, 880, 0.18, 'sine', 0.12, 0.1);
  }

  public playInjury(): void {
    this.scheduleTone(130, 52, 0.24, 'sine', 0.36, 0);
    this.scheduleNoise(0.2, 700, 0.9, 0.28, 0);
    this.scheduleTone(2700, 2550, 0.16, 'sine', 0.16, 0.14);
    this.scheduleTone(2650, 2300, 0.22, 'sine', 0.15, 0.34);
    this.playCrowdGroan(0.24);
  }

  public playRecover(): void {
    this.scheduleTone(523.25, 659.25, 0.14, 'sine', 0.15, 0);
    this.scheduleTone(659.25, 783.99, 0.14, 'sine', 0.15, 0.1);
    this.scheduleTone(1046.5, 1046.5, 0.26, 'triangle', 0.16, 0.2);
  }

  public playHussHussHuss(): void {
    this.speakShout('Huss! Huss! Huss!', 1.05, 1.32);
    [0, 0.24, 0.48].forEach((d, idx) => {
      this.playSneakerSqueak(d);
      this.scheduleTone(140 + idx * 35, 65, 0.14, 'sine', 0.28, d);
      this.scheduleNoise(0.11, 2300 + idx * 350, 1.4, 0.22, d + 0.03);
    });
    this.scheduleNoise(0.16, 1500, 0.7, 0.38, 0.68);
    this.scheduleTone(290, 95, 0.22, 'sawtooth', 0.22, 0.68);
    this.playSwish(1.06);
    this.scheduleTone(587.33, 587.33, 0.22, 'triangle', 0.18, 1.12);
    this.scheduleTone(880, 880, 0.3, 'sine', 0.2, 1.2);
    this.playCrowdCheer(1.12, 1.06);
  }

  public playBaldyKick(): void {
    this.duckMusic(1.8, 0.45);
    this.scheduleTone(2900, 2750, 0.1, 'sine', 0.16, 0);
    this.scheduleTone(2850, 2600, 0.12, 'sine', 0.16, 0.12);
    this.scheduleNoise(0.18, 2200, 1.1, 0.26, 0.22);

    for (let i = 0; i < 10; i++) {
      const t = 0.38 + i * 0.155;
      this.scheduleTone(190 + i * 16, 68, 0.12, 'sine', 0.36, t, i % 2 === 0 ? -0.35 : 0.35);
      this.scheduleNoise(0.08, 1200 + i * 90, 1.0, 0.26, t);
      this.scheduleTone(260 + i * 28, 480 + i * 32, 0.09, 'triangle', 0.14, t + 0.02);
    }

    this.scheduleTone(523.25, 659.25, 0.26, 'sine', 0.14, 2.02);
    this.scheduleTone(783.99, 783.99, 0.32, 'sine', 0.12, 2.15);
    this.playCrowdGroan(1.7);
  }

  public playCoachSachio(): void {
    this.scheduleTone(2400, 2800, 0.07, 'sine', 0.11, 0);
    this.scheduleTone(520, 680, 0.1, 'triangle', 0.12, 0.08);
  }

  public playIntroMusic(): void {
    this.setMusicScene('INTRO');
  }

  public stopIntroMusic(): void {
    if (this.musicScene === 'INTRO') {
      this.setMusicScene('OFF');
    }
  }

  public playCashPayout(delay = 0): void {
    this.scheduleNoise(0.09, 3600, 1.4, 0.18, delay);
    this.scheduleTone(1318.51, 1318.51, 0.12, 'triangle', 0.18, delay + 0.08);
    this.scheduleTone(2093.0, 2093.0, 0.38, 'sine', 0.22, delay + 0.16);
    this.scheduleTone(2637.02, 2637.02, 0.42, 'sine', 0.14, delay + 0.19);
  }

  public playVictoryCeremony(): void {
    this.duckMusic(1.8, 0.3);
    const fanfare = [
      { f: 523.25, d: 0.0, len: 0.18 },
      { f: 659.25, d: 0.13, len: 0.18 },
      { f: 783.99, d: 0.26, len: 0.2 },
      { f: 1046.5, d: 0.42, len: 0.65 },
    ];
    fanfare.forEach(({ f, d, len }) => {
      this.scheduleTone(f, f, len, 'triangle', 0.2, d, -0.2);
      this.scheduleTone(f * 1.004, f * 1.004, len, 'triangle', 0.16, d, 0.2);
      this.scheduleTone(f * 0.5, f * 0.5, len, 'sawtooth', 0.08, d);
    });
    this.playCrowdCheer(1.3, 0.28);
    this.playCashPayout(0.85);
  }

  public playTick(): void {
    this.scheduleTone(920, 860, 0.042, 'sine', 0.085);
  }
}

export const sound = new SoundEngine();
