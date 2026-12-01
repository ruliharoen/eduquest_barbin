/**
 * Kid-friendly Web Audio API sound effects (zero external assets required).
 * Respects user's mute preference.
 */

let audioContext = null;
let soundEnabled = true;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioContext) {
    audioContext = new Ctx();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function playTone({ frequency, duration = 0.12, type = 'sine', volume = 0.14, delay = 0 }) {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const startAt = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startAt);

  gain.gain.setValueAtTime(0.001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}

export function setSoundEnabled(enabled) {
  soundEnabled = Boolean(enabled);
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function playClick() {
  playTone({ frequency: 540, duration: 0.06, type: 'triangle', volume: 0.09 });
}

export function playCorrect() {
  playTone({ frequency: 523.25, duration: 0.11, type: 'sine', volume: 0.14, delay: 0 });
  playTone({ frequency: 659.25, duration: 0.12, type: 'sine', volume: 0.14, delay: 0.09 });
  playTone({ frequency: 783.99, duration: 0.18, type: 'triangle', volume: 0.15, delay: 0.18 });
}

export function playWrong() {
  playTone({ frequency: 280, duration: 0.14, type: 'sine', volume: 0.11, delay: 0 });
  playTone({ frequency: 220, duration: 0.18, type: 'sine', volume: 0.1, delay: 0.12 });
}

export function playCelebration() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone({
      frequency: freq,
      duration: idx === notes.length - 1 ? 0.32 : 0.12,
      type: 'triangle',
      volume: 0.15,
      delay: idx * 0.1
    });
  });
}
