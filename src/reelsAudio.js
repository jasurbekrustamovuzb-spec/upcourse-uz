// Reels rejimi musiqasi.
// Reels/shorts'larda eng ko'p ishlatiladigan JANRLAR (phonk, hype/dance, trap, afro, lo-fi) uslubidagi
// ORIGINAL loop'lar: hammasi WebAudio orqali brauzerning o'zida sintez qilinadi, audio fayl yuklanmaydi.
// Hech bir mavjud qo'shiqning kuyi ishlatilmagan.
// Haqiqiy mp3 trek qo'shish uchun: src/reelsCatalog.js

import { DEFAULT_TRACK, MUSIC_OPTIONS, REELS_TRACKS } from './reelsCatalog.js';

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const N = null;
// 16 belgi = bir takt (16-lik nota). x = zarba, X = urg'u, o = yengil (ghost), . = jimlik
const pat = (s) => Array.from(String(s || '').padEnd(16, '.')).map((c) => (c === 'X' ? 1.25 : c === 'x' ? 1 : c === 'o' ? 0.5 : 0));

// Har bir janr: tempi, akkordlar (4 takt), zarb naqshlari, bas va "hook" melodiyasi.
const MOODS = {
  // Drift phonk: cowbell hook + chuqur 808 + qorong'i pad
  phonk: {
    bpm: 138, tone: 14000, reverb: 0.1, kickKind: 'deep',
    chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]], pad: 0.03,
    kick: 'x.....x...x.....', snare: '', clap: '....X.......X...', hat: 'x.x.x.x.x.x.xxxx', open: '', shaker: '', rim: '',
    bass: { type: '808', roots: [33, 33, 29, 31], hits: 'x.....x...x...o.' },
    lead: {
      inst: 'cowbell', vel: 1,
      hook: [
        [69, N, N, 72, N, N, 69, N, 76, N, 74, N, 72, N, N, N],
        [69, N, N, 72, N, N, 69, N, 74, N, 72, N, 71, N, N, N],
        [69, N, N, 72, N, N, 69, N, 76, N, 74, N, 72, N, N, N],
        [67, N, N, 69, N, N, 72, N, 71, N, 69, N, 67, N, N, N],
      ],
    },
  },
  // Hype / dance: four-on-the-floor + yorqin saw arpeggio
  hype: {
    bpm: 124, tone: 14000, reverb: 0.16, kickKind: 'punch',
    chords: [[60, 63, 67], [56, 60, 63], [63, 67, 70], [58, 62, 65]], pad: 0.025,
    kick: 'x...x...x...x...', snare: '', clap: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', open: '..x...x...x...x.', shaker: '', rim: '',
    bass: { type: 'sub', roots: [48, 44, 51, 46], hits: '..x...x...x...x.' },
    lead: { inst: 'saw', vel: 1, hold: 1.7, shift: 12, arp: [0, N, 1, N, 2, N, 3, N, 0, N, 1, N, 2, N, 1, N] },
  },
  // Trap: half-time, uzun 808, sovuq qo'ng'iroq melodiyasi
  trap: {
    bpm: 144, tone: 14000, reverb: 0.2, kickKind: 'deep',
    chords: [[64, 67, 71], [60, 64, 67], [55, 59, 62], [62, 66, 69]], pad: 0.02,
    kick: 'X.......o.x.....', snare: '', clap: '........X.......', hat: 'x.x.x.x.x.x.xxxx', open: '', shaker: '', rim: '',
    bass: { type: '808', roots: [40, 36, 43, 38], hits: 'x.......o.x.....' },
    lead: {
      inst: 'bell', vel: 1.1, hold: 3,
      hook: [
        [79, N, N, 76, N, N, 71, N, N, N, 76, N, N, N, N, N],
        [79, N, N, 76, N, N, 72, N, N, N, 76, N, N, N, N, N],
        [79, N, N, 74, N, N, 71, N, N, N, 74, N, N, N, N, N],
        [78, N, N, 74, N, N, 69, N, N, N, 74, N, N, N, 76, 78],
      ],
    },
  },
  // Afro / amapiano groove: log drum + marimba riff + shaker
  afro: {
    bpm: 112, swing: 0.07, tone: 14000, reverb: 0.14, kickKind: 'soft',
    chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], pad: 0.02,
    kick: 'x...x...x...x...', snare: '', clap: '', hat: '', open: '', shaker: 'xoxoxoxoxoxoxoxo', rim: '....o..o....x...',
    bass: { type: 'log', roots: [45, 41, 48, 43], hits: 'x..x..x...x...x.', offsets: [0, 0, 7, 0, 5] },
    lead: {
      inst: 'marimba', vel: 1.2,
      hook: [[76, N, N, 74, N, 72, N, N, 74, N, 76, N, N, 72, N, 69]],
    },
  },
  // Dembow / reggaeton: klassik "boom-ch-boom-chick" ritmi + gitara-pluck arpeggio
  dembow: {
    bpm: 96, tone: 14000, reverb: 0.12, kickKind: 'punch',
    chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], pad: 0.02,
    kick: 'x...x...x...x...', snare: '...x..x....x..x.', clap: '', hat: 'x.x.x.x.x.x.x.x.', open: '', shaker: 'xxxxxxxxxxxxxxxx', rim: '',
    bass: { type: 'sub', roots: [45, 41, 48, 43], hits: 'x..x..x.x..x..x.' },
    lead: { inst: 'pluck', vel: 1.1, hold: 2, shift: 12, arp: [0, N, 1, N, 2, N, 1, N, 0, N, 1, N, 3, N, 2, N] },
  },
  // Jersey club: tez "tepkili" zarblar + qo'ng'iroq chop
  jersey: {
    bpm: 140, tone: 14000, reverb: 0.1, kickKind: 'punch',
    chords: [[62, 65, 69], [58, 62, 65], [65, 69, 72], [60, 64, 67]], pad: 0.02,
    kick: 'x..x..x.x..x..x.', snare: '', clap: '....x.......x..o', hat: 'o.o.o.o.o.o.o.xx', open: '..x.......x.....', shaker: '', rim: '',
    bass: { type: 'sub', roots: [38, 34, 41, 36], hits: 'x..x..x.x..x..x.' },
    lead: {
      inst: 'bell', vel: 1, hold: 1.2,
      hook: [
        [74, N, 77, N, 81, N, N, 77, N, 74, N, N, 77, N, 74, N],
        [74, N, 77, N, 81, N, N, 77, N, 74, N, N, 70, N, 74, N],
        [77, N, 81, N, 84, N, N, 81, N, 77, N, N, 81, N, 77, N],
        [76, N, 79, N, 83, N, N, 79, N, 76, N, N, 79, N, 76, N],
      ],
    },
  },
  // Synthwave: retro 80-yillar, tez saw arpeggio + baraban
  wave: {
    bpm: 104, tone: 12000, reverb: 0.28, kickKind: 'punch',
    chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], pad: 0.05,
    kick: 'x...x...x...x...', snare: '....X.......X...', clap: '', hat: 'x.x.x.x.x.x.x.x.', open: '', shaker: '', rim: '',
    bass: { type: 'sub', roots: [45, 41, 36, 43], hits: 'x.xxx.xxx.xxx.xx' },
    lead: { inst: 'saw', vel: 0.9, hold: 1.1, shift: 12, arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 1] },
  },
  // 8-bit / o'yin musiqasi: chiptune
  game: {
    bpm: 150, tone: 12000, reverb: 0.04, kickKind: 'soft',
    chords: [[60, 64, 67], [62, 65, 69], [65, 69, 72], [67, 71, 74]], pad: 0.012,
    kick: 'x.......x.......', snare: '....X.......X...', clap: '', hat: 'xxxxxxxxxxxxxxxx', open: '', shaker: '', rim: '',
    bass: { type: 'sub', roots: [48, 50, 53, 55], hits: 'x.x.x.x.x.x.x.x.' },
    lead: {
      inst: 'chip', vel: 1, hold: 1.6,
      hook: [
        [72, N, 76, N, 79, N, 76, N, 72, N, 76, N, 79, N, 81, 79],
        [74, N, 77, N, 81, N, 77, N, 74, N, 77, N, 81, N, 79, 77],
        [77, N, 81, N, 84, N, 81, N, 77, N, 81, N, 84, N, 86, 84],
        [79, N, 83, N, 86, N, 83, N, 79, N, 83, N, 86, N, 83, 79],
      ],
    },
  },
  // Sharq trap: sharqona (frigiy-dominant) ud melodiyasi + trap zarblari
  sharq: {
    bpm: 132, tone: 14000, reverb: 0.2, kickKind: 'deep',
    chords: [[57, 61, 64], [57, 61, 64], [58, 62, 65], [57, 61, 64]], pad: 0.03,
    kick: 'X.......o.x.....', snare: '', clap: '........X.......', hat: 'x.x.x.x.x.x.xxxx', open: '', shaker: '', rim: 'o..x..o...x..o..',
    bass: { type: '808', roots: [33, 33, 34, 33], hits: 'x.......o.x.....' },
    lead: {
      inst: 'oud', vel: 1.1, hold: 2,
      hook: [
        [69, N, 70, N, 73, N, 70, N, 69, N, N, N, 70, N, 69, N],
        [74, N, 73, N, 70, N, 73, N, 74, N, N, N, 77, N, 76, N],
        [69, N, 70, N, 73, N, 70, N, 69, N, N, N, 70, N, 69, N],
        [77, N, 76, N, 74, N, 73, N, 70, N, 73, N, 69, N, N, N],
      ],
    },
  },
  // Brazil funk (baile): tamborzao ritmi + qisqa stab
  funk: {
    bpm: 130, tone: 14000, reverb: 0.1, kickKind: 'deep',
    chords: [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 60, 64]], pad: 0.02,
    kick: 'x..x..x.x..x..x.', snare: '', clap: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', open: '', shaker: '', rim: 'x..x..x.x..x..x.',
    bass: { type: '808', roots: [38, 34, 36, 33], hits: 'x..x..x.x..x..x.' },
    lead: { inst: 'saw', vel: 0.85, hold: 0.9, shift: 12, arp: [0, N, N, 1, N, N, 2, N, 0, N, N, 1, N, N, 3, N] },
  },
  // Lo-fi: sokin variant (diqqat to'plash uchun)
  lofi: {
    bpm: 76, swing: 0.12, tone: 3200, reverb: 0.3, kickKind: 'soft',
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 64]], pad: 0.035,
    kick: 'x.....o...x.....', snare: '', clap: '', hat: 'o.o.o.o.o.o.o.o.', open: '', shaker: '', rim: '....x.......x...',
    bass: { type: 'sub', roots: [45, 41, 48, 43], hits: 'x.....x.......o.' },
    lead: { inst: 'epiano', vel: 1, hold: 4, shift: 12, arp: [0, N, N, 2, N, N, 1, N, 3, N, N, N, 2, N, 1, N] },
  },
};
['kick', 'snare', 'clap', 'hat', 'open', 'shaker', 'rim'].forEach((key) => { Object.values(MOODS).forEach((m) => { m[key] = pat(m[key]); }); });
Object.values(MOODS).forEach((m) => { m.bass.hits = pat(m.bass.hits); });

