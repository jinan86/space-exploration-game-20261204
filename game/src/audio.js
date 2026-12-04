// audio.js — tiny WebAudio bleeps for Vela Drift, synthesized in code.
// No audio files: every sound is an oscillator. Audio starts only after a
// user gesture; headless runs stay silent and never throw.
export function createAudio() {
  return { ctx: null, enabled: false };
}

export function unlockAudio(audio) {
  if (audio.ctx !== null) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    audio.enabled = true;
  } catch {
    audio.enabled = false;
  }
}

export function playTone(audio, frequency, duration, type, volume) {
  if (!audio.enabled || audio.ctx === null) return;
  try {
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume ?? 0.08, audio.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audio.ctx.destination);
    osc.start();
    osc.stop(audio.ctx.currentTime + duration);
  } catch {
    // Sound is garnish; a failure must never break the game.
  }
}

export function playScanSound(audio) {
  playTone(audio, 880, 0.18, 'sine', 0.07);
  setTimeout(() => playTone(audio, 1320, 0.22, 'sine', 0.06), 90);
}

export function playDiscoverySound(audio) {
  playTone(audio, 523, 0.15, 'triangle', 0.09);
  setTimeout(() => playTone(audio, 659, 0.15, 'triangle', 0.09), 120);
  setTimeout(() => playTone(audio, 784, 0.3, 'triangle', 0.09), 240);
}

export function playThudSound(audio) {
  playTone(audio, 120, 0.15, 'square', 0.08);
}
