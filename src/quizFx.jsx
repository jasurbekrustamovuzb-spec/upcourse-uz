import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Flame, Lightbulb } from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Umumiy konstantalar                                                */
/* ------------------------------------------------------------------ */
export const AUTO_ADVANCE_DELAYS = [1, 1.5, 2, 3, 4, 5, 6, 8, 10];
export const normalizedDelay = (value, fallback) => (AUTO_ADVANCE_DELAYS.includes(Number(value)) ? Number(value) : fallback);

export const CORRECT_ANIMATION_OPTIONS = [{ id: 'pop', title: 'Sakrash' }, { id: 'glow', title: 'Nur halqasi' }, { id: 'slide', title: 'Yaltirash' }, { id: 'none', title: 'O‘chiq' }];
export const WRONG_ANIMATION_OPTIONS = [{ id: 'shake', title: 'Tebranish' }, { id: 'nudge', title: 'Cho‘kish' }, { id: 'flash', title: 'Qizarish' }, { id: 'none', title: 'O‘chiq' }];
export const CELEBRATION_STYLE_OPTIONS = [{ id: 'mixed', title: 'Aralash' }, { id: 'confetti', title: 'Konfetti' }, { id: 'stars', title: 'Yulduzlar' }, { id: 'badges', title: 'Nishonlar' }, { id: 'none', title: 'O‘chiq' }];
export const CORRECT_TRANSITION_OPTIONS = [{ id: 'shatter', title: 'Zarralanish' }, { id: 'dissolve', title: 'Erish' }, { id: 'fly', title: 'Uchib chiqish' }, { id: 'fade', title: 'So‘nish' }, { id: 'none', title: 'Oddiy' }];
export const WRONG_TRANSITION_OPTIONS = [{ id: 'fade', title: 'So‘nish' }, { id: 'slide', title: 'Siljish' }, { id: 'shatter', title: 'Zarralanish' }, { id: 'none', title: 'Oddiy' }];
export const MOTION_OPTIONS = [{ id: 'full', title: 'To‘liq' }, { id: 'soft', title: 'Yengil' }, { id: 'off', title: 'O‘chiq' }, { id: 'system', title: 'Tizim' }];

/** 'system' bo‘lsa qurilma sozlamasiga qaraydi; aks holda tanlangan daraja. */
export function resolveMotion(pref) {
  if (pref === 'soft' || pref === 'off' || pref === 'full') return pref;
  if (pref === 'system') {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'soft' : 'full'; } catch { return 'full'; }
  }
  return 'full';
}

/* ------------------------------------------------------------------ */
/*  Canvas zarralar — emoji emas, chizilgan shakllar                    */
/* ------------------------------------------------------------------ */
const TAU = Math.PI * 2;
const COLORS = ['#FFC83D', '#2FBF71', '#3E7BFA', '#FF5C7A', '#9B6BFF', '#FF9F43', '#22C7D6'];
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const SHAPES = {
  confetti: ['strip', 'strip', 'strip', 'strip', 'strip', 'dot', 'dot', 'diamond', 'diamond'],
  stars: ['star', 'star', 'star', 'star', 'spark', 'spark', 'spark', 'dot'],
  badges: ['medal', 'medal', 'medal', 'shield', 'shield', 'star', 'star', 'ring', 'ring'],
  shards: ['shard'],
};

function starPath(ctx, r, inner = 0.45, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const rr = i % 2 ? r * inner : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}

