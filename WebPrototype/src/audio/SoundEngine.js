/**
 * Harici ses dosyası gerektirmeyen, Web Audio API tabanlı hafif prosedürel ses sentezleyici.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicCountryId = 'tr';
  }

  setMusicTheme(countryId) {
    this.musicCountryId = countryId || 'tr';
  }

  vibrate(pattern) {
    try {
      if (!this.muted && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Desteklenmeyen ortamlarda sessiz geç
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopMusic();
    }
  }

  isMuted() {
    return this.muted;
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', volume = 0.12) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') {
      return;
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCoin(comboCount = 1) {
    const mult = Math.pow(2, Math.min(10, Math.max(0, comboCount - 1)) / 24);
    this.playTone(987.77 * mult, 1318.51 * mult, 0.09, 'triangle', 0.09);
  }

  playChest() {
    this.playTone(523.25, 659.25, 0.12, 'triangle', 0.12);
    setTimeout(() => this.playTone(659.25, 987.77, 0.14, 'triangle', 0.12), 80);
    setTimeout(() => this.playTone(987.77, 1567.98, 0.24, 'sine', 0.14), 160);
    this.vibrate([25, 35, 45]);
  }

  playLaneSwitch() {
    this.playTone(260, 340, 0.06, 'sine', 0.05);
  }

  playJump() {
    this.playTone(220, 520, 0.14, 'sine', 0.10);
  }

  playSlide() {
    this.playTone(210, 430, 0.08, 'sine', 0.075);
    setTimeout(() => this.playTone(390, 170, 0.11, 'triangle', 0.065), 65);
  }

  playPowerUp() {
    this.playTone(523.25, 783.99, 0.14, 'triangle', 0.12);
    setTimeout(() => this.playTone(783.99, 1046.5, 0.18, 'triangle', 0.12), 70);
  }

  playShieldBreak() {
    this.playTone(740, 190, 0.24, 'sawtooth', 0.12);
  }

  playRegionChange() {
    this.playTone(440, 554.37, 0.16, 'triangle', 0.10);
    setTimeout(() => this.playTone(554.37, 659.25, 0.22, 'triangle', 0.10), 110);
  }

  playCrash() {
    this.playTone(150, 45, 0.30, 'sawtooth', 0.16);
    this.vibrate([70, 30, 90]);
  }

  playPurchase() {
    this.playTone(587.33, 880, 0.11, 'triangle', 0.12);
    setTimeout(() => this.playTone(880, 1174.66, 0.16, 'triangle', 0.12), 75);
  }

  playError() {
    this.playTone(190, 130, 0.14, 'sawtooth', 0.08);
  }

  playWhistle() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') {
      return;
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const masterGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2650, now);

    // Klasik bekçi düdüğü bilye titreşimi (pea-whistle trill)
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(34, now);
    lfoGain.gain.setValueAtTime(220, now);

    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.08, now + 0.03);
    masterGain.gain.setValueAtTime(0.08, now + 0.24);
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(masterGain);
    masterGain.connect(this.ctx.destination);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.38);
    lfo.stop(now + 0.38);
  }

  playNearMiss() {
    this.playTone(659.25, 987.77, 0.11, 'sine', 0.08);
  }

  playMissionComplete() {
    this.playTone(523.25, 659.25, 0.12, 'triangle', 0.11);
    setTimeout(() => this.playTone(659.25, 783.99, 0.12, 'triangle', 0.11), 85);
    setTimeout(() => this.playTone(783.99, 1046.5, 0.20, 'triangle', 0.12), 170);
  }

  startMusic() {
    if (this.muted || this.musicTimer) {
      return;
    }
    this.unlock();

    const themes = {
      tr: { notes: [146.83, 0, 220.0, 155.56, 174.61, 0, 220.0, 196.0], wave: 'triangle', perc: 420 },
      az: { notes: [146.83, 0, 220.0, 155.56, 174.61, 0, 220.0, 196.0], wave: 'triangle', perc: 420 },
      jp: { notes: [261.63, 293.66, 392.0, 0, 440.0, 392.0, 329.63, 293.66], wave: 'sine', perc: 680 },
      cn: { notes: [261.63, 293.66, 392.0, 0, 440.0, 392.0, 329.63, 293.66], wave: 'sine', perc: 680 },
      kr: { notes: [261.63, 293.66, 392.0, 0, 440.0, 392.0, 329.63, 293.66], wave: 'sine', perc: 640 },
      eg: { notes: [164.81, 220.0, 207.65, 0, 261.63, 246.94, 220.0, 174.61], wave: 'sawtooth', perc: 520 },
      in: { notes: [164.81, 220.0, 207.65, 0, 261.63, 246.94, 220.0, 174.61], wave: 'triangle', perc: 560 },
      us: { notes: [130.81, 0, 196.0, 155.56, 174.61, 196.0, 0, 233.08], wave: 'sawtooth', perc: 360 },
      br: { notes: [130.81, 196.0, 0, 164.81, 196.0, 246.94, 0, 261.63], wave: 'triangle', perc: 480 }
    };
    const euroTheme = { notes: [174.61, 0, 261.63, 220.0, 196.0, 246.94, 0, 293.66], wave: 'triangle', perc: 460 };

    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      const cfg = themes[this.musicCountryId] || euroTheme;
      const step = this.musicStep % 8;
      this.musicStep += 1;

      if (step === 0 || step === 3 || step === 6) {
        this.playTone(115, 48, 0.09, 'sine', 0.055);
      } else {
        this.playTone(cfg.perc, cfg.perc * 0.55, 0.04, 'triangle', 0.024);
      }

      const note = cfg.notes[step];
      if (note > 0) {
        this.playTone(note, note * 0.985, 0.12, cfg.wave, 0.028);
      }
    }, 145);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
