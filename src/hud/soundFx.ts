/**
 * Rich procedural Web Audio API soundscape & BGM engine (zero external audio files!).
 * Includes:
 * - Warm medieval chiptune/harp background music loop (lobby & battle moods)
 * - Real-time throttled combat SFX: archer twang, cannon boom+noise burst, mage arcane zap,
 *   hero slash/cast/level-up, chest fanfare, wave warhorn, coin pop, victory/defeat chords.
 */

let sharedCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let bgmTimer: number | null = null;
let bgmMode: 'off' | 'lobby' | 'battle' = 'off';
let bgmStep = 0;

const lastPlayedMap = new Map<string, number>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.45);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

function canPlayThrottled(key: string, minGapMs: number): boolean {
  const now = performance.now();
  const prev = lastPlayedMap.get(key) ?? 0;
  if (now - prev < minGapMs) return false;
  lastPlayedMap.set(key, now);
  return true;
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

/**
 * Gentle medieval fantasy lute/harp background music loop.
 * Call with `enabled=false` or `mode='off'` to cleanly stop.
 */
export function syncBackgroundMusic(enabled: boolean, mode: 'lobby' | 'battle'): void {
  if (typeof window === 'undefined') return;
  const nextMode: 'off' | 'lobby' | 'battle' = enabled ? mode : 'off';
  if (nextMode === bgmMode && (bgmTimer !== null || nextMode === 'off')) return;

  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
  bgmMode = nextMode;
  if (nextMode === 'off') return;

  // D minor / Dorian cozy medieval progression (Hz)
  const lobbyMelody = [293.66, 349.23, 440.0, 392.0, 329.63, 349.23, 293.66, 261.63];
  const lobbyBass = [146.83, 146.83, 174.61, 130.81];
  const battleMelody = [
    293.66, 349.23, 440.0, 440.0, 392.0, 349.23, 329.63, 293.66,
    293.66, 392.0, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63,
  ];
  const battleBass = [146.83, 146.83, 130.81, 130.81, 116.54, 116.54, 130.81, 146.83];

  const intervalMs = nextMode === 'battle' ? 270 : 480;
  bgmStep = 0;

  const tick = () => {
    const ctx = sharedCtx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    if (nextMode === 'lobby') {
      const m = lobbyMelody[bgmStep % lobbyMelody.length];
      // Soft plucked harp melody
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(m, now);
      g.gain.setValueAtTime(0.022, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);

      if (bgmStep % 2 === 0) {
        const b = lobbyBass[(bgmStep / 2) % lobbyBass.length];
        const bOsc = ctx.createOscillator();
        const bg = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(b, now);
        bg.gain.setValueAtTime(0.025, now);
        bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
        bOsc.connect(bg);
        bg.connect(ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.88);
      }
    } else {
      const m = battleMelody[bgmStep % battleMelody.length];
      // Crisp medieval march melody
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(m, now);
      g.gain.setValueAtTime(0.024, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);

      if (bgmStep % 2 === 0) {
        const b = battleBass[(bgmStep / 2) % battleBass.length];
        const bOsc = ctx.createOscillator();
        const bg = ctx.createGain();
        bOsc.type = 'sawtooth';
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 340;
        bOsc.frequency.setValueAtTime(b, now);
        bg.gain.setValueAtTime(0.022, now);
        bg.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
        bOsc.connect(lp);
        lp.connect(bg);
        bg.connect(ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.38);
      }

      // Soft marching drum pulse on beats 0, 4, 8, 12
      if (bgmStep % 4 === 0) {
        const dOsc = ctx.createOscillator();
        const dg = ctx.createGain();
        dOsc.type = 'sine';
        dOsc.frequency.setValueAtTime(98, now);
        dOsc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
        dg.gain.setValueAtTime(0.032, now);
        dg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        dOsc.connect(dg);
        dg.connect(ctx.destination);
        dOsc.start(now);
        dOsc.stop(now + 0.14);
      }
    }

    bgmStep = (bgmStep + 1) % 32;
  };

  bgmTimer = window.setInterval(tick, intervalMs);
}

/**
 * Lightweight synthesized UI click feedback.
 */
export function playHudClickSound(enabled: boolean, variant: 'soft' | 'shield' = 'soft'): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (variant === 'shield') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.22);
  } else {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export type BattleSfxEvent =
  | 'archer_shot'
  | 'cannon_shot'
  | 'cannon_boom'
  | 'mage_shot'
  | 'enemy_hit'
  | 'enemy_kill'
  | 'build'
  | 'upgrade'
  | 'sell'
  | 'leak'
  | 'wave_horn'
  | 'spell_arrow'
  | 'spell_meteor'
  | 'spell_freeze'
  | 'hero_slash'
  | 'hero_skill'
  | 'hero_levelup'
  | 'chest'
  | 'victory'
  | 'defeat';

/**
 * Rich, punchy real-time combat SFX with smart per-event throttling so battles sound alive
 * without clipping or lagging even at x3 speed!
 */
export function playBattleSfx(enabled: boolean, event: BattleSfxEvent): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const minGap =
    event === 'archer_shot'
      ? 65
      : event === 'mage_shot'
        ? 85
        : event === 'cannon_shot'
          ? 120
          : event === 'cannon_boom'
            ? 110
            : event === 'enemy_hit'
              ? 60
              : event === 'enemy_kill'
                ? 70
                : event === 'hero_slash'
                  ? 110
                  : 0;
  if (minGap > 0 && !canPlayThrottled(event, minGap)) return;

  const now = ctx.currentTime;

  switch (event) {
    case 'archer_shot': {
      // Bowstring twang + subtle arrow whoosh
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(310 + Math.random() * 45, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.08);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    case 'cannon_shot': {
      // Heavy iron cannon thump + gunpowder puff
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);

      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(620, now);
      bp.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.09, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.2);
      return;
    }

    case 'cannon_boom': {
      // Punchy AoE detonation boom with filtered crackle
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.26);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);

      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const nlp = ctx.createBiquadFilter();
      nlp.type = 'lowpass';
      nlp.frequency.setValueAtTime(900, now);
      nlp.frequency.exponentialRampToValueAtTime(160, now + 0.28);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.11, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      noise.connect(nlp);
      nlp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.32);
      return;
    }

    case 'mage_shot': {
      // Shimmering arcane bolt zap
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640 + Math.random() * 120, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.13);
      g.gain.setValueAtTime(0.048, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    case 'enemy_hit': {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.045);
      g.gain.setValueAtTime(0.025, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    case 'enemy_kill': {
      // Crisp coin pop chime
      [587.33, 880].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.03);
        g.gain.setValueAtTime(0.045, now + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.13);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.03);
        osc.stop(now + i * 0.03 + 0.14);
      });
      return;
    }

    case 'build':
    case 'upgrade': {
      const notes = event === 'upgrade' ? [392, 523.25, 659.25, 784] : [293.66, 440, 587.33];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.05);
        g.gain.setValueAtTime(0.075, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.22);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.24);
      });
      return;
    }

    case 'sell': {
      [523.25, 392].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.05);
        g.gain.setValueAtTime(0.06, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.14);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.15);
      });
      return;
    }

    case 'leak': {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.22);
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
      return;
    }

    case 'wave_horn': {
      // Heroic medieval brass warhorn call
      [196, 293.66].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(920, now);
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now + idx * 0.08);
        g.gain.setValueAtTime(0.001, now + idx * 0.08);
        g.gain.linearRampToValueAtTime(0.07, now + idx * 0.08 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.52);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.55);
      });
      return;
    }

    case 'spell_arrow': {
      for (let i = 0; i < 4; i++) {
        const noise = ctx.createBufferSource();
        noise.buffer = getNoiseBuffer(ctx);
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(1400 - i * 160, now + i * 0.06);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.06, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.14);
        noise.connect(hp);
        hp.connect(g);
        g.connect(ctx.destination);
        noise.start(now + i * 0.06);
        noise.stop(now + i * 0.06 + 0.16);
      }
      return;
    }

    case 'spell_meteor': {
      playBattleSfx(true, 'cannon_boom');
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.47);
      return;
    }

    case 'spell_freeze': {
      [880, 1174.66, 1567.98].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.045);
        g.gain.setValueAtTime(0.065, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.34);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.36);
      });
      return;
    }

    case 'hero_slash': {
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1250, now);
      hp.frequency.exponentialRampToValueAtTime(420, now + 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      noise.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.13);
      return;
    }

    case 'hero_skill': {
      [440, 587.33, 880].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.04);
        g.gain.setValueAtTime(0.09, now + i * 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.28);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.3);
      });
      return;
    }

    case 'hero_levelup':
    case 'chest': {
      const notes =
        event === 'hero_levelup'
          ? [523.25, 659.25, 783.99, 1046.5]
          : [587.33, 739.99, 880, 1174.66];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.065);
        g.gain.setValueAtTime(0.095, now + i * 0.065);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.3);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 0.32);
      });
      return;
    }

    case 'victory': {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.09);
        g.gain.setValueAtTime(0.11, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.48);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.52);
      });
      return;
    }

    case 'defeat': {
      [293.66, 261.63, 220, 174.61].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 540;
        osc.frequency.setValueAtTime(f, now + i * 0.14);
        g.gain.setValueAtTime(0.075, now + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.42);
        osc.connect(lp);
        lp.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 0.44);
      });
      return;
    }
  }
}

/** Backwards-compatible wrapper for older call sites */
export function playGeoBowSound(
  enabled: boolean,
  event: 'twang' | 'hit' | 'kill' | 'upgrade' | 'build' | 'leak' | 'boom' | 'cast',
): void {
  const map: Record<typeof event, BattleSfxEvent> = {
    twang: 'archer_shot',
    hit: 'enemy_hit',
    kill: 'enemy_kill',
    upgrade: 'upgrade',
    build: 'build',
    leak: 'leak',
    boom: 'cannon_boom',
    cast: 'mage_shot',
  };
  playBattleSfx(enabled, map[event]);
}
