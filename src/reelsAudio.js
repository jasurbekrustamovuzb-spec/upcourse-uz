// Reels rejimi uchun sokin, o'qish/test ishlashga mos musiqa va ovoz effektlari.
// Hech qanday audio fayl yuklanmaydi: hammasi WebAudio orqali brauzerning o'zida sintez qilinadi.
// Haqiqiy mp3 treklar qo'shilsa, faqat shu fayl almashtiriladi.

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Har bir "trek": o'z tonalligi, tempi, asbobi va ritmi bor.
export const REELS_MOODS = {
  // Yumshoq elektr piano + yengil baraban (lo-fi)
  lofi: { bpm: 74, lead: 'epiano', drums: 'soft', pad: true, density: 0.55, prog: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 64]], pent: [69, 72, 74, 76, 79] },
  // Sokin pad + qo'ng'iroqcha (baraban yo'q)
  calm: { bpm: 56, lead: 'bell', drums: 'none', pad: true, density: 0.3, prog: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], pent: [72, 74, 76, 79, 81, 84] },
  // Arpeggio pluck + yengil ritm (diqqat uchun)
  focus: { bpm: 84, lead: 'pluck', drums: 'hat', pad: true, density: 0.7, arp: true, prog: [[50, 53, 57, 60], [46, 50, 53, 57], [53, 57, 60, 64], [48, 55, 60, 64]], pent: [74, 77, 79, 81, 84] },
  // Sekin pianino akkordlari (ertalab kayfiyati)
  dawn: { bpm: 62, lead: 'piano', drums: 'none', pad: true, density: 0.45, arp: true, prog: [[55, 59, 62, 66], [52, 55, 59, 64], [48, 52, 55, 59], [50, 54, 57, 62]], pent: [67, 71, 74, 76, 79] },
  // Yomg'ir shovqini + siyrak qo'ng'iroqlar (chuqur sokinlik)
  rain: { bpm: 50, lead: 'bell', drums: 'none', pad: true, rain: true, density: 0.22, prog: [[52, 55, 59, 62], [48, 52, 55, 59], [55, 59, 62, 66], [50, 54, 57, 61]], pent: [64, 67, 71, 74, 76] },
  // Marimba + yumshoq zarb (mashq kayfiyati)
  study: { bpm: 70, lead: 'marimba', drums: 'kick', pad: false, density: 0.6, prog: [[53, 57, 60, 64], [50, 53, 57, 60], [58, 62, 65, 69], [48, 52, 55, 60]], pent: [72, 74, 77, 79, 81] },
};
const MOOD_ORDER = ['lofi', 'calm', 'focus', 'dawn', 'rain', 'study'];

export const REELS_MOOD_LABELS = { lofi: 'Lo-fi', calm: 'Sokin', focus: 'Diqqat', dawn: 'Ertalab', rain: 'Yomg‘ir', study: 'Mashq' };

export function moodForQuestion(index) {
  return MOOD_ORDER[Math.abs(index) % MOOD_ORDER.length];
}

