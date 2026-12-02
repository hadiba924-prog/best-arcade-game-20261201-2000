// Synthesised sound effects (WebAudio, no audio files, no network). The engine
// is created lazily on the first user gesture, so a silent page load or a
// headless screenshot never touches the audio device; every call before that
// is a harmless no-op.
export function createSound() {
  let context = null;
  let master = null;
  let noiseBuffer = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      const length = context.sampleRate;
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      context = null;
      return false;
    }
    return true;
  }

  /** Resume after a user gesture; safe to call any time. */
  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(freq, endFreq, seconds, type, volume, when = 0) {
    if (!ensure() || !context) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 1), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, volume, filterFreq, when = 0) {
    if (!ensure() || !context) return;
    const t0 = context.currentTime + when;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start(t0);
    source.stop(t0 + seconds + 0.02);
  }

  return {
    unlock,
    shoot() {
      tone(880, 320, 0.09, 'square', 0.12);
    },
    enemyShoot() {
      tone(220, 140, 0.12, 'sawtooth', 0.08);
    },
    explosion(big = false) {
      noise(big ? 0.5 : 0.28, big ? 0.5 : 0.3, big ? 900 : 1400);
      tone(big ? 160 : 220, 40, big ? 0.45 : 0.25, 'sine', 0.35);
    },
    hit() {
      noise(0.2, 0.35, 700);
      tone(140, 60, 0.2, 'sawtooth', 0.25);
    },
    powerup() {
      tone(523, 523, 0.09, 'sine', 0.25);
      tone(659, 659, 0.09, 'sine', 0.25, 0.08);
      tone(784, 784, 0.16, 'sine', 0.28, 0.16);
    },
    waveClear() {
      tone(392, 392, 0.1, 'triangle', 0.25);
      tone(523, 523, 0.1, 'triangle', 0.25, 0.09);
      tone(659, 659, 0.18, 'triangle', 0.28, 0.18);
    },
    bossAlarm() {
      tone(110, 110, 0.22, 'sawtooth', 0.2);
      tone(110, 110, 0.22, 'sawtooth', 0.2, 0.28);
    },
    gameOver() {
      tone(392, 392, 0.18, 'triangle', 0.25);
      tone(311, 311, 0.18, 'triangle', 0.25, 0.18);
      tone(233, 180, 0.5, 'triangle', 0.28, 0.36);
    },
  };
}