function drawParticle(ctx, p) {
  const s = p.size;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
  ctx.fillStyle = p.color;
  switch (p.shape) {
    case 'strip': ctx.scale(1, Math.cos(p.flip)); ctx.fillRect(-s * 0.7, -s * 0.24, s * 1.4, s * 0.48); break;
    case 'dot': ctx.beginPath(); ctx.arc(0, 0, s * 0.36, 0, TAU); ctx.fill(); break;
    case 'diamond': ctx.scale(Math.cos(p.flip) * 0.6 + 0.4, 1); ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.4, 0); ctx.lineTo(0, s * 0.6); ctx.lineTo(-s * 0.4, 0); ctx.closePath(); ctx.fill(); break;
    case 'star': starPath(ctx, s * 0.62); ctx.fill(); break;
    case 'spark': starPath(ctx, s * 0.7, 0.22, 4); ctx.fill(); break;
    case 'ring': ctx.beginPath(); ctx.arc(0, 0, s * 0.4, 0, TAU); ctx.lineWidth = s * 0.16; ctx.strokeStyle = p.color; ctx.stroke(); break;
    case 'shield':
      ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.46, -s * 0.38); ctx.lineTo(s * 0.4, s * 0.12); ctx.quadraticCurveTo(s * 0.3, s * 0.45, 0, s * 0.62); ctx.quadraticCurveTo(-s * 0.3, s * 0.45, -s * 0.4, s * 0.12); ctx.lineTo(-s * 0.46, -s * 0.38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; starPath(ctx, s * 0.22); ctx.fill(); break;
    case 'medal':
      ctx.beginPath(); ctx.moveTo(-s * 0.28, -s * 0.62); ctx.lineTo(0, -s * 0.12); ctx.lineTo(s * 0.28, -s * 0.62); ctx.closePath(); ctx.fillStyle = '#E5484D'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.38, 0, TAU); ctx.fillStyle = p.color; ctx.fill();
      ctx.lineWidth = s * 0.07; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.27, 0, TAU); ctx.stroke();
      ctx.translate(0, s * 0.12); ctx.fillStyle = 'rgba(255,255,255,.95)'; starPath(ctx, s * 0.17); ctx.fill(); break;
    case 'shard': ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.5, s * 0.5); ctx.lineTo(-s * 0.55, s * 0.3); ctx.closePath(); ctx.fill(); break;
    default: break;
  }
  ctx.restore();
}

/**
 * Ekran ustidagi yengil canvas. burst/cannon/ripple/shards metodlari ref orqali.
 * level: 'full' | 'soft' | 'off' — 'soft'da zarralar kamaytiriladi, 'off'da chizilmaydi.
 */
