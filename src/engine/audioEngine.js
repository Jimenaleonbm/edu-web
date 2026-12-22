import { getSpeechText } from './japaneseFormatter.js';

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.jaVoice = null;
    this.lastStepTime = 0;
    this._initVoices();
  }

  _initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      this.jaVoice =
        voices.find((v) => v.lang === 'ja-JP' && /google|kyoko|otoya|nanami|haruka/i.test(v.name)) ||
        voices.find((v) => v.lang?.toLowerCase().startsWith('ja')) ||
        null;
    };
    pickVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  speakJapanese(jpOrText, { enabled = true, rateMode = 'normal' } = {}) {
    if (!enabled) return false;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    const text = typeof jpOrText === 'string' ? jpOrText : getSpeechText(jpOrText);
    if (!text) return false;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ja-JP';
      if (this.jaVoice) utter.voice = this.jaVoice;
      utter.rate = rateMode === 'slow' ? 0.68 : 0.96;
      utter.pitch = 1.02;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }

  stopSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  _playTone({ freq, endFreq = null, duration = 0.12, type = 'sine', gain = 0.08, delay = 0 }) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep(sfxEnabled = true) {
    if (!sfxEnabled) return;
    const now = performance.now();
    if (now - this.lastStepTime < 260) return;
    this.lastStepTime = now;
    const pitch = 190 + Math.random() * 45;
    this._playTone({ freq: pitch, endFreq: pitch * 0.65, duration: 0.055, type: 'triangle', gain: 0.026 });
  }

  playOpenDialogue(sfxEnabled = true) {
    if (!sfxEnabled) return;
    this._playTone({ freq: 523.25, duration: 0.09, type: 'sine', gain: 0.055, delay: 0 });
    this._playTone({ freq: 659.25, duration: 0.12, type: 'sine', gain: 0.055, delay: 0.06 });
  }

  playCorrect(sfxEnabled = true) {
    if (!sfxEnabled) return;
    this._playTone({ freq: 587.33, duration: 0.11, type: 'triangle', gain: 0.07, delay: 0 });
    this._playTone({ freq: 880, duration: 0.18, type: 'triangle', gain: 0.075, delay: 0.08 });
  }

  playGentleMistake(sfxEnabled = true) {
    if (!sfxEnabled) return;
    this._playTone({ freq: 330, endFreq: 260, duration: 0.16, type: 'sine', gain: 0.055, delay: 0 });
  }

  playWarp(sfxEnabled = true) {
    if (!sfxEnabled) return;
    this._playTone({ freq: 440, endFreq: 740, duration: 0.18, type: 'sine', gain: 0.05, delay: 0 });
    this._playTone({ freq: 660, endFreq: 990, duration: 0.2, type: 'triangle', gain: 0.045, delay: 0.06 });
  }

  playBlocked(sfxEnabled = true) {
    if (!sfxEnabled) return;
    this._playTone({ freq: 240, endFreq: 195, duration: 0.14, type: 'triangle', gain: 0.06, delay: 0 });
  }

  playStarUnlock(sfxEnabled = true) {
    if (!sfxEnabled) return;
    // Bright pentatonic fanfare (C5 - D5 - E5 - G5 - C6)
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this._playTone({
        freq,
        duration: idx === notes.length - 1 ? 0.42 : 0.14,
        type: 'triangle',
        gain: 0.085,
        delay: idx * 0.095,
      });
    });
  }
}

export const audioEngine = new AudioEngine();
