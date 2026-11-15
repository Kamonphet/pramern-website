/**
 * sound.js - ระบบเสียงเอฟเฟกต์ด้วย Web Audio API (ไม่ต้องพึ่งไฟล์เสียงภายนอก)
 */
class DetectiveSound {
  constructor() {
    this.storageKey = 'p6_web_detective_sound_v1';
    const saved = localStorage.getItem(this.storageKey);
    this.enabled = saved === null ? true : saved === 'true';
    this.ctx = null;
  }

  initContext() {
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

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem(this.storageKey, String(this.enabled));
    if (this.enabled) {
      this.playPop();
    }
    return this.enabled;
  }

  playTone(freq, type = 'sine', duration = 0.1, startTimeOffset = 0, volume = 0.12) {
    if (!this.enabled) return;
    try {
      this.initContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + startTimeOffset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {
      // Ignore audio errors on restricted devices
    }
  }

  playClick() {
    this.playTone(520, 'triangle', 0.06, 0, 0.09);
  }

  playPop() {
    this.playTone(660, 'sine', 0.07, 0, 0.1);
    this.playTone(880, 'sine', 0.08, 0.04, 0.08);
  }

  playOpenWeb() {
    this.playTone(440, 'sine', 0.08, 0, 0.09);
    this.playTone(587, 'sine', 0.09, 0.06, 0.09);
    this.playTone(784, 'sine', 0.12, 0.12, 0.1);
  }

  playCheckResult(score) {
    if (score >= 4) {
      this.playTone(523.25, 'triangle', 0.1, 0, 0.13);
      this.playTone(659.25, 'triangle', 0.1, 0.08, 0.13);
      this.playTone(783.99, 'triangle', 0.18, 0.16, 0.14);
    } else if (score >= 2) {
      this.playTone(440, 'triangle', 0.1, 0, 0.11);
      this.playTone(554.37, 'triangle', 0.15, 0.09, 0.11);
    } else {
      this.playTone(330, 'sawtooth', 0.12, 0, 0.07);
      this.playTone(262, 'sawtooth', 0.18, 0.1, 0.07);
    }
  }

  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, 'triangle', idx === 3 ? 0.35 : 0.11, idx * 0.09, 0.14);
    });
  }
}

window.soundFX = new DetectiveSound();
