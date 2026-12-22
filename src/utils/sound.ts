// Lightweight Web Audio API sound synthesizer — 100% offline, zero external files

let audioCtx: AudioContext | null = null;
let isMuted = false;

export function setSoundMuted(muted: boolean): void {
  isMuted = muted;
}

export function getSoundMuted(): boolean {
  return isMuted;
}

function getCtx(): AudioContext | null {
  if (isMuted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainValue = 0.14,
  endFreq?: number,
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainValue, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  } catch {
    // Ignore audio errors on restricted environments
  }
}

export const sound = {
  click() {
    playTone(520, 0.06, 'triangle', 0.1, 660);
  },
  pop() {
    playTone(360, 0.09, 'sine', 0.16, 780);
  },
  bubblePop(combo = 0) {
    const base = 420 + Math.min(combo, 8) * 65;
    playTone(base, 0.08, 'sine', 0.14, base * 1.7);
  },
  slide() {
    playTone(260, 0.075, 'triangle', 0.09, 340);
  },
  flip() {
    playTone(380, 0.07, 'sine', 0.09, 540);
  },
  pour() {
    playTone(320, 0.16, 'sine', 0.1, 560);
    playTone(460, 0.14, 'sine', 0.08, 690, 0.08);
  },
  match() {
    playTone(523.25, 0.12, 'triangle', 0.12);
    playTone(659.25, 0.14, 'triangle', 0.12, undefined, 0.06);
    playTone(783.99, 0.18, 'triangle', 0.12, undefined, 0.12);
  },
  wrong() {
    playTone(210, 0.14, 'sawtooth', 0.08, 140);
    playTone(170, 0.18, 'sawtooth', 0.07, 120, 0.09);
  },
  hint() {
    playTone(587.33, 0.1, 'sine', 0.11);
    playTone(880, 0.18, 'sine', 0.11, undefined, 0.07);
  },
  lineClear() {
    playTone(440, 0.1, 'triangle', 0.12);
    playTone(554.37, 0.12, 'triangle', 0.12, undefined, 0.05);
    playTone(659.25, 0.14, 'triangle', 0.12, undefined, 0.1);
    playTone(880, 0.22, 'triangle', 0.14, undefined, 0.15);
  },
  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      playTone(n, i === notes.length - 1 ? 0.36 : 0.14, 'triangle', 0.14, undefined, i * 0.09);
    });
  },
  gameOver() {
    playTone(392, 0.16, 'triangle', 0.12, 330);
    playTone(311, 0.2, 'triangle', 0.12, 240, 0.14);
    playTone(220, 0.32, 'triangle', 0.12, 175, 0.3);
  },
};
