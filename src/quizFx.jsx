import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Flame, Lightbulb } from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Umumiy konstantalar                                                */
/* ------------------------------------------------------------------ */
export const AUTO_ADVANCE_DELAYS = [1, 1.5, 2, 3, 4, 5, 6, 8, 10];
export const normalizedDelay = (value, fallback) => (AUTO_ADVANCE_DELAYS.includes(Number(value)) ? Number(value) : fallback);

export const CORRECT_ANIMATION_OPTIONS = [{ id: 'pop', title: 'Sakrash' }, { id: 'glow', title: 'Nur halqasi' }, { id: 'slide', title: 'Yaltirash' }, { id: 'none', title: 'O‘chiq' }];
export const WRONG_ANIMATION_OPTIONS = [{ id: 'shake', title: 'Tebranish' }, { id: 'nudge', title: 'Cho‘kish' }, { id: 'none', title: 'O‘chiq' }];
export const CELEBRATION_STYLE_OPTIONS = [{ id: 'mixed', title: 'Aralash' }, { id: 'confetti', title: 'Konfetti' }, { id: 'stars', title: 'Yulduzlar' }, { id: 'badges', title: 'Nishonlar' }, { id: 'none', title: 'O‘chiq' }];
export const CORRECT_TRANSITION_OPTIONS = [{ id: 'shatter', title: 'Siqilish' }, { id: 'dissolve', title: 'Erish' }, { id: 'fly', title: 'Uchib chiqish' }, { id: 'fade', title: 'So‘nish' }, { id: 'none', title: 'Oddiy' }];
export const WRONG_TRANSITION_OPTIONS = [{ id: 'fade', title: 'So‘nish' }, { id: 'slide', title: 'Siljish' }, { id: 'shatter', title: 'Siqilish' }, { id: 'none', title: 'Oddiy' }];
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

/* Har bir shakl+rang+o‘lcham bir marta kichik canvasga chiziladi, keyin faqat drawImage qilinadi.
   Har kadrda murakkab path chizish o‘rniga tayyor rasm qo‘yiladi — telefonlarda ancha yengil. */
const SPRITE_SCALE = 2;
const spriteCache = new Map();

function paintShape(ctx, shape, s, color) {
  ctx.fillStyle = color;
  switch (shape) {
    case 'strip': ctx.fillRect(-s * 0.7, -s * 0.24, s * 1.4, s * 0.48); break;
    case 'dot': ctx.beginPath(); ctx.arc(0, 0, s * 0.36, 0, TAU); ctx.fill(); break;
    case 'diamond': ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.4, 0); ctx.lineTo(0, s * 0.6); ctx.lineTo(-s * 0.4, 0); ctx.closePath(); ctx.fill(); break;
    case 'star': starPath(ctx, s * 0.62); ctx.fill(); break;
    case 'spark': starPath(ctx, s * 0.7, 0.22, 4); ctx.fill(); break;
    case 'ring': ctx.beginPath(); ctx.arc(0, 0, s * 0.4, 0, TAU); ctx.lineWidth = s * 0.16; ctx.strokeStyle = color; ctx.stroke(); break;
    case 'shield':
      ctx.beginPath(); ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.46, -s * 0.38); ctx.lineTo(s * 0.4, s * 0.12); ctx.quadraticCurveTo(s * 0.3, s * 0.45, 0, s * 0.62); ctx.quadraticCurveTo(-s * 0.3, s * 0.45, -s * 0.4, s * 0.12); ctx.lineTo(-s * 0.46, -s * 0.38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; starPath(ctx, s * 0.22); ctx.fill(); break;
    case 'medal':
      ctx.beginPath(); ctx.moveTo(-s * 0.28, -s * 0.62); ctx.lineTo(0, -s * 0.12); ctx.lineTo(s * 0.28, -s * 0.62); ctx.closePath(); ctx.fillStyle = '#E5484D'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.38, 0, TAU); ctx.fillStyle = color; ctx.fill();
      ctx.lineWidth = s * 0.07; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.27, 0, TAU); ctx.stroke();
      ctx.translate(0, s * 0.12); ctx.fillStyle = 'rgba(255,255,255,.95)'; starPath(ctx, s * 0.17); ctx.fill(); break;
    default: break;
  }
}

function spriteFor(shape, color, size) {
  const q = size < 14 ? 12 : size < 18 ? 16 : 20;
  const key = `${shape}|${color}|${q}`;
  let sprite = spriteCache.get(key);
  if (sprite) return sprite;
  const half = q * 0.85;
  const px = Math.ceil(half * 2 * SPRITE_SCALE);
  const canvas = document.createElement('canvas');
  canvas.width = px; canvas.height = px;
  const c = canvas.getContext('2d');
  c.setTransform(SPRITE_SCALE, 0, 0, SPRITE_SCALE, px / 2, px / 2);
  paintShape(c, shape, q, color);
  sprite = { canvas, half, scale: size / q };
  spriteCache.set(key, sprite);
  return sprite;
}

