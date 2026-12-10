class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.getContext();
  }

  private scheduleTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  private scheduleNoise(
    duration: number,
    filterFreq: number,
    q: number,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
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
    gain.connect(ctx.destination);
    noise.start(t);
  }

  public playClick(): void {
    this.scheduleTone(540, 340, 0.06, 'triangle', 0.14);
  }

  public playSneakerSqueak(delay = 0): void {
    this.scheduleTone(1650, 2100, 0.06, 'sine', 0.08, delay);
    this.scheduleTone(2050, 1450, 0.05, 'sine', 0.07, delay + 0.055);
  }

  public playCorrect(): void {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      this.scheduleTone(freq, freq, 0.2, 'sine', 0.16, i * 0.06);
    });
  }

  public playWrong(): void {
    this.scheduleTone(210, 130, 0.28, 'sawtooth', 0.16);
    this.scheduleTone(160, 105, 0.26, 'square', 0.08, 0.08);
  }

  public playSwish(delay = 0): void {
    this.scheduleNoise(0.28, 2500, 1.3, 0.38, delay);
    this.scheduleTone(880, 1174, 0.14, 'triangle', 0.12, delay + 0.06);
  }

  public playShoot(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(280, 560, 0.14, 'sine', 0.14, 0.05);
    this.scheduleNoise(0.14, 1400, 1.0, 0.18, 0.06);
    this.playSwish(0.75);
  }

  public playThreePoint(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(320, 680, 0.16, 'sine', 0.16, 0.05);
    this.scheduleNoise(0.16, 1600, 1.0, 0.2, 0.06);
    this.playSwish(0.78);
    this.scheduleTone(659.25, 659.25, 0.18, 'triangle', 0.16, 0.88);
    this.scheduleTone(987.77, 987.77, 0.28, 'triangle', 0.18, 0.98);
  }

  public playLayup(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(160, 75, 0.09, 'sine', 0.22, 0.12);
    // Backboard glass tap
    this.scheduleTone(440, 260, 0.09, 'triangle', 0.2, 0.52);
    this.playSwish(0.78);
  }

  public playDunk(): void {
    this.playSneakerSqueak(0);
    this.scheduleTone(140, 65, 0.09, 'sine', 0.22, 0.14);
    // Big rim slam
    this.scheduleTone(190, 42, 0.34, 'sine', 0.42, 0.62);
    this.scheduleNoise(0.22, 950, 0.9, 0.32, 0.62);
    // Metallic rim rattle
    this.scheduleTone(410, 220, 0.14, 'triangle', 0.2, 0.7);
    this.playSwish(0.78);
  }

  public playDribble(): void {
    this.playSneakerSqueak(0);
    [0.08, 0.34, 0.6, 0.86].forEach((d) => {
      this.scheduleTone(165, 62, 0.1, 'sine', 0.26, d);
    });
  }

  public playPass(): void {
    this.scheduleNoise(0.18, 1700, 1.2, 0.24, 0.05);
    this.scheduleTone(300, 480, 0.12, 'triangle', 0.14, 0.05);
    // Catch thump
    this.scheduleTone(140, 70, 0.1, 'sine', 0.24, 0.72);
  }

  public playSteal(): void {
    this.playSneakerSqueak(0);
    // Quick swipe
    this.scheduleNoise(0.16, 2200, 1.5, 0.28, 0.16);
    // Whistle / takeover chime
    this.scheduleTone(2400, 2650, 0.1, 'sine', 0.12, 0.42);
    this.scheduleTone(587.33, 880, 0.18, 'triangle', 0.16, 0.54);
  }

  public playBlock(): void {
    this.playSneakerSqueak(0);
    // Heavy mid-air swat slap
    this.scheduleNoise(0.16, 1200, 0.8, 0.42, 0.36);
    this.scheduleTone(210, 52, 0.28, 'sine', 0.44, 0.36);
    // Crowd / rejection power chime
    this.scheduleTone(392.0, 523.25, 0.2, 'triangle', 0.2, 0.55);
    this.scheduleTone(783.99, 783.99, 0.24, 'triangle', 0.16, 0.65);
  }

  public playSuperShoot(): void {
    this.playSneakerSqueak(0);
    // Rising anime-arcade power charge
    this.scheduleTone(220, 880, 0.32, 'sawtooth', 0.16, 0.04);
    this.scheduleTone(330, 1320, 0.32, 'triangle', 0.14, 0.06);
    // Blazing meteor launch boom
    this.scheduleTone(200, 55, 0.28, 'sine', 0.34, 0.34);
    this.scheduleNoise(0.35, 1900, 1.1, 0.28, 0.34);
    // Explosive swish + triumphant arena chord
    this.playSwish(0.86);
    this.scheduleTone(523.25, 523.25, 0.26, 'triangle', 0.2, 0.94);
    this.scheduleTone(659.25, 659.25, 0.26, 'triangle', 0.18, 1.0);
    this.scheduleTone(783.99, 783.99, 0.3, 'triangle', 0.2, 1.06);
    this.scheduleTone(1046.5, 1046.5, 0.38, 'sine', 0.22, 1.12);
  }

  public playShadowPhantom(): void {
    this.playSneakerSqueak(0);
    // Ghostly phase shift + decoy shimmer
    this.scheduleNoise(0.28, 3200, 2.2, 0.22, 0.04);
    this.scheduleTone(660, 240, 0.26, 'sine', 0.16, 0.05);
    this.scheduleTone(880, 440, 0.22, 'triangle', 0.12, 0.18);
    // Phantom snap-release + net swish
    this.scheduleNoise(0.18, 2200, 1.4, 0.22, 0.42);
    this.playSwish(0.88);
    this.scheduleTone(587.33, 880, 0.26, 'sine', 0.18, 0.94);
  }

  public playBullMeteorDunk(): void {
    this.playSneakerSqueak(0);
    // Heavy rumble stomp & descending meteor whistle from orbit
    this.scheduleTone(98, 48, 0.24, 'sawtooth', 0.22, 0.02);
    this.scheduleTone(980, 160, 0.58, 'sawtooth', 0.14, 0.14);
    this.scheduleNoise(0.45, 1400, 0.85, 0.24, 0.16);
    // Cataclysmic meteor crater explosion + double shockwave bass
    this.scheduleTone(165, 30, 0.65, 'sine', 0.52, 0.72);
    this.scheduleTone(110, 28, 0.55, 'sawtooth', 0.28, 0.74);
    this.scheduleNoise(0.55, 650, 0.65, 0.46, 0.72);
    this.playSwish(0.92);
    this.scheduleTone(392, 523.25, 0.28, 'triangle', 0.2, 1.02);
  }

  public playWhiteSnipeLaser(): void {
    this.playSneakerSqueak(0);
    // Precision target lock-on beeps
    this.scheduleTone(1320, 1320, 0.07, 'sine', 0.14, 0.05);
    this.scheduleTone(1760, 1760, 0.07, 'sine', 0.14, 0.15);
    this.scheduleTone(2349, 2637, 0.14, 'triangle', 0.15, 0.26);
    // Hypersonic laser shot whoosh
    this.scheduleTone(1900, 420, 0.24, 'sawtooth', 0.14, 0.4);
    this.scheduleNoise(0.24, 3400, 1.5, 0.24, 0.4);
    // Pure laser swish + sniper chord
    this.playSwish(0.82);
    this.scheduleTone(783.99, 783.99, 0.24, 'triangle', 0.18, 0.9);
    this.scheduleTone(1174.66, 1174.66, 0.32, 'sine', 0.2, 0.98);
  }

  public playFoodieEatBall(): void {
    // Heavy stomp footsteps
    this.scheduleTone(95, 36, 0.2, 'sine', 0.36, 0);
    this.scheduleTone(88, 34, 0.2, 'sine', 0.36, 0.22);
    // Giant GULP & CHOMP!
    this.scheduleTone(240, 680, 0.14, 'triangle', 0.22, 0.42);
    this.scheduleTone(540, 120, 0.18, 'sine', 0.28, 0.56);
    this.scheduleNoise(0.14, 1100, 1.1, 0.24, 0.48);
    // Belly rumble & burp cannon spit!
    this.scheduleTone(115, 48, 0.32, 'sawtooth', 0.22, 0.78);
    this.scheduleTone(260, 1180, 0.18, 'triangle', 0.24, 1.06);
    this.scheduleNoise(0.24, 2100, 1.2, 0.32, 1.06);
    // Swish & triumphant gourmet chord
    this.playSwish(1.38);
    this.scheduleTone(523.25, 523.25, 0.24, 'triangle', 0.18, 1.44);
    this.scheduleTone(783.99, 783.99, 0.3, 'sine', 0.2, 1.52);
  }

  public playFoodTowerFartLaunch(): void {
    // 1. 5 stacked food layers popping up
    [0, 0.08, 0.16, 0.24, 0.32].forEach((d, idx) => {
      this.scheduleTone(320 + idx * 90, 440 + idx * 110, 0.07, 'triangle', 0.16, d);
    });
    // 2. Rapid devouring chomp-chomp-chomp-GULP!
    [0.44, 0.56, 0.68].forEach((d) => {
      this.scheduleTone(460, 140, 0.1, 'sine', 0.24, d);
      this.scheduleNoise(0.08, 1100, 1.2, 0.2, d);
    });
    // 3. Belly pressure rumble
    this.scheduleTone(95, 52, 0.26, 'sawtooth', 0.2, 0.82);
    // 4. MEGA FART ROCKET LAUNCH into the air!
    this.scheduleTone(135, 58, 0.52, 'sawtooth', 0.34, 1.04);
    this.scheduleTone(92, 46, 0.52, 'square', 0.16, 1.04);
    this.scheduleNoise(0.54, 480, 0.9, 0.38, 1.04);
    this.scheduleTone(240, 1240, 0.45, 'triangle', 0.16, 1.08);
    // 5. Sky-high rim dunk + swish + victory chord!
    this.scheduleTone(185, 42, 0.32, 'sine', 0.4, 1.58);
    this.playSwish(1.62);
    this.scheduleTone(587.33, 587.33, 0.25, 'triangle', 0.18, 1.66);
    this.scheduleTone(880, 880, 0.32, 'sine', 0.2, 1.74);
  }

  public playBaldyBounceOffFoodie(): void {
    // Ref whistle + 4 Baldys summon poof
    this.scheduleTone(2900, 2750, 0.1, 'sine', 0.15, 0);
    this.scheduleNoise(0.16, 2100, 1.1, 0.22, 0.14);
    // 4 comical rubbery BOING bounces off Foodie's belly!
    [0.34, 0.5, 0.66, 0.82].forEach((t, idx) => {
      this.scheduleTone(110, 390 + idx * 45, 0.16, 'sine', 0.34, t);
      this.scheduleTone(180, 72, 0.12, 'triangle', 0.24, t + 0.02);
    });
    // Smug Foodie victory bell
    this.scheduleTone(523.25, 659.25, 0.18, 'triangle', 0.16, 1.08);
    this.scheduleTone(783.99, 783.99, 0.26, 'sine', 0.18, 1.2);
  }

  public playSamuraiSlice(): void {
    // Deep taiko drum strike
    this.scheduleTone(98, 42, 0.24, 'sine', 0.36, 0);
    // Razor katana unsheathe SHING!!
    this.scheduleNoise(0.2, 4200, 2.2, 0.26, 0.24);
    this.scheduleTone(1480, 2960, 0.22, 'triangle', 0.18, 0.24);
    this.scheduleTone(2217, 3520, 0.18, 'sine', 0.14, 0.28);
    // Clean ball-splitting katana slash SNAP!
    this.scheduleNoise(0.14, 2800, 1.4, 0.32, 0.52);
    this.scheduleTone(880, 240, 0.16, 'sawtooth', 0.18, 0.52);
    // Twin staggered swishes for both sliced halves!
    this.playSwish(1.02);
    this.playSwish(1.16);
    // Noble samurai pentatonic finish chord
    this.scheduleTone(587.33, 587.33, 0.28, 'triangle', 0.16, 1.2);
    this.scheduleTone(880, 880, 0.34, 'sine', 0.18, 1.28);
    this.scheduleTone(1174.66, 1174.66, 0.38, 'sine', 0.14, 1.36);
  }

  public playUfoSummon(): void {
    // Warbling sci-fi saucer warp-in + deep alien hum
    this.scheduleTone(260, 740, 0.28, 'sine', 0.18, 0);
    this.scheduleTone(740, 420, 0.28, 'triangle', 0.14, 0.24);
    this.scheduleTone(110, 82, 0.55, 'sawtooth', 0.14, 0.05);
    this.scheduleNoise(0.24, 3400, 1.8, 0.16, 0.08);
  }

  public playUfoTractorBeam(): void {
    // Shimmering alien tractor beam lock + ascending snatch
    this.scheduleTone(330, 880, 0.26, 'sine', 0.18, 0);
    this.scheduleTone(495, 1174, 0.24, 'triangle', 0.14, 0.08);
    this.scheduleTone(660, 1320, 0.22, 'sine', 0.15, 0.16);
    this.scheduleNoise(0.22, 2600, 2.2, 0.18, 0.04);
  }

  public playUfoShot(): void {
    // Plasma blaster cannon + cosmic swish + alien chord
    this.scheduleTone(1350, 220, 0.24, 'sawtooth', 0.16, 0);
    this.scheduleTone(980, 310, 0.22, 'triangle', 0.16, 0.04);
    this.scheduleNoise(0.2, 3200, 1.6, 0.22, 0.02);
    this.playSwish(0.55);
    this.scheduleTone(523.25, 523.25, 0.24, 'sine', 0.18, 0.62);
    this.scheduleTone(783.99, 783.99, 0.28, 'triangle', 0.18, 0.68);
    this.scheduleTone(1046.5, 1046.5, 0.34, 'sine', 0.16, 0.74);
  }

  public playChainsawDashSaw(): void {
    // Pull-start chainsaw roar + turbo sawtooth revs
    this.scheduleTone(92, 185, 0.24, 'sawtooth', 0.24, 0);
    this.scheduleTone(138, 290, 0.22, 'sawtooth', 0.18, 0.2);
    this.scheduleNoise(0.28, 1900, 1.1, 0.24, 0.05);
    // High-speed dodge zip + backflip whoosh!
    this.playSneakerSqueak(0.32);
    this.scheduleTone(340, 920, 0.22, 'triangle', 0.18, 0.45);
    this.scheduleNoise(0.2, 2600, 1.3, 0.22, 0.48);
    // Swish & blazing power chord
    this.playSwish(0.95);
    this.scheduleTone(587.33, 587.33, 0.24, 'sawtooth', 0.12, 1.02);
    this.scheduleTone(880, 880, 0.3, 'triangle', 0.18, 1.06);
  }

  public playAlienBaldyBeamDunk(): void {
    // Sci-fi mind-control zap beam hitting Baldy
    this.scheduleTone(1180, 320, 0.28, 'sawtooth', 0.16, 0);
    this.scheduleTone(660, 1480, 0.26, 'sine', 0.16, 0.06);
    this.scheduleNoise(0.22, 3200, 1.8, 0.18, 0.08);
    // Baldy turns furious (shrill whistle + heavy angry stomp!)
    this.scheduleTone(2850, 2650, 0.12, 'sine', 0.18, 0.36);
    this.scheduleTone(145, 58, 0.24, 'sawtooth', 0.24, 0.44);
    // Rim-shattering Mad Baldy monster dunk!
    this.scheduleTone(195, 38, 0.38, 'sine', 0.45, 0.92);
    this.scheduleNoise(0.26, 950, 0.9, 0.34, 0.92);
    this.playSwish(1.04);
    this.scheduleTone(523.25, 783.99, 0.28, 'triangle', 0.18, 1.12);
  }

  public playCaroKannDestroyer(): void {
    // Warlord alien yell ("MY GAMBIT! MY LEGACY!") + gambit chessboard hum
    this.scheduleTone(140, 290, 0.24, 'sawtooth', 0.18, 0.02);
    this.scheduleTone(420, 620, 0.22, 'triangle', 0.16, 0.04);
    this.scheduleTone(185, 360, 0.28, 'sawtooth', 0.2, 0.34);
    this.scheduleTone(540, 820, 0.24, 'triangle', 0.18, 0.36);
    this.scheduleNoise(0.26, 2600, 1.4, 0.2, 0.34);
    // BALL OBLITERATION SHATTER!! Sub-bass + multi-band explosion crunch
    this.scheduleTone(170, 28, 0.56, 'sine', 0.5, 0.78);
    this.scheduleTone(115, 32, 0.44, 'sawtooth', 0.26, 0.79);
    this.scheduleNoise(0.42, 3100, 0.85, 0.38, 0.78);
    this.scheduleNoise(0.45, 1100, 0.75, 0.42, 0.8);
    // Shard debris crackle & blazing core swish!
    this.scheduleTone(1320, 480, 0.2, 'triangle', 0.16, 0.88);
    this.scheduleTone(1760, 620, 0.18, 'sine', 0.14, 0.96);
    this.playSwish(1.38);
    this.scheduleTone(587.33, 587.33, 0.26, 'triangle', 0.18, 1.44);
    this.scheduleTone(880, 880, 0.34, 'sine', 0.2, 1.52);
  }

  public playTimeOutRageHalfCourt(): void {
    // Red rage siren + roaring chainsaw launch from half court!
    this.scheduleTone(440, 220, 0.24, 'sawtooth', 0.2, 0);
    this.scheduleTone(88, 195, 0.34, 'sawtooth', 0.24, 0.08);
    this.scheduleNoise(0.28, 1800, 1.1, 0.24, 0.1);
    // Colossal half-court rocket launch
    this.scheduleTone(220, 720, 0.28, 'sawtooth', 0.2, 0.45);
    this.scheduleNoise(0.28, 2400, 1.0, 0.28, 0.45);
    // Explosive half-court swish!
    this.playSwish(1.12);
    this.scheduleTone(523.25, 523.25, 0.24, 'triangle', 0.2, 1.18);
    this.scheduleTone(1046.5, 1046.5, 0.34, 'sine', 0.22, 1.24);
  }

  public playTimeOutThrowAtBaldy(): void {
    // Red rage siren + furious dribble + hurling defender into Baldy!
    this.scheduleTone(440, 220, 0.22, 'sawtooth', 0.2, 0);
    [0.14, 0.3, 0.46].forEach((d) => {
      this.scheduleTone(165, 62, 0.1, 'sine', 0.26, d);
    });
    // Heavy body throw whoosh & crash into Baldy!
    this.scheduleTone(320, 95, 0.28, 'sawtooth', 0.22, 0.62);
    this.scheduleNoise(0.32, 900, 0.85, 0.38, 0.88);
    this.scheduleTone(145, 36, 0.36, 'sine', 0.46, 0.88);
    // Ref double-whistle!
    this.scheduleTone(2850, 2600, 0.12, 'sine', 0.18, 1.14);
    this.scheduleTone(2950, 2750, 0.14, 'sine', 0.18, 1.3);
  }

  public playBaldyBattleClash(): void {
    // Snappy chainsaw spark vs Baldy impact on every button tap!
    this.scheduleTone(190 + Math.random() * 140, 420, 0.08, 'sawtooth', 0.16, 0);
    this.scheduleNoise(0.06, 2200, 1.2, 0.18, 0);
  }

  public playBaldyBattleWin(): void {
    this.scheduleTone(160, 42, 0.32, 'sine', 0.42, 0);
    this.scheduleNoise(0.28, 1600, 0.9, 0.34, 0.02);
    this.playSwish(0.42);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.scheduleTone(f, f, 0.28, 'triangle', 0.18, 0.48 + idx * 0.06);
    });
  }

  public playBaldyBattleLose(): void {
    this.scheduleTone(180, 40, 0.38, 'sine', 0.46, 0);
    this.scheduleTone(240, 95, 0.34, 'sawtooth', 0.22, 0.08);
    this.scheduleTone(2900, 2400, 0.24, 'sine', 0.16, 0.22);
  }

  public playBaldyCloneSummon(): void {
    // Angry ref double-whistle + shadow-clone summon poof + heavy slam
    this.scheduleTone(2950, 2750, 0.11, 'sine', 0.18, 0);
    this.scheduleTone(3100, 2850, 0.14, 'sine', 0.18, 0.12);
    this.scheduleNoise(0.24, 2400, 1.2, 0.3, 0.16);
    this.scheduleTone(165, 52, 0.28, 'sawtooth', 0.26, 0.18);
    this.scheduleTone(110, 38, 0.34, 'sine', 0.42, 0.24);
  }

  public playGoatChemCross(): void {
    // 1. Rapid ankle-breaking crossover squeaks + bounce
    this.playSneakerSqueak(0);
    this.scheduleTone(160, 68, 0.1, 'sine', 0.28, 0.05);
    this.playSneakerSqueak(0.18);
    this.scheduleTone(175, 72, 0.1, 'sine', 0.28, 0.22);
    // 2. Whip cross-court pass whoosh
    this.scheduleNoise(0.18, 2100, 1.3, 0.25, 0.36);
    this.scheduleTone(340, 620, 0.14, 'triangle', 0.16, 0.36);
    // 3. Teammate catch + bubbling Chemical Reaction ignition!
    this.scheduleTone(150, 75, 0.1, 'sine', 0.24, 0.56);
    [0.62, 0.70, 0.78, 0.86].forEach((d, idx) => {
      this.scheduleTone(440 + idx * 180, 760 + idx * 220, 0.09, 'sine', 0.15, d);
    });
    this.scheduleNoise(0.28, 1450, 0.9, 0.28, 0.74);
    this.scheduleTone(185, 58, 0.3, 'sawtooth', 0.18, 0.74);
    // 4. Chemically-charged rocket release + swish + royal GOAT chord!
    this.scheduleTone(520, 1180, 0.2, 'triangle', 0.18, 1.04);
    this.playSwish(1.42);
    this.scheduleTone(587.33, 587.33, 0.26, 'triangle', 0.2, 1.48);
    this.scheduleTone(880, 880, 0.3, 'sine', 0.2, 1.54);
    this.scheduleTone(1174.66, 1174.66, 0.38, 'triangle', 0.18, 1.6);
  }

  public playMaestroCue(
    maestro:
      | 'BEHIND_SHADOW'
      | 'CHARGING_BULL'
      | 'WHITE_SNIPE'
      | 'FOODIE'
      | 'RETIRED_SAMURAI'
      | 'TALL_ALIEN'
      | 'CHAINSAW_DASHER'
      | 'THE_GOAT'
  ): void {
    if (maestro === 'BEHIND_SHADOW') {
      this.scheduleNoise(0.18, 2800, 1.8, 0.18, 0);
      this.scheduleTone(392, 587.33, 0.18, 'sine', 0.14, 0.04);
    } else if (maestro === 'CHARGING_BULL') {
      this.scheduleTone(130, 65, 0.22, 'sawtooth', 0.18, 0);
      this.scheduleTone(196, 98, 0.24, 'sine', 0.24, 0.04);
    } else if (maestro === 'FOODIE') {
      // Heavy seismic stomp + happy chomp chime
      this.scheduleTone(92, 38, 0.24, 'sine', 0.34, 0);
      this.scheduleTone(330, 523.25, 0.14, 'triangle', 0.16, 0.12);
    } else if (maestro === 'RETIRED_SAMURAI') {
      // Taiko drum + crisp katana ring
      this.scheduleTone(95, 44, 0.2, 'sine', 0.3, 0);
      this.scheduleTone(1760, 2637, 0.16, 'triangle', 0.14, 0.06);
    } else if (maestro === 'TALL_ALIEN') {
      // Cosmic alien warble + UFO bass hum
      this.scheduleTone(392, 784, 0.18, 'sine', 0.16, 0);
      this.scheduleTone(784, 523.25, 0.22, 'triangle', 0.14, 0.12);
      this.scheduleTone(110, 92, 0.32, 'sawtooth', 0.12, 0);
    } else if (maestro === 'CHAINSAW_DASHER') {
      // Snappy chainsaw engine rev!
      this.scheduleTone(88, 210, 0.22, 'sawtooth', 0.2, 0);
      this.scheduleNoise(0.18, 1750, 1.2, 0.18, 0.02);
    } else if (maestro === 'THE_GOAT') {
      // Royal championship horn + golden crown chime!
      this.scheduleTone(523.25, 523.25, 0.16, 'triangle', 0.18, 0);
      this.scheduleTone(783.99, 783.99, 0.22, 'triangle', 0.18, 0.08);
      this.scheduleTone(1046.5, 1046.5, 0.3, 'sine', 0.16, 0.16);
    } else {
      this.scheduleTone(1174.66, 1567.98, 0.1, 'sine', 0.14, 0);
      this.scheduleTone(1760, 1760, 0.14, 'triangle', 0.12, 0.09);
    }
  }

  public playRimClang(delay = 0): void {
    this.scheduleTone(360, 185, 0.16, 'triangle', 0.24, delay);
    this.scheduleTone(510, 260, 0.12, 'square', 0.08, delay + 0.02);
  }

  public playMoveFail(): void {
    this.playWrong();
    this.playRimClang(0.45);
  }

  public playBuzzer(): void {
    this.scheduleTone(110, 98, 0.65, 'sawtooth', 0.22);
  }

  public playReplayStinger(): void {
    // Crisp broadcast instant-replay whoosh & shimmer
    this.scheduleNoise(0.22, 2200, 1.4, 0.2, 0);
    this.scheduleTone(440, 659.25, 0.16, 'triangle', 0.14, 0.03);
    this.scheduleTone(659.25, 880, 0.18, 'sine', 0.12, 0.1);
  }

  public playInjury(): void {
    // Referee injury whistle + heavy court landing thud
    this.scheduleTone(130, 52, 0.24, 'sine', 0.36, 0);
    this.scheduleNoise(0.2, 700, 0.9, 0.28, 0);
    this.scheduleTone(2700, 2550, 0.16, 'sine', 0.16, 0.14);
    this.scheduleTone(2650, 2300, 0.22, 'sine', 0.15, 0.34);
  }

  public playRecover(): void {
    // Refreshing trainer heal chime
    this.scheduleTone(523.25, 659.25, 0.14, 'sine', 0.15, 0);
    this.scheduleTone(659.25, 783.99, 0.14, 'sine', 0.15, 0.1);
    this.scheduleTone(1046.5, 1046.5, 0.26, 'triangle', 0.16, 0.2);
  }

  private introTimer: number | null = null;
  private introPlaying = false;

  public playHussHussHuss(): void {
    // Triple rhythmic crossover ("Huss! Huss! Huss!") + ankle snap + step-back swish
    [0, 0.24, 0.48].forEach((d, idx) => {
      this.playSneakerSqueak(d);
      this.scheduleTone(140 + idx * 35, 65, 0.14, 'sine', 0.28, d);
      this.scheduleNoise(0.11, 2300 + idx * 350, 1.4, 0.22, d + 0.03);
    });
    // Sharp ankle-snap crack!
    this.scheduleNoise(0.16, 1500, 0.7, 0.38, 0.68);
    this.scheduleTone(290, 95, 0.22, 'sawtooth', 0.22, 0.68);
    // Step-back swish & triumphant 3PT chord
    this.playSwish(1.06);
    this.scheduleTone(587.33, 587.33, 0.22, 'triangle', 0.18, 1.12);
    this.scheduleTone(880, 880, 0.3, 'sine', 0.2, 1.2);
  }

  public playBaldyKick(): void {
    // Angry ref double whistle + 4-Baldy clone summon poof
    this.scheduleTone(2900, 2750, 0.1, 'sine', 0.16, 0);
    this.scheduleTone(2850, 2600, 0.12, 'sine', 0.16, 0.12);
    this.scheduleNoise(0.18, 2200, 1.1, 0.26, 0.22);

    // 10 rapid soccer/basketball juggle kicks!
    for (let i = 0; i < 10; i++) {
      const t = 0.38 + i * 0.155;
      this.scheduleTone(190 + i * 16, 68, 0.12, 'sine', 0.36, t);
      this.scheduleNoise(0.08, 1200 + i * 90, 1.0, 0.26, t);
      this.scheduleTone(260 + i * 28, 480 + i * 32, 0.09, 'triangle', 0.14, t + 0.02);
    }

    // Gentle put-down soft harp chime at the end
    this.scheduleTone(523.25, 659.25, 0.26, 'sine', 0.14, 2.02);
    this.scheduleTone(783.99, 783.99, 0.32, 'sine', 0.12, 2.15);
  }

  public playCoachSachio(): void {
    // Quick sideline coach whistle chirp + clipboard tap
    this.scheduleTone(2400, 2800, 0.07, 'sine', 0.11, 0);
    this.scheduleTone(520, 680, 0.1, 'triangle', 0.12, 0.08);
  }

  public playIntroMusic(): void {
    if (this.muted || this.introPlaying) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.introPlaying = true;

    const bpm = 124;
    const stepMs = (60 / bpm / 2) * 1000; // eighth-note groove (~242ms)
    let step = 0;

    // 16-step arcade sports anthem groove (D minor / F major stadium energy)
    const bassPattern = [73.42, 0, 73.42, 87.31, 98.0, 0, 110.0, 98.0, 73.42, 0, 73.42, 87.31, 110.0, 0, 130.81, 110.0];
    const leadPattern = [587.33, 0, 659.25, 698.46, 880.0, 0, 783.99, 698.46, 587.33, 659.25, 698.46, 880.0, 1046.5, 0, 880.0, 783.99];

    const playStep = () => {
      if (!this.introPlaying || this.muted) return;
      const i = step % 16;

      // Kick drum on 0, 3, 6, 8, 10, 14
      if (i === 0 || i === 3 || i === 6 || i === 8 || i === 10 || i === 14) {
        this.scheduleTone(135, 42, 0.18, 'sine', 0.34, 0);
      }
      // Snare hit on 4 & 12
      if (i === 4 || i === 12) {
        this.scheduleNoise(0.14, 1600, 0.8, 0.24, 0);
        this.scheduleTone(200, 95, 0.1, 'triangle', 0.15, 0);
      }
      // Crisp hi-hat on offbeats
      if (i % 2 === 1) {
        this.scheduleNoise(0.045, 6200, 2.0, 0.08, 0);
      }
      // Punchy synth bass
      const bassF = bassPattern[i];
      if (bassF > 0) {
        this.scheduleTone(bassF, bassF * 0.98, 0.19, 'sawtooth', 0.12, 0);
      }
      // Stadium brass / lead stab
      const leadF = leadPattern[i];
      if (leadF > 0) {
        this.scheduleTone(leadF, leadF, 0.16, 'triangle', 0.1, 0);
      }
      // Big stadium brass chord hit at bar start (step 0 and 8)
      if (i === 0) {
        this.scheduleTone(293.66, 293.66, 0.42, 'sawtooth', 0.07, 0);
        this.scheduleTone(440.0, 440.0, 0.42, 'triangle', 0.07, 0);
      }

      step++;
    };

    playStep();
    this.introTimer = window.setInterval(playStep, stepMs);
  }

  public stopIntroMusic(): void {
    this.introPlaying = false;
    if (this.introTimer !== null) {
      window.clearInterval(this.introTimer);
      this.introTimer = null;
    }
  }

  public playCashPayout(delay = 0): void {
    // Crisp paper bill snap + classic cash-register "cha-ching!" bell shimmer
    this.scheduleNoise(0.09, 3600, 1.4, 0.18, delay);
    this.scheduleTone(1318.51, 1318.51, 0.12, 'triangle', 0.18, delay + 0.08);
    this.scheduleTone(2093.0, 2093.0, 0.38, 'sine', 0.22, delay + 0.16);
    this.scheduleTone(2637.02, 2637.02, 0.42, 'sine', 0.14, delay + 0.19);
  }

  public playVictoryCeremony(): void {
    // Triumphant brass trophy fanfare followed by Coach Sachio's $1 cash payout
    const fanfare = [
      { f: 523.25, d: 0.0, len: 0.18 },
      { f: 659.25, d: 0.13, len: 0.18 },
      { f: 783.99, d: 0.26, len: 0.2 },
      { f: 1046.5, d: 0.42, len: 0.55 },
    ];
    fanfare.forEach(({ f, d, len }) => {
      this.scheduleTone(f, f, len, 'triangle', 0.18, d);
      this.scheduleTone(f * 0.5, f * 0.5, len, 'sawtooth', 0.07, d);
    });
    this.playCashPayout(0.85);
  }

  public playTick(): void {
    this.scheduleTone(880, 880, 0.045, 'sine', 0.08);
  }
}

export const sound = new SoundEngine();