export const FxCanvas = forwardRef(function FxCanvas({ level = 'full' }, ref) {
  const canvasRef = useRef(null);
  const sim = useRef({ list: [], raf: 0, last: 0 });
  const levelRef = useRef(level);
  levelRef.current = level;

  function frame(now) {
    const state = sim.current;
    const canvas = canvasRef.current;
    if (!canvas) { state.raf = 0; return; }
    const ctx = canvas.getContext('2d');
    const dt = Math.min(0.034, (now - state.last) / 1000 || 0.016);
    state.last = now;
    const dpr = canvas.width / Math.max(1, window.innerWidth);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const drag = 0.986 ** (dt * 60);
    state.list = state.list.filter((p) => {
      p.age += dt;
      if (p.age >= p.life) return false;
      if (p.kind === 'ripple') {
        if (p.age < 0) return true;
        const t = p.age / p.life;
        ctx.save(); ctx.globalAlpha = (1 - t) * 0.55; ctx.lineWidth = 3.5 * (1 - t) + 0.6; ctx.strokeStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * (1 - (1 - t) ** 3), 0, TAU); ctx.stroke(); ctx.restore();
        return true;
      }
      p.vx *= drag; p.vy = p.vy * drag + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      const t = p.age / p.life;
      p.alpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      drawParticle(ctx, p);
      return p.y < window.innerHeight + 60;
    });
    if (state.list.length) state.raf = requestAnimationFrame(frame);
    else { state.raf = 0; ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }

  function start() {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (!sim.current.raf) { sim.current.last = performance.now(); sim.current.raf = requestAnimationFrame(frame); }
    return true;
  }

  function spawn(x, y, style, count, { speed = [260, 620], angle = -Math.PI / 2, spread = 1.15, gravity = 1150, life = [0.95, 1.55], size = [9, 16], colors = COLORS } = {}) {
    const kind = style === 'mixed' ? pick(['confetti', 'stars', 'badges']) : style;
    const shapes = SHAPES[kind] || SHAPES.confetti;
    for (let i = 0; i < count; i += 1) {
      const a = angle + rnd(-spread, spread);
      const v = rnd(speed[0], speed[1]);
      const shape = pick(shapes);
      sim.current.list.push({
        kind: 'bit', shape, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity, rot: rnd(0, TAU), vr: rnd(-9, 9), flip: rnd(0, TAU), vf: rnd(6, 14),
        size: (shape === 'medal' || shape === 'shield' ? rnd(size[0] + 3, size[1] + 5) : rnd(size[0], size[1])), color: pick(colors), age: 0, life: rnd(life[0], life[1]), alpha: 1,
      });
    }
  }

  useImperativeHandle(ref, () => ({
    burst({ x, y, style = 'mixed', power = 1 }) {
      const lv = levelRef.current;
      if (lv === 'off' || style === 'none' || !start()) return;
      spawn(x, y, style, Math.round((lv === 'soft' ? 14 : 42) * power));
    },
    cannon({ style = 'mixed' } = {}) {
      const lv = levelRef.current;
      if (lv !== 'full' || style === 'none' || !start()) return;
      const w = window.innerWidth; const h = window.innerHeight;
      spawn(-6, h * 0.92, style, 34, { angle: -Math.PI / 2 + 0.55, spread: 0.45, speed: [620, 1150], life: [1.4, 2.1], gravity: 1000 });
      spawn(w + 6, h * 0.92, style, 34, { angle: -Math.PI / 2 - 0.55, spread: 0.45, speed: [620, 1150], life: [1.4, 2.1], gravity: 1000 });
    },
    shards({ x, y, colors }) {
      const lv = levelRef.current;
      if (lv !== 'full' || !start()) return;
      spawn(x, y, 'shards', 26, { angle: -Math.PI / 2, spread: Math.PI, speed: [180, 520], gravity: 1500, life: [0.5, 0.85], size: [8, 15], colors: colors || ['#6C7BD9', '#9AA6F0', '#D4503A', '#FFC83D'] });
    },
    ripple({ x, y, color = '#D9483B' }) {
      const lv = levelRef.current;
      if (lv === 'off' || !start()) return;
      sim.current.list.push({ kind: 'ripple', x, y, r0: 10, r1: 74, color, age: 0, life: 0.6 });
      if (lv === 'full') sim.current.list.push({ kind: 'ripple', x, y, r0: 4, r1: 46, color, age: -0.08, life: 0.55 });
    },
  }));

  useEffect(() => () => { cancelAnimationFrame(sim.current.raf); sim.current.raf = 0; }, []);
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[140] h-full w-full" />;
});

/* ------------------------------------------------------------------ */
/*  Motivatsiya: seriya va javobga mos xabarlar                         */
/* ------------------------------------------------------------------ */
export const STREAK_MILESTONES = [3, 5, 8, 12, 20, 30, 50];

export function streakTier(streak) {
  if (streak >= 20) return { name: 'Afsona', from: '#FFD54A', to: '#FF8A00', glow: 'rgba(255,170,30,.55)' };
  if (streak >= 12) return { name: 'Alanga', from: '#7B5CFF', to: '#22C7D6', glow: 'rgba(110,100,255,.5)' };
  if (streak >= 8) return { name: 'Yong‘in', from: '#FF7A18', to: '#E8238A', glow: 'rgba(240,70,110,.5)' };
  if (streak >= 5) return { name: 'Olov', from: '#FFAE2E', to: '#FF4D2E', glow: 'rgba(255,100,40,.5)' };
  if (streak >= 3) return { name: 'Qizish', from: '#FFC83D', to: '#FF8A2E', glow: 'rgba(255,150,50,.45)' };
  return { name: 'Ritm', from: '#FFD37A', to: '#FFA24A', glow: 'rgba(255,170,70,.35)' };
}

