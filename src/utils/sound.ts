// 复古 8-bit / 16-bit Web Audio 音效合成器（零外部资源依赖，解压手感核心）

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, volume = 0.05, delay = 0, filterFreq = 1200) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(520, 0.05, 'triangle', 0.07, 0, 660);
  }

  playPlant() {
    this.noise(0.08, 0.06, 0, 700);
    this.tone(240, 0.08, 'triangle', 0.08, 0.03, 360);
  }

  playWater() {
    this.tone(420, 0.09, 'sine', 0.08, 0, 760);
    this.tone(560, 0.1, 'sine', 0.07, 0.07, 940);
    this.tone(680, 0.08, 'sine', 0.05, 0.14, 1100);
  }

  playWeed() {
    this.noise(0.11, 0.07, 0, 1500);
    this.tone(330, 0.07, 'square', 0.04, 0.06, 480);
  }

  playBug() {
    this.noise(0.14, 0.07, 0, 2600);
    this.tone(620, 0.06, 'sawtooth', 0.04, 0.07, 320);
  }

  playFertilize() {
    this.tone(440, 0.07, 'triangle', 0.07, 0);
    this.tone(554, 0.07, 'triangle', 0.07, 0.06);
    this.tone(659, 0.09, 'triangle', 0.08, 0.12);
    this.tone(880, 0.14, 'sine', 0.08, 0.18);
  }

  playShovel() {
    this.noise(0.12, 0.08, 0, 520);
    this.tone(180, 0.1, 'square', 0.05, 0.02, 110);
  }

  playHarvest() {
    // 啵啵清脆丰收音
    this.tone(523, 0.07, 'square', 0.06, 0);
    this.tone(659, 0.07, 'square', 0.06, 0.055);
    this.tone(784, 0.08, 'square', 0.06, 0.11);
    this.tone(1046, 0.14, 'triangle', 0.08, 0.16);
  }

  playCoin() {
    this.tone(988, 0.07, 'square', 0.06, 0);
    this.tone(1319, 0.18, 'square', 0.06, 0.07);
  }

  playSteal() {
    // 鬼鬼祟祟得手音效
    this.tone(392, 0.06, 'triangle', 0.07, 0);
    this.tone(494, 0.06, 'triangle', 0.07, 0.06);
    this.tone(587, 0.06, 'triangle', 0.07, 0.12);
    this.tone(784, 0.14, 'square', 0.06, 0.18);
  }

  playDogBark() {
    // 汪汪两声
    this.tone(360, 0.08, 'sawtooth', 0.08, 0, 210);
    this.tone(390, 0.09, 'sawtooth', 0.08, 0.13, 220);
  }

  playBitten() {
    // 被狗咬到搞笑滑音
    this.playDogBark();
    this.tone(520, 0.18, 'square', 0.06, 0.22, 180);
  }

  playLevelUp() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    const times = [0, 0.09, 0.18, 0.27, 0.39, 0.48];
    const durs = [0.08, 0.08, 0.08, 0.11, 0.08, 0.24];
    notes.forEach((n, i) => {
      this.tone(n, durs[i], 'square', 0.06, times[i]);
    });
  }

  playError() {
    this.tone(220, 0.08, 'square', 0.05, 0, 170);
  }
}

export const sound = new RetroSoundEngine();
