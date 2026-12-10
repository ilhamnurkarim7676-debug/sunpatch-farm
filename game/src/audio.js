// Sunpatch Farm — sound effects, synthesised with WebAudio.
// One job: tiny bleeps and splashes, no audio files, nothing fetched.

let context = null;
let master = null;
let muted = false;

function ensureContext() {
  if (!context) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.25;
      master.connect(context.destination);
    } catch {
      return null;
    }
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

/** Call from the first user gesture so the browser unlocks audio. */
export function unlockAudio() {
  ensureContext();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = value ? 0 : 0.25;
}

export function isMuted() {
  return muted;
}

function tone(freq, seconds, type = 'sine', slideTo = null, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.5, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noise(seconds, lowpass = 1200, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.4, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(t0);
}

export const sfx = {
  till() { noise(0.12, 500); tone(110, 0.1, 'triangle', 70); },
  water() { noise(0.35, 2400); },
  plant() { tone(520, 0.12, 'sine', 760); },
  harvest() { tone(660, 0.1, 'sine'); tone(880, 0.14, 'sine', null, 0.07); },
  coin() { tone(990, 0.09, 'square'); tone(1320, 0.16, 'square', null, 0.06); },
  error() { tone(160, 0.16, 'sawtooth', 120); },
  sleep() { tone(392, 0.3, 'sine'); tone(523, 0.4, 'sine', null, 0.12); tone(659, 0.5, 'sine', null, 0.24); },
  cluck() { tone(300, 0.07, 'square', 220); tone(340, 0.06, 'square', 260, 0.08); },
  click() { tone(700, 0.05, 'sine'); },
  buy() { tone(523, 0.1, 'sine'); tone(659, 0.1, 'sine', null, 0.08); tone(784, 0.18, 'sine', null, 0.16); },
};