const SYNTH_IDS = Object.keys(MOODS);
const trackFor = (id) => REELS_TRACKS.find((t) => t.id === id);
const normalize = (id) => (SYNTH_IDS.includes(id) || trackFor(id) ? id : DEFAULT_TRACK);

// Savol almashganda janr ham almashadi (reelsda har bir "surish" — yangi sado kabi).
export function moodForQuestion(index) {
  return MUSIC_OPTIONS[Math.abs(index) % MUSIC_OPTIONS.length].id;
}

export function createReelsAudio() {
  let ctx = null;
  let bus = null;
  let master = null;
  let tone = null;
  let wet = null;
  let sat = null;
  let sfxGain = null;
  let noiseBuf = null;
  let timer = null;
  let mood = normalize(DEFAULT_TRACK);
  let pending = null;
  let nextTime = 0;
  let step = 0;
  let volume = 0.35;
  let playing = false;
  let el = null; // mp3 trek uchun <audio>

  function makeImpulse(seconds, decay) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
    return buffer;
  }

  function ensure() {
    if (ctx) return true;
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return false;
    try { ctx = new AudioCtx({ latencyHint: 'playback' }); } catch { ctx = new AudioCtx(); }
    // bus -> kompressor -> limiter -> master(ovoz balandligi) -> ton filtri -> chiqish
    bus = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 6; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.18;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.06;
    master = ctx.createGain();
    master.gain.value = 0;
    tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 14000;
    const reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(1.1, 2.8);
    wet = ctx.createGain();
    wet.gain.value = 0.14;
    bus.connect(comp);
    const makeup = ctx.createGain();
    makeup.gain.value = 1.8;
    comp.connect(makeup);
    comp.connect(reverb);
    reverb.connect(wet);
    wet.connect(makeup);
    makeup.connect(limiter);
    limiter.connect(master);
    master.connect(tone);
    tone.connect(ctx.destination);
    // 808/bas uchun yumshoq "to'yintirish": telefon dinamigida past tovush ham eshitilishi uchun
    sat = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i += 1) { const x = (i / (curve.length - 1)) * 2 - 1; curve[i] = Math.tanh(2.4 * x); }
    sat.curve = curve;
    sat.oversample = '2x';
    sat.connect(bus);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.6;
    sfxGain.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i += 1) nd[i] = Math.random() * 2 - 1;
    return true;
  }

  function osc(type, freq, when, duration, gain, attack, dest, detune = 0) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    o.connect(g);
    g.connect(dest || bus);
    o.start(when);
    o.stop(when + duration + 0.05);
  }

  function noise(when, duration, type, freq, gain, attack, q = 0.7) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    src.connect(f);
    f.connect(g);
    g.connect(bus);
    src.start(when, Math.random());
    src.stop(when + duration + 0.05);
  }

  /* ---------- Zarblar ---------- */
  function kick(t, v, kind) {
    const spec = { deep: [165, 44, 0.1, 0.5, 0.7], punch: [150, 50, 0.06, 0.26, 0.7], soft: [115, 48, 0.12, 0.32, 0.5] }[kind] || [115, 48, 0.12, 0.32, 0.6];
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(spec[0], t);
    o.frequency.exponentialRampToValueAtTime(spec[1], t + spec[2]);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(spec[4] * Math.min(v, 1), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + spec[3]);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + spec[3] + 0.05);
    if (kind !== 'soft') noise(t, 0.02, 'highpass', 3000, 0.18 * Math.min(v, 1), 0.001);
  }
  const clap = (t, v) => { [0, 0.011, 0.022].forEach((d) => noise(t + d, 0.03, 'bandpass', 1500, 0.34 * v, 0.001, 0.9)); noise(t + 0.03, 0.18, 'bandpass', 1400, 0.26 * v, 0.002, 0.8); };
  const snare = (t, v) => { noise(t, 0.16, 'highpass', 1800, 0.2 * v, 0.002); osc('sine', 190, t, 0.12, 0.18 * v, 0.002); };
  const hat = (t, v, open) => noise(t, open ? 0.24 : 0.05, 'highpass', 7500, (open ? 0.12 : 0.11) * v, 0.002);
  const shaker = (t, v) => noise(t, 0.05, 'bandpass', 6500, 0.12 * v, 0.004, 1.2);
  const rim = (t, v) => { osc('square', 820, t, 0.04, 0.12 * v, 0.001); noise(t, 0.04, 'highpass', 3500, 0.1 * v, 0.001); };

  /* ---------- Bas ---------- */
  function bass(type, f, t, d, v) {
    if (type === '808') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f * 1.7, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      const len = Math.max(0.2, d * 0.95);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.34 * Math.min(v, 1), t + 0.006);
      g.gain.setValueAtTime(0.34 * Math.min(v, 1), t + len * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g);
      g.connect(sat);
      o.start(t);
      o.stop(t + len + 0.05);
      osc('triangle', f * 2, t, Math.min(len, 0.4), 0.12, 0.006, sat);
    } else if (type === 'log') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f * 1.8, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.42 * Math.min(v, 1), t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g);
      g.connect(sat);
      o.start(t);
      o.stop(t + 0.35);
      osc('triangle', f * 2, t, 0.14, 0.12, 0.004, sat);
    } else {
      // 'sub': qisqa, yumshoq bas
      osc('sine', f, t, Math.min(Math.max(d, 0.15), 0.5), 0.36 * Math.min(v, 1), 0.006, sat);
      osc('triangle', f * 2, t, 0.12, 0.08, 0.004, sat);
    }
  }

  /* ---------- Melodiya asboblari ---------- */
  const instruments = {
    cowbell: (f, t, d, v = 1) => {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(f * 3, 5000);
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.32 * v, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      bp.connect(g);
      g.connect(bus);
      [f, f * 1.504].forEach((freq) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = freq; o.connect(bp); o.start(t); o.stop(t + 0.32); });
    },
    saw: (f, t, d, v = 1) => {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 4;
      lp.frequency.setValueAtTime(5200, t);
      lp.frequency.exponentialRampToValueAtTime(1400, t + d);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.12 * v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d * 1.05);
      [-7, 7].forEach((cents) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents; o.connect(lp); o.start(t); o.stop(t + d * 1.1); });
      lp.connect(g);
      g.connect(bus);
    },
    bell: (f, t, d, v = 1) => { osc('sine', f, t, d * 1.6, 0.2 * v, 0.004); osc('sine', f * 2.76, t, d * 0.8, 0.07 * v, 0.003); osc('sine', f * 5.4, t, d * 0.3, 0.03 * v, 0.003); },
    marimba: (f, t, d, v = 1) => { osc('sine', f, t, d * 0.55, 0.26 * v, 0.003); osc('sine', f * 4, t, 0.08, 0.08 * v, 0.002); },
    pluck: (f, t, d, v = 1) => {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3800, t);
      lp.frequency.exponentialRampToValueAtTime(700, t + 0.3);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2 * v, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp);
      const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = f * 2; o2.detune.value = 5; o2.connect(lp);
      lp.connect(g); g.connect(bus);
      o.start(t); o.stop(t + 0.42); o2.start(t); o2.stop(t + 0.42);
    },
    chip: (f, t, d, v = 1) => { osc('square', f, t, d * 0.8, 0.075 * v, 0.002); osc('square', f * 2.003, t, d * 0.5, 0.03 * v, 0.002); },
    oud: (f, t, d, v = 1) => {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 2;
      lp.frequency.setValueAtTime(3000, t);
      lp.frequency.exponentialRampToValueAtTime(500, t + 0.28);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24 * v, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      [-6, 6].forEach((c) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(lp); o.start(t); o.stop(t + 0.55); });
      lp.connect(g); g.connect(bus);
      osc('triangle', f / 2, t, 0.3, 0.1 * v, 0.004);
    },
    epiano: (f, t, d, v = 1) => { osc('sine', f, t, d * 1.1, 0.12 * v, 0.008); osc('sine', f * 4, t, 0.18, 0.035 * v, 0.003); osc('triangle', f, t, d * 0.8, 0.04 * v, 0.01, undefined, 7); },
  };

  function playStep(m, bar, s, t, stepDur) {
    const chord = m.chords[bar % m.chords.length];
    if (s === 0 && m.pad) chord.forEach((n, i) => osc('sine', hz(n), t, stepDur * 16 * 1.05, m.pad, 0.5, undefined, i % 2 ? 6 : -6));
    if (m.kick[s]) kick(t, m.kick[s], m.kickKind);
    if (m.snare[s]) snare(t, m.snare[s]);
    if (m.clap[s]) clap(t, m.clap[s]);
    if (m.hat[s]) hat(t, m.hat[s] * (s % 4 === 0 ? 1 : 0.8), false);
    if (m.open[s]) hat(t, m.open[s], true);
    if (m.shaker[s]) shaker(t, m.shaker[s]);
    if (m.rim[s]) rim(t, m.rim[s]);
    const b = m.bass;
    if (b.hits[s]) {
      let len = 1;
      while (len < 16 - s && !b.hits[s + len]) len += 1;
      let idx = 0;
      for (let k = 0; k < s; k += 1) if (b.hits[k]) idx += 1;
      const note = b.roots[bar % b.roots.length] + (b.offsets ? b.offsets[idx % b.offsets.length] : 0);
      bass(b.type, hz(note), t, len * stepDur, b.hits[s]);
    }
    const l = m.lead;
    let note = N;
    if (l.hook) note = l.hook[bar % l.hook.length][s];
    else if (l.arp && l.arp[s] !== N) { const tones = [...chord, chord[0] + 12]; note = tones[l.arp[s] % tones.length] + (l.shift || 0); }
    if (note !== N && note !== undefined) instruments[l.inst](hz(note), t, stepDur * (l.hold || 2), l.vel ?? 1);
  }

  function applyMood(id) {
    mood = id;
    step = 0;
    const m = MOODS[id];
    if (m && ctx) {
      tone.frequency.setTargetAtTime(m.tone, ctx.currentTime, 0.05);
      wet.gain.setTargetAtTime(m.reverb, ctx.currentTime, 0.05);
    }
  }

  function schedule() {
    if (!ctx || !playing || trackFor(mood)) return;
    while (nextTime < ctx.currentTime + 0.5) {
      if (pending && step % 16 === 0) { const next = pending; pending = null; applyMood(next); }
      const m = MOODS[mood];
      const stepDur = 60 / m.bpm / 4;
      const bar = Math.floor(step / 16) % 4;
      const s = step % 16;
      const swing = m.swing && s % 2 === 1 ? m.swing * stepDur : 0;
      playStep(m, bar, s, nextTime + swing, stepDur);
      nextTime += stepDur;
      step += 1;
    }
  }

  /* ---------- mp3 treklar ---------- */
  function loadTrack() {
    const track = trackFor(mood);
    if (!track) { el?.pause(); return; }
    if (!el) { el = new Audio(); el.loop = true; el.preload = 'auto'; }
    if (el.dataset.id !== track.id) { el.src = track.src; el.dataset.id = track.id; }
    el.volume = Math.min(1, volume * 1.5);
    if (playing) { const p = el.play(); p?.catch?.(() => {}); }
  }

  // Sintezator ishga tushadi (taymer yo'q bo'lsa) va ovoz yumshoq ko'tariladi.
  function runSynth() {
    if (timer) return;
    nextTime = ctx.currentTime + 0.1;
    applyMood(mood);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.8);
    timer = window.setInterval(schedule, 120);
    schedule();
  }

  // Ovozni to'satdan emas, juda qisqa fade bilan o'chiradi, so'ng kontekstni yopadi.
  function silence() {
    playing = false;
    pending = null;
    window.clearInterval(timer);
    timer = null;
    el?.pause();
    if (!ctx) return;
    const old = ctx;
    const oldMaster = master;
    ctx = null;
    try {
      const now = old.currentTime;
      oldMaster.gain.cancelScheduledValues(now);
      oldMaster.gain.setValueAtTime(oldMaster.gain.value, now);
      oldMaster.gain.linearRampToValueAtTime(0, now + 0.025);
      sfxGain?.gain.cancelScheduledValues(now);
      sfxGain?.gain.setValueAtTime(0, now);
    } catch {}
    window.setTimeout(() => { try { oldMaster.disconnect(); } catch {} try { old.close(); } catch {} }, 90);
  }

  return {
    start() {
      // Fonda (ekran o'chiq / boshqa vkladka) musiqa hech qachon boshlanmaydi.
      if (typeof document !== 'undefined' && document.hidden) return false;
      if (!ensure()) return false;
      ctx.resume?.();
      playing = true;
      if (trackFor(mood)) loadTrack();
      else { el?.pause(); runSynth(); }
      return true;
    },
    stop() { el?.pause(); if (playing) silence(); },
    // Ilova fonga o'tganda, yopilganda yoki ekran o'chganda: ovoz juda tez (~25 ms) yumshoq so'nadi,
    // keyin butun audio kontekst yopiladi. Oldindan rejalashtirilgan notalar ham yo'qoladi,
    // shuning uchun qaytganda eski "shag'illash" bo'lmaydi; start() yangisini toza ochadi.
    halt() { silence(); },
    setVolume(value) {
      volume = Math.max(0, Math.min(1, value));
      if (el) el.volume = Math.min(1, volume * 1.5);
      if (ctx && playing) master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.15);
    },
    // Janr keyingi takt boshida almashadi (mp3 trek bo'lsa — darhol).
    setMood(name) {
      const id = normalize(name);
      if (id === mood && !pending) return;
      if (!ctx || !playing) { mood = id; step = 0; pending = null; return; }
      if (trackFor(id)) { pending = null; mood = id; loadTrack(); return; }
      if (trackFor(mood)) { el?.pause(); pending = null; mood = id; if (timer) { nextTime = ctx.currentTime + 0.05; applyMood(id); } else runSynth(); return; }
      pending = id === mood ? null : id;
    },
    sfx(kind) {
      if (!ensure()) return;
      ctx.resume?.();
      const t = ctx.currentTime + 0.01;
      if (kind === 'correct') {
        osc('sine', hz(76), t, 0.28, 0.14, 0.01, sfxGain);
        osc('sine', hz(83), t + 0.09, 0.4, 0.12, 0.01, sfxGain);
      } else if (kind === 'wrong') {
        osc('sine', hz(50), t, 0.32, 0.18, 0.01, sfxGain);
        osc('sine', hz(46), t + 0.1, 0.36, 0.16, 0.01, sfxGain);
      } else if (kind === 'save') {
        osc('sine', hz(79), t, 0.18, 0.1, 0.01, sfxGain);
      }
    },
    dispose() {
      silence();
      if (el) { el.pause(); el.removeAttribute('src'); el = null; }
    },
  };
}