const POOLS = {
  start: ['Boshlanishi zo‘r!', 'To‘g‘ri, davom etamiz', 'Aynan shunday!', 'Ko‘z aldamaydi', 'Ana xolos!', 'Oson edi, a?', 'Yaxshi ish!', 'Bu bo‘ldi!'],
  comeback: ['Qaytib keldingiz!', 'Xatodan dars oldingiz', 'Mana bu — to‘g‘ri yo‘l', 'Qasos olindi!', 'Endi esa to‘g‘ri!', 'Bu safar aniq tegdi', 'Yiqilib turish ham kuch'],
  s2: ['Ikkitalik!', 'Ritm topilyapti', 'Yana bittasi ham to‘g‘ri', 'Zanjir boshlandi', 'Ketma-ket ikkita'],
  s3: ['Qizib ketdingiz!', 'Bu endi tasodif emas', 'Barmoqlar issiq', 'Zanjir uzaymoqda', 'Uchinchisi ham sizniki', 'Yo‘lda davom!'],
  s5: ['Olov yoqildi!', 'To‘xtash yo‘q', 'Mavzuni yaxshi bilasiz', 'Miyangiz o‘z ritmida', 'Qoyil, davom eting', 'Seriya yonyapti'],
  s8: ['Yong‘in boshlandi!', 'To‘xtatib bo‘lmaydi', 'Bu allaqachon mahorat', 'Savollar sizdan qo‘rqyapti', 'Zo‘r tempda ketyapsiz', 'Bu mashq emas, mahorat'],
  s12: ['Afsonaviy seriya!', 'Haqiqiy usta', 'Rekord hidi kelyapti', 'Imtihon sizdan qo‘rqsin', 'Buni kim to‘xtatadi?', 'Sof mahorat!'],
  fast: ['Chaqmoqdek tez!', 'Bir zumda topdingiz', 'Reaksiya zo‘r!', 'O‘ylab ham o‘tirmadingiz'],
  wrong1: ['Hechqisi yo‘q', 'Yodda qoladi endi', 'Yaqin edi', 'Xato ham natija', 'Eng yaxshi dars — xato', 'To‘g‘risi belgilab qo‘yildi', 'Sezmay qoldik'],
  wrong2: ['Davom etamiz, shoshilmang', 'Nafas oling, keyingisi oson', 'Qiyin mavzu ekan', 'Ritmni qayta topamiz', 'Sekinroq — aniqroq'],
  wrong3: ['Bu mavzuni qayta ko‘rib chiqish foydali', 'Qisqa tanaffus qilsangiz ham bo‘ladi', 'Qiyin bo‘lim — sabr qiling', 'O‘ylab tanlang, vaqt bor'],
  broken: ['Seriya uzildi — yangisini boshlang', 'Zanjir uzildi, lekin siz yo‘ldasiz', 'Yangi seriya aynan hozir boshlanadi'],
};

const SUBS = {
  streak: ['{n} ta ketma-ket to‘g‘ri', 'Seriya: {n}', '{n} ta zanjir', 'Ketma-ket {n} ta'],
  wrong: ['Keyingi savolda qaytamiz', 'To‘g‘ri javob yashil bilan ko‘rsatildi', 'Bir qadam orqaga, ikki qadam oldinga'],
  broken: ['Eng yaxshi seriyangiz: {best}', 'Rekord: {best} ta'],
};

const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? ''));

/**
 * @param stats { correct, streak (yangi), prevStreak, wrongRun, prevWasWrong, best, fast }
 * @param history ref massiv — oxirgi sarlavhalar (takrorlanmaslik uchun)
 */
