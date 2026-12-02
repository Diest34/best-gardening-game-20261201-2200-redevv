// Hollowbrook Garden: every sound is synthesised with WebAudio — no files.
// A quiet helper that stays silent when the browser has no audio (headless).
let context = null;

function audio(world) {
  if (world.muted) return null;
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(ctx, freq, at, dur, type = 'sine', gain = 0.08) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + at);
  amp.gain.setValueAtTime(0, ctx.currentTime + at);
  amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + at + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.05);
}

function noise(ctx, at, dur, gain = 0.05) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(ctx.currentTime + at);
}

export function playSound(world, name) {
  const ctx = audio(world);
  if (!ctx) return;
  try {
    if (name === 'plant') tone(ctx, 520, 0, 0.12, 'triangle', 0.07);
    else if (name === 'till') { noise(ctx, 0, 0.12, 0.06); tone(ctx, 180, 0, 0.1, 'triangle', 0.05); }
    else if (name === 'water') noise(ctx, 0, 0.35, 0.07);
    else if (name === 'harvest') { tone(ctx, 660, 0, 0.12, 'sine', 0.08); tone(ctx, 880, 0.09, 0.16, 'sine', 0.08); }
    else if (name === 'coin') { tone(ctx, 990, 0, 0.1, 'sine', 0.07); tone(ctx, 1320, 0.07, 0.14, 'sine', 0.06); }
    else if (name === 'buy') tone(ctx, 740, 0, 0.1, 'triangle', 0.06);
    else if (name === 'weed') { tone(ctx, 300, 0, 0.08, 'square', 0.04); noise(ctx, 0, 0.08, 0.04); }
    else if (name === 'error') tone(ctx, 140, 0, 0.16, 'square', 0.05);
    else if (name === 'day') { tone(ctx, 523, 0, 0.12, 'sine', 0.06); tone(ctx, 659, 0.1, 0.12, 'sine', 0.06); tone(ctx, 784, 0.2, 0.2, 'sine', 0.06); }
    else if (name === 'year') { [523, 659, 784, 1047].forEach((f, i) => tone(ctx, f, i * 0.14, 0.22, 'sine', 0.07)); }
  } catch {
    // A sound that cannot play is never a reason to stop the game.
  }
}
