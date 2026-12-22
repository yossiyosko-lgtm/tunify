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

const phrases = {
  correct: [
    [0, 523],
    [0.095, 659],
    [0.19, 784],
    [0.315, 1047],
    [0.315, 523],
    [0.46, 1319],
  ],
  artist: [
    [0, 440],
    [0.14, 554],
    [0.29, 659],
  ],
  miss: [
    [0, 392],
    [0.16, 330],
    [0.32, 247],
    [0.32, 165],
  ],
};
function chime(outcome, volume) {
  if (!volume || context?.state !== "running") return;
  const bus = context.createGain();
  bus.gain.value = volume * 0.105;
  bus.connect(context.destination);
  const start = context.currentTime + 0.055;
  for (const [offset, hz] of phrases[outcome] ?? phrases.miss) {
    const at = start + offset;
    for (const harmonic of [1, 2]) {
      const tone = context.createOscillator(),
        env = context.createGain();
      tone.frequency.value = hz * harmonic;
      const decay = harmonic === 1 ? 0.44 : 0.18;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(harmonic === 1 ? 1 : 0.16, at + 0.009);
      env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      tone.connect(env).connect(bus);
      tone.start(at);
      tone.stop(at + decay);
    }
  }
  return bus;
}

export function resultTransition(audio, outcome, onBlocked) {
  const volume = audio.volume;
  const ended = audio.ended;
  audio.pause();
  enableFeedback();
  let bus,
    frame,
    stopped = false;
  try {
    bus = chime(outcome, audio.muted ? 0 : volume);
  } catch {}
  const timer = setTimeout(
    async () => {
      bus?.disconnect();
      bus = null;
      if (ended || audio.ended) return;
      audio.volume = volume * 0.035;
      try {
        await audio.play();
      } catch {
        if (!stopped) {
          audio.volume = volume;
          onBlocked();
        }
        return;
      }
      if (stopped) return;
      const start = performance.now();
      function fade() {
        const x = Math.min(1, (performance.now() - start) / 650);
        audio.volume = volume * (0.035 + 0.965 * x * x * (3 - 2 * x));
        if (x < 1) frame = requestAnimationFrame(fade);
      }
      fade();
    },
    bus ? (outcome === "correct" ? 890 : 760) : 100,
  );
  return () => {
    stopped = true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    bus?.disconnect();
    audio.volume = volume;
  };
}