export function pickFeedback(stats, history) {
  const { correct, streak, prevStreak, wrongRun, prevWasWrong, best, fast } = stats;
  let poolId;
  if (correct) {
    if (streak >= 12) poolId = 's12';
    else if (streak >= 8) poolId = 's8';
    else if (streak >= 5) poolId = 's5';
    else if (streak >= 3) poolId = 's3';
    else if (streak === 2) poolId = 's2';
    else poolId = prevWasWrong ? 'comeback' : 'start';
    if (fast && Math.random() < 0.35 && streak < 12) poolId = 'fast';
  } else if (prevStreak >= 5) poolId = 'broken';
  else if (wrongRun >= 3) poolId = 'wrong3';
  else if (wrongRun === 2) poolId = 'wrong2';
  else poolId = 'wrong1';
  const pool = POOLS[poolId];
  const fresh = pool.filter((line) => !history.includes(line));
  const title = pick(fresh.length ? fresh : pool);
  history.push(title);
  while (history.length > 7) history.shift();
  const vars = { n: streak, best };
  const sub = correct
    ? (streak >= 2 ? fill(pick(SUBS.streak), vars) : '')
    : (poolId === 'broken' ? fill(pick(SUBS.broken), vars) : pick(SUBS.wrong));
  return { title, sub, tone: correct ? 'correct' : 'wrong', streak, milestone: correct && STREAK_MILESTONES.includes(streak), tier: streakTier(streak) };
}

export function nextMilestone(streak) {
  return STREAK_MILESTONES.find((value) => value > streak) || null;
}

