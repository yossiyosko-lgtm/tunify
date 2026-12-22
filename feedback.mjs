// Short bell phrases, scheduled on the audio clock to keep their rhythm.
let context;
export function enableFeedback() {
  try {
    context ??= new (window.AudioContext || window.webkitAudioContext)();
    if (context.state !== "running") context.resume().catch(() => {});
  } catch {
    /* Keep the preview usable without Web Audio. */
  }
}

// Offsets follow the label attack, cover reveal and settling accent.
const phrases = {
  correct: [
    [0, 523],
    [0.067, 659],
    [0.135, 784],
    [0.135, 1047],
  ],
  artist: [
    [0, 523],
    [0.095, 659],
  ],
  miss: [
    [0, 392],
    [0.105, 294],
  ],
};
function chime(outcome, level) {
  if (!level || context?.state !== "running") return;
  const bus = context.createGain();
  bus.gain.value = 0.112 * level;
  bus.connect(context.destination);
  const start = context.currentTime + 0.018;
  for (const [offset, hz] of phrases[outcome] ?? phrases.miss) {
    const at = start + offset;
    for (const harmonic of [1, 2]) {
      const tone = context.createOscillator(),
        env = context.createGain();
      tone.frequency.value = hz * harmonic;
      const decay = harmonic === 1 ? 0.195 : 0.09;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(harmonic === 1 ? 1 : 0.13, at + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      tone.connect(env).connect(bus);
      tone.start(at);
      tone.stop(at + decay);
    }
  }
  return bus;
}
const smooth = (x) => x * x * (3 - 2 * x);
export function musicLevel(ms) {
  if (ms >= 410) return 1;
  if (ms < 55) return 1 - 0.82 * smooth(Math.max(0, ms) / 55);
  if (ms <= 155) return 0.18;
  return 0.18 + 0.82 * smooth((ms - 155) / 255);
}
export function resultTransition(audio, outcome) {
  enableFeedback();
  const volume = audio.volume;
  let bus, frame;
  try {
    bus = chime(outcome, audio.muted ? 0 : volume);
  } catch {}
  if (!bus) return () => {};
  const start = performance.now();
  function reset() {
    cancelAnimationFrame(frame);
    bus.disconnect();
    audio.volume = volume;
  }
  function mix() {
    const elapsed = performance.now() - start;
    if (elapsed >= 410) return reset();
    if (!audio.ended && !audio.paused)
      audio.volume = volume * musicLevel(elapsed);
    frame = requestAnimationFrame(mix);
  }
  frame = requestAnimationFrame(mix);
  return reset;
}
