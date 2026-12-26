/**
 * Lightweight Web Audio API sound effects (zero external audio files, offline-ready).
 */

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    return new Ctx();
  } catch {
    return null;
  }
}

function playNotes(notes) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  notes.forEach(({ freq, start, duration, gain = 0.08, type = 'sine' }) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    g.gain.setValueAtTime(0.0001, now + start);
    g.gain.exponentialRampToValueAtTime(gain, now + start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.02);
  });
  setTimeout(() => {
    ctx.close().catch(() => {});
  }, 1200);
}

export function playCorrectSound(muted = false) {
  if (muted) return;
  playNotes([
    { freq: 523.25, start: 0, duration: 0.14 }, // C5
    { freq: 659.25, start: 0.09, duration: 0.2 } // E5
  ]);
}

export function playLevelUpSound(muted = false) {
  if (muted) return;
  playNotes([
    { freq: 523.25, start: 0, duration: 0.12, type: 'triangle' }, // C5
    { freq: 659.25, start: 0.1, duration: 0.12, type: 'triangle' }, // E5
    { freq: 783.99, start: 0.2, duration: 0.14, type: 'triangle' }, // G5
    { freq: 1046.5, start: 0.32, duration: 0.35, gain: 0.1, type: 'triangle' } // C6
  ]);
}