/** Yuqorida chiqadigan suzuvchi xabar. Ota komponent `key` orqali qayta ishga tushiradi. */
export function StreakToast({ data, bottom, palette }) {
  if (!data) return null;
  const correct = data.tone === 'correct';
  const tier = data.tier;
  const next = correct ? nextMilestone(data.streak) : null;
  const prevStep = [0, ...STREAK_MILESTONES].filter((value) => value <= data.streak).pop() || 0;
  const progress = next ? Math.max(0.06, (data.streak - prevStep) / (next - prevStep)) : 1;
  return (
    <div role="status" aria-live="polite" className="quiz-toast pointer-events-none fixed left-1/2 z-[95] w-[min(92vw,360px)]" style={{ bottom, ['--ring']: tier.glow }}>
      <div className="flex items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-lg" style={{ background: palette.card, borderColor: correct ? palette.okLine : palette.line, boxShadow: correct ? `0 10px 30px -10px ${tier.glow}, 0 2px 8px rgba(0,0,0,.08)` : '0 8px 24px -12px rgba(0,0,0,.35)', backdropFilter: 'blur(10px)' }}>
        <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-white" style={{ background: correct ? `linear-gradient(145deg, ${tier.from}, ${tier.to})` : 'linear-gradient(145deg,#8B93A8,#5D6680)' }}>
          {correct && data.streak >= 2 ? <span className="quiz-flame grid place-items-center"><Flame size={24} fill="currentColor" strokeWidth={1.5} /></span> : correct ? <span className="quiz-flame grid place-items-center"><Flame size={22} strokeWidth={2} /></span> : <Lightbulb size={22} strokeWidth={2} />}
          {correct && data.streak >= 2 && <span key={data.streak} className="quiz-count-pop absolute -bottom-1 -right-1 grid h-[19px] min-w-[19px] place-items-center rounded-full px-1 text-[11px] font-extrabold leading-none" style={{ background: palette.card, color: tier.to, border: `1.5px solid ${tier.to}` }}>{data.streak}</span>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-bold leading-tight" style={{ color: palette.ink }}>{data.title}</div>
          {(data.sub || (correct && data.streak >= 3)) && <div className="mt-0.5 flex items-center gap-1.5 text-[12px] leading-tight" style={{ color: palette.soft }}>
            {correct && data.streak >= 3 && <span className="rounded-full px-1.5 py-[1px] text-[10.5px] font-bold" style={{ color: '#fff', background: `linear-gradient(90deg, ${tier.from}, ${tier.to})` }}>{tier.name}</span>}
            <span className="truncate">{data.sub}</span>
          </div>}
          {next && <div className="mt-1.5 h-1 overflow-hidden rounded-full" style={{ background: palette.line }}><div className="quiz-toast-bar h-full rounded-full" style={{ width: `${Math.round(progress * 100)}%`, background: `linear-gradient(90deg, ${tier.from}, ${tier.to})` }} /></div>}
        </div>
      </div>
    </div>
  );
}

/** Sarlavhadagi kichik seriya belgisi. */
export function StreakChip({ streak }) {
  if (streak < 2) return null;
  const tier = streakTier(streak);
  return <span key={streak} className="quiz-count-pop inline-flex items-center gap-1 rounded-full py-[2px] pl-1.5 pr-2 text-[11px] font-extrabold leading-none text-white" style={{ background: `linear-gradient(90deg, ${tier.from}, ${tier.to})` }}><Flame size={12} fill="currentColor" strokeWidth={1.6} />{streak}</span>;
}

/* ------------------------------------------------------------------ */
/*  CSS                                                                */
/* ------------------------------------------------------------------ */
export const QUIZ_FX_CSS = `
.quiz-fx-root{--fx-ok:#1F9D63;--fx-ok-bg:rgba(31,157,99,.11);--fx-ok-ring:rgba(31,157,99,.38);--fx-bad:#D9483B;--fx-bad-bg:rgba(217,72,59,.10);--fx-bad-ring:rgba(217,72,59,.34)}
.quiz-fx-root[data-theme="dark"]{--fx-ok:#4CC38A;--fx-ok-bg:rgba(76,195,138,.15);--fx-ok-ring:rgba(76,195,138,.4);--fx-bad:#FF7A6B;--fx-bad-bg:rgba(255,122,107,.14);--fx-bad-ring:rgba(255,122,107,.38)}
@keyframes quiz-pop{0%{transform:scale(1)}28%{transform:scale(1.045)}52%{transform:scale(.985)}78%{transform:scale(1.012)}100%{transform:scale(1)}}
@keyframes quiz-halo{0%{box-shadow:0 0 0 0 var(--fx-ok-ring)}100%{box-shadow:0 0 0 16px rgba(0,0,0,0)}}
@keyframes quiz-sheen{to{transform:translateX(130%)}}
@keyframes quiz-shake{0%,100%{transform:translateX(0)}14%{transform:translateX(-8px)}30%{transform:translateX(7px)}46%{transform:translateX(-5px)}62%{transform:translateX(3px)}78%{transform:translateX(-1.5px)}}
@keyframes quiz-sink{0%{transform:translateY(0) scale(1)}35%{transform:translateY(3px) scale(.982)}70%{transform:translateY(-1px) scale(1.004)}100%{transform:translateY(0) scale(1)}}
@keyframes quiz-redpulse{0%{box-shadow:0 0 0 0 var(--fx-bad-ring)}100%{box-shadow:0 0 0 14px rgba(0,0,0,0)}}
@keyframes quiz-draw{to{stroke-dashoffset:0}}
@keyframes quiz-badge-pop{0%{transform:scale(.55) rotate(-24deg)}100%{transform:scale(1) rotate(0)}}
@keyframes quiz-arrive{0%{transform:translateY(28px) scale(.975);opacity:.3}55%{opacity:1}100%{transform:none;opacity:1}}
@keyframes quiz-arrive-ring{0%{box-shadow:0 0 0 0 var(--ring-color,rgba(43,63,168,.0))}30%{box-shadow:0 0 0 3px var(--ring-color,rgba(43,63,168,.22))}100%{box-shadow:0 0 0 0 rgba(0,0,0,0)}}
@keyframes quiz-out-shatter{0%{transform:scale(1)}35%{transform:scale(.955) rotate(-.4deg)}100%{transform:scale(1)}}
@keyframes quiz-out-dissolve{0%{filter:blur(0)}40%{filter:blur(2.2px)}100%{filter:blur(0)}}
@keyframes quiz-out-fly{0%{transform:translateY(0)}45%{transform:translateY(-16px) rotate(-.7deg)}100%{transform:translateY(0)}}
@keyframes quiz-out-slide{0%{transform:translateX(0)}45%{transform:translateX(-22px)}100%{transform:translateX(0)}}
@keyframes quiz-toast{0%{opacity:0;transform:translate(-50%,16px) scale(.9)}11%{opacity:1;transform:translate(-50%,-3px) scale(1.035)}19%{transform:translate(-50%,0) scale(1)}84%{opacity:1;transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,10px) scale(.96)}}
@keyframes quiz-flame{0%,100%{transform:scale(1) rotate(-4deg)}50%{transform:scale(1.13) rotate(4deg)}}
@keyframes quiz-count-pop{0%{transform:scale(.4)}60%{transform:scale(1.35)}100%{transform:scale(1)}}
@keyframes quiz-bar{from{transform:scaleX(.3)}to{transform:scaleX(1)}}
@keyframes quiz-tab-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes quiz-sheet-in{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
@keyframes quiz-fade-in{from{opacity:0}to{opacity:1}}
.quiz-result-pop{animation:quiz-pop .6s cubic-bezier(.3,1.4,.5,1)}
.quiz-result-glow{animation:quiz-halo .75s ease-out}
.quiz-result-slide{position:relative;overflow:hidden}
.quiz-result-slide::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(100deg,transparent 28%,rgba(255,255,255,.6) 50%,transparent 72%);transform:translateX(-130%);animation:quiz-sheen .85s .05s ease-out forwards}
.quiz-result-shake{animation:quiz-shake .46s cubic-bezier(.36,.07,.19,.97)}
.quiz-result-nudge{animation:quiz-sink .42s ease-out}
.quiz-result-flash{animation:quiz-redpulse .65s ease-out}
.quiz-draw path{stroke-dasharray:1;stroke-dashoffset:1;animation:quiz-draw .38s .1s cubic-bezier(.3,.7,.2,1) forwards}
.quiz-badge-pop{animation:quiz-badge-pop .45s cubic-bezier(.34,1.56,.64,1)}
.quiz-card{transition:opacity .5s ease}
.quiz-card-settled{opacity:.56}
.quiz-arrive{animation:quiz-arrive .75s .12s cubic-bezier(.2,.85,.25,1) both}
.quiz-out-shatter{animation:quiz-out-shatter .5s cubic-bezier(.4,0,.2,1)}
.quiz-out-dissolve{animation:quiz-out-dissolve .5s ease-in-out}
.quiz-out-fly{animation:quiz-out-fly .5s cubic-bezier(.3,.7,.3,1)}
.quiz-out-slide{animation:quiz-out-slide .5s cubic-bezier(.3,.7,.3,1)}
.quiz-toast{transform:translateX(-50%);animation:quiz-toast 2.6s cubic-bezier(.2,.8,.2,1) both}
.quiz-flame{animation:quiz-flame .9s ease-in-out infinite;transform-origin:50% 85%}
.quiz-count-pop{animation:quiz-count-pop .4s cubic-bezier(.34,1.56,.64,1)}
.quiz-toast-bar{transform-origin:left;animation:quiz-bar .7s .2s cubic-bezier(.2,.8,.2,1) both}
.quiz-tab-in{animation:quiz-tab-in .22s ease-out}
.quiz-sheet-in{animation:quiz-sheet-in .3s cubic-bezier(.2,.85,.25,1)}
.quiz-fade-in{animation:quiz-fade-in .2s ease-out}
.quiz-control-panel{transition:transform .32s cubic-bezier(.2,.7,.2,1),opacity .22s ease}
.quiz-control-panel[data-hidden="true"]{transform:translateY(-110%);opacity:0;pointer-events:none}
.quiz-dock{transition:transform .32s cubic-bezier(.2,.7,.2,1),opacity .22s ease}
.quiz-dock[data-hidden="true"]{transform:translateY(130%);opacity:0;pointer-events:none}
[data-motion="soft"] .quiz-result-pop,[data-motion="soft"] .quiz-result-slide::after,[data-motion="soft"] .quiz-result-shake,[data-motion="soft"] .quiz-result-nudge,[data-motion="soft"] .quiz-arrive,[data-motion="soft"] .quiz-out-shatter,[data-motion="soft"] .quiz-out-dissolve,[data-motion="soft"] .quiz-out-fly,[data-motion="soft"] .quiz-out-slide,[data-motion="soft"] .quiz-flame{animation:none}
[data-motion="off"] *,[data-motion="off"] *::before,[data-motion="off"] *::after{animation:none!important;transition:none!important}
[data-motion="off"] .quiz-draw path{stroke-dashoffset:0!important}
`;

/* ------------------------------------------------------------------ */
/*  Javob varianti tugmasi (ro‘yxat va sozlamalar ko‘rinishi uchun)     */
/* ------------------------------------------------------------------ */
function BadgeIcon({ kind }) {
  return (
    <svg className="quiz-draw" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === 'bad' ? <><path pathLength="1" d="M6.5 6.5l11 11" /><path pathLength="1" d="M17.5 6.5l-11 11" style={{ animationDelay: '.2s' }} /></> : <path pathLength="1" d="M5 12.8l4.6 4.6L19 7.6" />}
    </svg>
  );
}

