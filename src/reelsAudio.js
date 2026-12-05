// Reels rejimi uchun yengil musiqa va ovoz effektlari.
// Hech qanday audio fayl yuklanmaydi: hammasi WebAudio orqali shu yerning o'zida
// sintez qilinadi (internet kerak emas, mualliflik huquqi muammosi yo'q).
// Keyinchalik haqiqiy mp3 treklar kerak bo'lsa, faqat shu fayl almashtiriladi.

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export const REELS_MOODS = {
  lofi: { bpm: 74, prog: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 64]], pluck: [69, 72, 74, 76, 79] },
  calm: { bpm: 58, prog: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], pluck: [72, 74, 76, 79, 81] },
  focus: { bpm: 84, prog: [[50, 53, 57, 60], [46, 50, 53, 57], [53, 57, 60, 64], [48, 55, 60, 64]], pluck: [74, 77, 79, 81, 84] },
};
const MOOD_ORDER = ['lofi', 'calm', 'focus'];

export function moodForQuestion(index) {
  return MOOD_ORDER[Math.abs(index) % MOOD_ORDER.length];
}

export function createReelsAudio() {
  let ctx = null;
  let master = null;
  let sfxGain = null;
  let timer = null;
  let mood = 'lofi';
  let nextTime = 0;
  let step = 0;
  let volume = 0.35;
  let playing = false;

  function ensure() {
    if (ctx) return true;
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2200;
    master.connect(lowpass);
    lowpass.connect(ctx.destination);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.6;
    sfxGain.connect(ctx.destination);
    return true;
  }

  function tone(freq, when, duration, { type = 'triangle', gain = 0.07, attack = 0.01, dest } = {}) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.linearRampToValueAtTime(gain, when + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(amp);
    amp.connect(dest || master);
    osc.start(when);
    osc.stop(when + duration + 0.05);
  }

  function schedule() {
    if (!ctx || !playing) return;
    const m = REELS_MOODS[mood];
    const beat = 60 / m.bpm;
    while (nextTime < ctx.currentTime + 0.6) {
      const chord = m.prog[Math.floor(step / 8) % m.prog.length];
      if (step % 8 === 0) {
        chord.forEach((note) => tone(hz(note), nextTime, beat * 4.2, { type: 'sine', gain: 0.045, attack: 0.6 }));
        tone(hz(chord[0] - 12), nextTime, beat * 3.5, { type: 'sine', gain: 0.09, attack: 0.05 });
      }
      if (Math.random() < 0.6) tone(hz(m.pluck[Math.floor(Math.random() * m.pluck.length)]), nextTime, beat * 1.6, { gain: 0.07 });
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
      master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1);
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
      // Fade tugagach audio oqimini to'liq to'xtatamiz (fonda ham chalmasligi uchun).
      window.setTimeout(() => { if (!playing) ctx?.suspend?.(); }, 500);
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
        tone(hz(76), t, 0.28, { gain: 0.14, dest: sfxGain });
        tone(hz(83), t + 0.09, 0.4, { gain: 0.12, dest: sfxGain });
      } else if (kind === 'wrong') {
        tone(hz(50), t, 0.32, { type: 'sine', gain: 0.18, dest: sfxGain });
        tone(hz(46), t + 0.1, 0.36, { type: 'sine', gain: 0.16, dest: sfxGain });
      } else if (kind === 'save') {
        tone(hz(79), t, 0.18, { gain: 0.1, dest: sfxGain });
      }
    },
    dispose() {
      window.clearInterval(timer);
      timer = null;
      playing = false;
      try { ctx?.close(); } catch {}
      ctx = null;
    },
  };
}