export function createReelsAudio() {
  let ctx = null;
  let master = null;
  let sfxGain = null;
  let noiseBuf = null;
  let rainSrc = null;
  let timer = null;
  let mood = 'lofi';
  let nextTime = 0;
  let step = 0;
  let volume = 0.35;
  let playing = false;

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
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 3200;
    // Yengil aks-sado (reverb): ovoz "xonada" chalingandek yumshoq eshitiladi.
    const reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(2.2, 2.6);
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    master.connect(lowpass);
    master.connect(reverb);
    reverb.connect(wet);
    wet.connect(lowpass);
    lowpass.connect(ctx.destination);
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
    g.connect(dest || master);
    o.start(when);
    o.stop(when + duration + 0.05);
  }

  // Asboblar
  const instruments = {
    piano: (f, t, d, v = 1) => { osc('triangle', f, t, d * 1.2, 0.09 * v, 0.006); osc('sine', f * 2, t, d * 0.5, 0.03 * v, 0.004); },
    epiano: (f, t, d, v = 1) => { osc('sine', f, t, d * 1.1, 0.085 * v, 0.008); osc('sine', f * 4, t, 0.18, 0.025 * v, 0.003); osc('triangle', f, t, d * 0.8, 0.03 * v, 0.01, undefined, 7); },
    bell: (f, t, d, v = 1) => { osc('sine', f, t, d * 2.4, 0.075 * v, 0.004); osc('sine', f * 2.76, t, d * 1.1, 0.025 * v, 0.003); osc('sine', f * 5.4, t, d * 0.4, 0.01 * v, 0.003); },
    pluck: (f, t, d, v = 1) => { osc('triangle', f, t, d * 0.7, 0.085 * v, 0.004); osc('square', f, t, 0.12, 0.012 * v, 0.003); },
    marimba: (f, t, d, v = 1) => { osc('sine', f, t, d * 0.55, 0.11 * v, 0.003); osc('sine', f * 4, t, 0.08, 0.04 * v, 0.002); },
  };

  function kick(t, v = 1) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.17 * v, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + 0.32);
  }

  function hat(t, v = 1) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.028 * v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(hp);
    hp.connect(g);
    g.connect(master);
    src.start(t, Math.random());
    src.stop(t + 0.08);
  }

  function startRain() {
    if (rainSrc || !ctx) return;
    rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    rainSrc.connect(bp);
    bp.connect(g);
    g.connect(master);
    rainSrc.start();
  }
  function stopRain() {
    if (!rainSrc) return;
    try { rainSrc.stop(); } catch {}
    rainSrc = null;
  }

  function schedule() {
    if (!ctx || !playing) return;
    const m = REELS_MOODS[mood];
    const beat = 60 / m.bpm;
    const lead = instruments[m.lead];
    if (m.rain) startRain(); else stopRain();
    while (nextTime < ctx.currentTime + 0.6) {
      const chord = m.prog[Math.floor(step / 8) % m.prog.length];
      const sub = step % 8;
      if (sub === 0) {
        if (m.pad) chord.forEach((n, i) => { osc('sine', hz(n), nextTime, beat * 4.4, 0.04, 1.1, undefined, i % 2 ? 6 : -6); });
        osc('sine', hz(chord[0] - 12), nextTime, beat * 3.6, 0.085, 0.05); // bas
      }
      // zarblar
      if (m.drums === 'soft' || m.drums === 'kick') { if (sub === 0 || (m.drums === 'soft' && sub === 5) || (m.drums === 'kick' && sub === 4)) kick(nextTime, 0.8); }
      if (m.drums === 'soft' || m.drums === 'hat') { if (sub % 2 === 1) hat(nextTime, sub === 5 ? 1.2 : 0.8); }
      // melodiya
      if (m.arp) {
        if (sub % 1 === 0 && Math.random() < m.density) {
          const order = [0, 1, 2, 3, 2, 1, 2, 1];
          lead(hz(chord[order[sub]] + 12), nextTime, beat * 1.4, 0.9);
        }
      } else if (Math.random() < m.density) {
        const useChord = sub % 2 === 0 && Math.random() < 0.55;
        const note = useChord ? chord[Math.floor(Math.random() * chord.length)] + 12 : m.pent[Math.floor(Math.random() * m.pent.length)];
        lead(hz(note), nextTime, beat * 1.6, sub === 0 ? 1.1 : 0.85);
      }
      nextTime += beat / 2;
      step += 1;
    }
  }

  return {
    start() {
      if (!ensure()) return false;
      ctx.resume?.();
      if (playing) return true;
      playing = true;
      nextTime = ctx.currentTime + 0.1;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1.2);
      timer = window.setInterval(schedule, 150);
      schedule();
      return true;
    },
    stop() {
      if (!ctx || !playing) return;
      playing = false;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      window.clearInterval(timer);
      timer = null;
      window.setTimeout(() => { if (!playing) { stopRain(); ctx?.suspend?.(); } }, 500);
    },
    // Ilova fonga o'tganda yoki ekran o'chganda: ovoz zudlik bilan o'chadi va audio muzlaydi.
    halt() {
      playing = false;
      window.clearInterval(timer);
      timer = null;
      if (!ctx) return;
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(0, ctx.currentTime);
        stopRain();
        ctx.suspend?.();
      } catch {}
    },
    setVolume(value) {
      volume = Math.max(0, Math.min(1, value));
      if (ctx && playing) master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.15);
    },
    setMood(name) {
      if (!REELS_MOODS[name] || name === mood) return;
      mood = name;
      step = Math.ceil(step / 8) * 8; // keyingi akkord boshidan o'zgaradi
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
      window.clearInterval(timer);
      timer = null;
      playing = false;
      stopRain();
      try { ctx?.close(); } catch {}
      ctx = null;
    },
  };
}