/**
 * state: idle | selected | correct | wrong | missed | dim
 * pal: { ink, soft, surface, paper, rule, accent }
 */
export function QuizOption({ letter, state = 'idle', anim = 'none', onClick, disabled, children, pal, fontSize = 16, badgeRef, label }) {
  const ok = state === 'correct';
  const bad = state === 'wrong';
  const missed = state === 'missed';
  const selected = state === 'selected';
  const effect = (ok || bad) && anim !== 'none' ? `quiz-result-${anim}` : '';
  const background = ok ? 'var(--fx-ok-bg)' : bad ? 'var(--fx-bad-bg)' : missed ? 'transparent' : selected ? `${pal.accent}14` : pal.surface;
  const borderColor = ok || missed ? 'var(--fx-ok)' : bad ? 'var(--fx-bad)' : selected ? pal.accent : pal.rule;
  const badgeBg = ok ? 'var(--fx-ok)' : bad ? 'var(--fx-bad)' : selected ? pal.accent : pal.paper;
  const badgeColor = ok || bad || selected ? '#fff' : missed ? 'var(--fx-ok)' : pal.soft;
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} aria-pressed={selected || ok || bad} aria-label={label}
      className={`relative flex min-h-[58px] w-full items-center gap-3 rounded-2xl border-[1.5px] px-3 py-2.5 text-left focus-visible:outline focus-visible:outline-2 disabled:cursor-default ${effect}`}
      style={{ color: pal.ink, background, borderColor, borderStyle: missed ? 'dashed' : 'solid', fontSize, opacity: state === 'dim' ? 0.55 : 1, transition: 'background-color .22s, border-color .22s, opacity .3s, transform .12s', outlineColor: pal.accent, WebkitTapHighlightColor: 'transparent' }}
    >
      <span ref={badgeRef} key={`${state}`} className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[13px] font-bold ${ok || bad ? 'quiz-badge-pop' : ''}`} style={{ background: badgeBg, color: badgeColor, border: missed ? '1.5px dashed var(--fx-ok)' : `1px solid ${ok || bad || selected ? 'transparent' : pal.rule}`, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" }}>
        {ok || missed ? <BadgeIcon kind="ok" /> : bad ? <BadgeIcon kind="bad" /> : letter}
      </span>
      <span className="min-w-0 flex-1 py-0.5 leading-snug" style={{ fontWeight: ok || missed ? 600 : 500 }}>{children}</span>
      {missed && <span className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ color: 'var(--fx-ok)', background: 'var(--fx-ok-bg)' }}>To‘g‘ri javob</span>}
    </button>
  );
}
