export type SfxType =
  | 'click'
  | 'move'
  | 'score'
  | 'combo'
  | 'jump'
  | 'shoot'
  | 'pop'
  | 'hit'
  | 'win'
  | 'lose'
  | 'flip'
  | 'boost';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxMuted = false;
  private musicMuted = false;
  private musicTimer: number | null = null;
  private step = 0;
  private musicStarted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setPrefs(sfxMuted: boolean, musicMuted: boolean) {
    this.sfxMuted = sfxMuted;
    this.musicMuted = musicMuted;
    if (musicMuted) {
      this.stopMusicLoop();
    } else if (this.musicStarted) {
      this.startMusicLoop();
    }
  }

  public unlockAndStartMusic() {
    this.ensureContext();
    this.musicStarted = true;
    if (!this.musicMuted && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  public startMusicLoop() {
    if (this.musicMuted || this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Subtle futuristic dark-synthwave bass + arpeggio pattern (D minor pentatonic)
    const bassNotes = [73.42, 73.42, 87.31, 73.42, 65.41, 65.41, 82.41, 98.0];
    const arpNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 293.66, 329.63];

    this.musicTimer = window.setInterval(() => {
      if (this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.step % 8;

      // Soft warm sub-bass pulse
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(bassNotes[idx], now);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.linearRampToValueAtTime(0.032, now + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      bassOsc.connect(bassGain);
      bassGain.connect(this.ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + 0.3);

      // Gentle ambient synth pluck every other beat
      if (this.step % 2 === 0) {
        const arpOsc = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();
        arpOsc.type = 'sine';
        arpOsc.frequency.setValueAtTime(arpNotes[(this.step / 2) % arpNotes.length], now);
        arpGain.gain.setValueAtTime(0.0001, now);
        arpGain.gain.linearRampToValueAtTime(0.014, now + 0.015);
        arpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        arpOsc.connect(arpGain);
        arpGain.connect(this.ctx.destination);
        arpOsc.start(now);
        arpOsc.stop(now + 0.26);
      }

      this.step++;
    }, 240);
  }

  public stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playSfx(type: SfxType) {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const tone = (
      freqStart: number,
      freqEnd: number,
      duration: number,
      wave: OscillatorType = 'sine',
      volume = 0.09,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + delay + duration);
      }
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(volume, now + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    switch (type) {
      case 'click':
        tone(560, 740, 0.06, 'sine', 0.06);
        break;
      case 'move':
        tone(320, 380, 0.05, 'triangle', 0.05);
        break;
      case 'flip':
        tone(420, 660, 0.08, 'sine', 0.055);
        break;
      case 'jump':
        tone(260, 560, 0.12, 'triangle', 0.08);
        break;
      case 'shoot':
        tone(780, 240, 0.11, 'sawtooth', 0.055);
        break;
      case 'pop':
        tone(440, 880, 0.09, 'sine', 0.085);
        tone(660, 1100, 0.09, 'triangle', 0.05, 0.04);
        break;
      case 'score':
        tone(523.25, 659.25, 0.09, 'triangle', 0.08);
        tone(783.99, 1046.5, 0.14, 'sine', 0.08, 0.07);
        break;
      case 'combo':
        tone(587.33, 880, 0.09, 'triangle', 0.08);
        tone(880, 1174.66, 0.14, 'sine', 0.08, 0.06);
        tone(1174.66, 1567.98, 0.18, 'sine', 0.07, 0.12);
        break;
      case 'boost':
        tone(340, 920, 0.18, 'sawtooth', 0.06);
        break;
      case 'hit':
        tone(160, 48, 0.24, 'sawtooth', 0.11);
        tone(110, 40, 0.26, 'square', 0.06, 0.02);
        break;
      case 'win':
        tone(523.25, 523.25, 0.1, 'triangle', 0.08, 0);
        tone(659.25, 659.25, 0.1, 'triangle', 0.08, 0.09);
        tone(783.99, 783.99, 0.12, 'triangle', 0.08, 0.18);
        tone(1046.5, 1046.5, 0.28, 'sine', 0.1, 0.28);
        break;
      case 'lose':
        tone(320, 260, 0.14, 'sawtooth', 0.07, 0);
        tone(240, 180, 0.16, 'sawtooth', 0.07, 0.13);
        tone(160, 90, 0.28, 'triangle', 0.09, 0.26);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
