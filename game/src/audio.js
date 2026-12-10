// Sunpatch Farm — sound effects, synthesised with WebAudio.
// One job: tiny bleeps and splashes. No audio files, nothing fetched.

let actx = null;
let bus = null;
let silenced = false;

function audioCtx() {
  if (!actx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      actx = new AC();
      bus = actx.createGain();
      bus.gain.value = 0.25;
      bus.connect(actx.destination);
    } catch {
      return null;
    }
  }
  if (actx.state === 'suspended') void actx.resume();
  return actx;
}

/** Call from the first user gesture so the browser unlocks audio. */
export function unlockAudio() {
  audioCtx();
}

export function setMuted(value) {
  silenced = value;
  if (bus) bus.gain.value = value ? 0 : 0.25;
}

export function isMuted() {
  return silenced;
}

function tone(freq, seconds, type = 'sine', slideTo = null, delay = 0) {
  if (silenced) return;
  const ctx = audioCtx();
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
  gain.connect(bus);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noise(seconds, lowpass = 1200, delay = 0) {
  if (silenced) return;
  const ctx = audioCtx();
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
  gain.connect(bus);
  source.start(t0);
}

/**
 * Every effect as a list of steps. A step is
 * ['tone', freq, seconds, type, slideTo, delay] or
 * ['noise', seconds, lowpass, delay].
 */
const EFFECTS = {
  till: [['noise', 0.12, 500, 0], ['tone', 110, 0.1, 'triangle', 70, 0]],
  water: [['noise', 0.35, 2400, 0]],
  plant: [['tone', 520, 0.12, 'sine', 760, 0]],
  harvest: [['tone', 660, 0.1, 'sine', null, 0], ['tone', 880, 0.14, 'sine', null, 0.07]],
  coin: [['tone', 990, 0.09, 'square', null, 0], ['tone', 1320, 0.16, 'square', null, 0.06]],
  error: [['tone', 160, 0.16, 'sawtooth', 120, 0]],
  sleep: [['tone', 392, 0.3, 'sine', null, 0], ['tone', 523, 0.4, 'sine', null, 0.12], ['tone', 659, 0.5, 'sine', null, 0.24]],
  cluck: [['tone', 300, 0.07, 'square', 220, 0], ['tone', 340, 0.06, 'square', 260, 0.08]],
  click: [['tone', 700, 0.05, 'sine', null, 0]],
  buy: [['tone', 523, 0.1, 'sine', null, 0], ['tone', 659, 0.1, 'sine', null, 0.08], ['tone', 784, 0.18, 'sine', null, 0.16]],
};

function playEffect(name) {
  for (const step of EFFECTS[name] ?? []) {
    if (step[0] === 'noise') noise(step[1], step[2], step[3]);
    else tone(step[1], step[2], step[3], step[4], step[5]);
  }
}

export const sfx = {
  till() { playEffect('till'); },
  water() { playEffect('water'); },
  plant() { playEffect('plant'); },
  harvest() { playEffect('harvest'); },
  coin() { playEffect('coin'); },
  error() { playEffect('error'); },
  sleep() { playEffect('sleep'); },
  cluck() { playEffect('cluck'); },
  click() { playEffect('click'); },
  buy() { playEffect('buy'); },
};
