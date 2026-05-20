/**
 * Tiny WebAudio helper. Synthesizes short beeps via OscillatorNode so we
 * don't ship any audio assets. All beeps are gated on the caller's
 * audio-opt-in setting; this module never plays sound on its own.
 */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  return ctx;
}

function beep(frequency: number, durationMs: number, gain = 0.05): void {
  const c = getCtx();
  if (!c) return;
  try {
    if (c.state === 'suspended') {
      // Best-effort resume; ignore failures (browsers require a user
      // gesture for this and ChallengeCard runs from one).
      void c.resume();
    }
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(c.destination);
    osc.start();
    // Fade out to avoid the click on hard cutoff.
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + durationMs / 1000);
    osc.stop(c.currentTime + durationMs / 1000);
  } catch {
    // Audio is best-effort; never let it break the UI.
  }
}

export function playSuccess(): void {
  beep(660, 110);
  globalThis.setTimeout(() => beep(880, 140), 70);
}

export function playFailure(): void {
  beep(220, 180, 0.04);
}
