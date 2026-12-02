// Synthesised sound effects with WebAudio — no audio files, nothing fetched.
// Everything is a no-op until the first user gesture creates the audio context,
// so a silent first paint (or a headless screenshot) never throws.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.14;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, endFreq, dur, type, vol, delay = 0) {
    const c = ensure();
    if (!c || !master) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() {
      ensure();
    },
    setMuted(m) {
      muted = m;
    },
    /** A pickup blip that climbs in pitch with the combo. */
    collect(combo) {
      const base = 520 + Math.min(combo, 8) * 55;
      tone(base, base * 1.6, 0.09, 'sine', 0.5);
      tone(base * 2, base * 2.4, 0.07, 'triangle', 0.18, 0.02);
    },
    /** A low thud when the ray is hit. */
    hit() {
      tone(160, 42, 0.28, 'sawtooth', 0.6);
      tone(90, 30, 0.32, 'square', 0.3, 0.02);
    },
    /** A quick sweep for the dash. */
    dash() {
      tone(300, 980, 0.14, 'sine', 0.35);
    },
    /** A bright arpeggio when a new wave begins. */
    wave() {
      [523, 659, 784].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.35, i * 0.07));
    },
    /** A short descending phrase for game over. */
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.22, 'triangle', 0.4, i * 0.14));
    },
    /** A soft click for menus. */
    click() {
      tone(700, 900, 0.05, 'sine', 0.25);
    },
  };
}