function drawParticle(ctx, p, dpr) {
  const sprite = spriteFor(p.shape, p.color, p.size);
  const cos = Math.cos(p.rot);
  const sin = Math.sin(p.rot);
  // 3D "aylanish" ta’siri: faqat shu shakllarda bir o‘q bo‘ylab siqiladi.
  const flipCos = Math.cos(p.flip);
  const sx = p.shape === 'diamond' ? flipCos * 0.6 + 0.4 : 1;
  const sy = p.shape === 'strip' ? flipCos : 1;
  const k = sprite.scale * dpr;
  ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
  ctx.setTransform(cos * sx * k, sin * sx * k, -sin * sy * k, cos * sy * k, p.x * dpr, p.y * dpr);
  ctx.drawImage(sprite.canvas, -sprite.half, -sprite.half, sprite.half * 2, sprite.half * 2);
}

/**
 * Ekran ustidagi yengil canvas. cannon metodi ref orqali chaqiriladi.
 * level: 'full' | 'soft' | 'off' — 'soft'da zarralar kamaytiriladi, 'off'da chizilmaydi.
 */
export const FxCanvas = forwardRef(function FxCanvas({ level = 'full' }, ref) {
  const canvasRef = useRef(null);
  const sim = useRef({ list: [], raf: 0, last: 0 });
  const levelRef = useRef(level);
  levelRef.current = level;

  function frame(now) {
    const state = sim.current;
    const ctx = state.ctx;
    if (!ctx) { state.raf = 0; return; }
    const dt = Math.min(0.034, Math.max(0, (now - state.last) / 1000));
    state.last = now;
    const { dpr } = state;
    const canvas = ctx.canvas;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const h = state.h;
    const drag = 0.986 ** (dt * 60);
    let alive = 0;
    for (const p of state.list) {
      p.age += dt;
      if (p.age >= p.life) continue;
      p.vx *= drag; p.vy = p.vy * drag + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      const t = p.age / p.life;
      p.alpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      if (p.y > h + 60) continue;
      drawParticle(ctx, p, dpr);
      state.list[alive] = p;
      alive += 1;
    }
    state.list.length = alive; // har kadrda yangi massiv yaratilmaydi
    state.raf = alive ? requestAnimationFrame(frame) : 0;
    if (!alive) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height); }
  }

  /** Canvas o‘lchami oldindan tayyorlanadi — birinchi javobda qotish bo‘lmaydi. */
  function resize() {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const state = sim.current;
    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    state.w = window.innerWidth; state.h = window.innerHeight; state.dpr = dpr;
    const width = Math.round(state.w * dpr);
    const height = Math.round(state.h * dpr);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    state.ctx = canvas.getContext('2d');
    return true;
  }

  useImperativeHandle(ref, () => ({
    /** Ikki chetdan markazga qarab otiladigan yagona tabrik effekti. */
    cannon({ style = 'mixed' } = {}) {
      const lv = levelRef.current;
      if (lv === 'off' || style === 'none' || !resize()) return;
      const state = sim.current;
      const { w, h } = state;
      const kind = style === 'mixed' ? null : style;
      const perSide = lv === 'soft' ? 10 : 24;
      // Ketma-ket javoblarda zarralar to‘planib, telefonni sekinlashtirmasin.
      if (state.list.length > 60) state.list.splice(0, state.list.length - 60);
      for (const side of [1, -1]) {
        for (let i = 0; i < perSide; i += 1) {
          const shapes = SHAPES[kind || pick(['confetti', 'stars', 'badges'])] || SHAPES.confetti;
          const shape = pick(shapes);
          const big = shape === 'medal' || shape === 'shield';
          state.list.push({
            shape,
            x: side === 1 ? -8 : w + 8,
            y: h * rnd(0.68, 0.8),
            // tezlik ekran o‘lchamiga bog‘liq: zarralar chetda qolmay, o‘rtagacha uchib boradi
            vx: side * w * rnd(0.25, 1.05),
            vy: -Math.sqrt(2 * 1000 * h * rnd(0.18, 0.55)) * 1.12,
            g: 1000, rot: rnd(0, TAU), vr: rnd(-8, 8), flip: rnd(0, TAU), vf: rnd(5, 11),
            size: big ? rnd(15, 20) : rnd(11, 18), color: pick(COLORS), age: 0, life: rnd(1.7, 2.4), alpha: 1,
          });
        }
      }
      if (!state.raf) { state.last = performance.now(); state.raf = requestAnimationFrame(frame); }
    },
  }));

  useEffect(() => {
    resize();
    window.addEventListener('resize', resize);
    return () => { window.removeEventListener('resize', resize); cancelAnimationFrame(sim.current.raf); sim.current.raf = 0; };
  }, []);
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[140] h-full w-full" style={{ contain: 'strict' }} />;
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
      <div className="flex items-center gap-3 rounded-2xl border px-3 py-2.5 shadow-lg" style={{ background: palette.card, borderColor: correct ? palette.okLine : palette.line, boxShadow: correct ? `0 10px 30px -10px ${tier.glow}, 0 2px 8px rgba(0,0,0,.08)` : '0 8px 24px -12px rgba(0,0,0,.35)' }}>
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
@keyframes quiz-pop{0%{transform:scale(1)}30%{transform:scale(1.075)}55%{transform:scale(.97)}78%{transform:scale(1.022)}100%{transform:scale(1)}}
@keyframes quiz-halo{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.07,1.45)}}
@keyframes quiz-sheen{to{transform:translateX(130%)}}
@keyframes quiz-shake{0%,100%{transform:translateX(0)}12%{transform:translateX(-14px)}28%{transform:translateX(12px)}44%{transform:translateX(-9px)}60%{transform:translateX(6px)}76%{transform:translateX(-3px)}}
@keyframes quiz-sink{0%{transform:translateY(0) scale(1)}35%{transform:translateY(7px) scale(.95)}70%{transform:translateY(-3px) scale(1.012)}100%{transform:translateY(0) scale(1)}}
@keyframes quiz-draw{to{stroke-dashoffset:0}}
@keyframes quiz-badge-pop{0%{transform:scale(.55) rotate(-24deg)}100%{transform:scale(1) rotate(0)}}
@keyframes quiz-arrive{0%{opacity:.35}100%{opacity:1}}
@keyframes quiz-out-shatter{0%{transform:scale(1)}40%{transform:scale(.91)}100%{transform:scale(1)}}
@keyframes quiz-out-dissolve{0%{opacity:1;transform:scale(1)}50%{opacity:.2;transform:scale(1.035)}100%{opacity:1;transform:scale(1)}}
@keyframes quiz-out-fly{0%{transform:translate3d(0,0,0)}45%{transform:translate3d(0,-38px,0) rotate(-1.4deg)}100%{transform:translate3d(0,0,0)}}
@keyframes quiz-out-slide{0%{transform:translate3d(0,0,0)}45%{transform:translate3d(-48px,0,0)}100%{transform:translate3d(0,0,0)}}
@keyframes quiz-toast{0%{opacity:0;transform:translate(-50%,16px) scale(.9)}11%{opacity:1;transform:translate(-50%,-3px) scale(1.035)}19%{transform:translate(-50%,0) scale(1)}84%{opacity:1;transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,10px) scale(.96)}}
@keyframes quiz-flame{0%,100%{transform:scale(1) rotate(-4deg)}50%{transform:scale(1.13) rotate(4deg)}}
@keyframes quiz-count-pop{0%{transform:scale(.4)}60%{transform:scale(1.35)}100%{transform:scale(1)}}
@keyframes quiz-bar{from{transform:scaleX(.3)}to{transform:scaleX(1)}}
@keyframes quiz-tab-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes quiz-sheet-in{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
@keyframes quiz-fade-in{from{opacity:0}to{opacity:1}}
.quiz-result-pop{animation:quiz-pop .65s cubic-bezier(.3,.7,.4,1)}
.quiz-result-glow::after{content:"";position:absolute;inset:-2px;border-radius:inherit;border:3px solid var(--fx-ok);pointer-events:none;opacity:0;animation:quiz-halo .75s ease-out}
.quiz-result-slide{position:relative;overflow:hidden}
.quiz-result-slide::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(100deg,transparent 28%,rgba(255,255,255,.6) 50%,transparent 72%);transform:translateX(-130%);animation:quiz-sheen .85s .05s ease-out forwards}
.quiz-result-shake,.quiz-result-flash{animation:quiz-shake .55s cubic-bezier(.36,.07,.19,.97)}
.quiz-result-nudge{animation:quiz-sink .5s ease-out}
.quiz-draw path{stroke-dasharray:1;stroke-dashoffset:1;animation:quiz-draw .38s .1s cubic-bezier(.3,.7,.2,1) forwards}
.quiz-badge-pop{animation:quiz-badge-pop .45s cubic-bezier(.34,1.56,.64,1)}
.quiz-card{transition:opacity .3s ease}
.quiz-card[data-settled]{opacity:.56}
.quiz-card[data-arrive]{animation:quiz-arrive .42s ease-out both}
.quiz-card[data-hot]>div{will-change:transform,opacity}
.quiz-card[data-exit="shatter"]>div{animation:quiz-out-shatter .45s cubic-bezier(.4,0,.2,1)}
.quiz-card[data-exit="dissolve"]>div{animation:quiz-out-dissolve .45s ease-in-out}
.quiz-card[data-exit="fly"]>div{animation:quiz-out-fly .45s cubic-bezier(.3,.7,.3,1)}
.quiz-card[data-exit="slide"]>div{animation:quiz-out-slide .45s cubic-bezier(.3,.7,.3,1)}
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
[data-motion="soft"] .quiz-result-pop,[data-motion="soft"] .quiz-result-slide::after,[data-motion="soft"] .quiz-result-shake,[data-motion="soft"] .quiz-result-flash,[data-motion="soft"] .quiz-result-nudge,[data-motion="soft"] .quiz-card[data-arrive],[data-motion="soft"] .quiz-card[data-exit]>div,[data-motion="soft"] .quiz-flame{animation:none}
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
