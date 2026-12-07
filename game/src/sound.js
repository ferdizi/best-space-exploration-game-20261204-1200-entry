// NULLWIND CARTOGRAPHER v2 — synthesized sound, no audio files.
// One job: every sound the game makes, built with WebAudio.

export function makeSound() {
  return { ctx: null, humOsc: null, humGain: null, muted: false };
}

export function ensureSound(sound) {
  if (sound.ctx) {
    if (sound.ctx.state === 'suspended') sound.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    sound.ctx = new Ctx();
    // Thrust hum: a low sawtooth through a lowpass, gain follows thrust.
    sound.humOsc = sound.ctx.createOscillator();
    sound.humOsc.type = 'sawtooth';
    sound.humOsc.frequency.value = 55;
    const filter = sound.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    sound.humGain = sound.ctx.createGain();
    sound.humGain.gain.value = 0;
    sound.humOsc.connect(filter);
    filter.connect(sound.humGain);
    sound.humGain.connect(sound.ctx.destination);
    sound.humOsc.start();
  } catch {
    sound.ctx = null;
  }
}

export function setThrustHum(sound, on) {
  if (!sound.ctx || !sound.humGain) return;
  const target = sound.muted || !on ? 0 : 0.05;
  sound.humGain.gain.setTargetAtTime(target, sound.ctx.currentTime, 0.08);
}

function blip(sound, freqA, freqB, dur, vol, type) {
  if (!sound.ctx || sound.muted) return;
  const t = sound.ctx.currentTime;
  const osc = sound.ctx.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freqA, t);
  osc.frequency.exponentialRampToValueAtTime(freqB, t + dur);
  const g = sound.ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(sound.ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playPing(sound) {
  blip(sound, 880, 1320, 0.18, 0.12, 'sine');
}

export function playChime(sound) {
  blip(sound, 659, 659, 0.22, 0.12, 'sine');
  setTimeout(() => blip(sound, 988, 988, 0.3, 0.12, 'sine'), 110);
}

export function playClunk(sound) {
  blip(sound, 120, 55, 0.22, 0.2, 'sine');
}

export function playAlarm(sound) {
  blip(sound, 220, 220, 0.12, 0.08, 'square');
}
