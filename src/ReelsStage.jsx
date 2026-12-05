import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronUp, Flame, Heart, Info, ListChecks, Music2, Settings, VolumeX, X } from 'lucide-react';
import { createReelsAudio, moodForQuestion } from './reelsAudio.js';
import Scene, { SCENE_CSS, SCENE_COUNT } from './ReelsScenes.jsx';
import { REELS_VIDEOS } from './reelsCatalog.js';

/* Reels rejimi: butun ekranli, vertikal "tasma" ko'rinishidagi test oynasi.
   Faqat viewMode === 'reels' bo'lganda yuklanadi va ishlaydi. */

const PALETTES = [
  ['#1f1c4a', '#6d3fa5'], ['#0b3b4a', '#1f9aa0'], ['#4a1c2e', '#d0586b'], ['#12372a', '#4fa36f'],
  ['#3b2a10', '#d79b3c'], ['#16203f', '#3f6fd0'], ['#2d1b45', '#e07a5f'], ['#0f2f3a', '#88c0a5'],
];
const SLIDE_MS = 340;
const SLIDE_EASE = 'cubic-bezier(.22,.8,.2,1)';

function hashString(value) {
  let h = 2166136261;
  const text = String(value);
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Motivatsion gap o'rniga: savol ustidagi bo'sh joyda foydalanuvchini o'ylashga undaydigan savol turadi.
// (Faol eslash: javobni variantlarga qaramasdan oldin o'ylab ko'rish — o'rganishga ham yordam beradi.)
const PROMPTS = [
  'Variantlarga qarashdan oldin: javobing nima?',
  'Bu savolning kalit so‘zi qaysi?',
  'Bu savolni do‘stingga bir gapda tushuntira olasanmi?',
  'Qaysi ikkita variant aniq noto‘g‘ri?',
  'Javobingga necha foiz ishonasan?',
  'Bu savolda tuzoq bormi?',
  '10 soniyada javob bera olasanmi?',
  'Imtihonda shu savol tushsa, yecha olasanmi?',
  'Bu qoidaga hayotdan misol topa olasanmi?',
  'Bir reels vaqtida nechta savol yecha olasan?',
  'Bugun rekordingni yangilaysanmi?',
  'Birinchi o‘qishdayoq tushundingmi?',
  'Bu mavzuni oxirgi marta qachon takrorlagan eding?',
  'Do‘sting bu savolni yecha oladimi?',
  'Miyang hozir diqqat rejimidami?',
  'Shu mavzuda yana qaysi savol berilishi mumkin?',
  'Avval o‘ylab ko‘r: to‘g‘ri javob qanday bo‘lishi kerak?',
  'Bugun nechta savolni xatosiz yechasan?',
  'Shu savolga birinchi urinishda to‘g‘ri javob berasanmi?',
  'Eng qiyin savol hali oldinda — tayyormisan?',
];

const CONFETTI_COLORS = ['#ffd23f', '#ff5d8f', '#4cc9f0', '#7ae582', '#ffffff', '#ff9f1c'];
const rnd = (k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); };

// Fon manbasi shu yerda almashtiriladi (keyinchalik savol mavzusiga mos fon / video shu funksiyaga ulanadi).
// Qo'shni savollar doim har xil ko'rinadi: mavzu savol tartibiga qarab almashadi.
function backgroundFor(question, index) {
  const h = hashString(question?.id ?? index);
  const theme = index % PALETTES.length;
  const [a, b] = PALETTES[theme];
  return {
    gradient: `linear-gradient(160deg, ${a}, ${b})`,
    themeIdx: index % SCENE_COUNT,
    video: REELS_VIDEOS[index % REELS_VIDEOS.length],
    seed: h % 997,
    prompt: PROMPTS[(index * 7 + (h % 3)) % PROMPTS.length],
    accent: b,
    photo: `https://picsum.photos/seed/upc${h}/540/960`,
  };
}

function dataSaverOn() {
  try { return Boolean(navigator.connection?.saveData); } catch { return false; }
}

function VideoLayer({ src, live, near }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const [bad, setBad] = useState(false);
  // Faqat ko'rinib turgan slayd o'ynaydi; qolganlari to'xtab turadi (batareya va internet tejaladi).
  useEffect(() => {
    const v = ref.current;
    if (!v || bad) return;
    if (live) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
  }, [live, bad, ready]);
  if (bad) return null;
  return <video ref={ref} src={src} muted loop playsInline disablePictureInPicture tabIndex={-1} aria-hidden="true" preload={live || near ? 'auto' : 'none'} onCanPlay={() => setReady(true)} onError={() => setBad(true)} className="absolute inset-0 h-full w-full" style={{ objectFit: 'cover', opacity: ready ? 1 : 0, transition: 'opacity .5s ease-out' }} />;
}

function ReelBg({ gradient, photo, wantPhoto, delay, themeIdx, scene, live, videoSrc, near }) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!wantPhoto || !photo || loaded) return undefined;
    let dead = false;
    const timer = window.setTimeout(() => {
      const img = new Image();
      img.src = photo;
      // Rasm to'liq dekodlangandan keyingina ko'rsatiladi: o'tish paytida lag bo'lmaydi.
      const done = () => { if (!dead) setLoaded(true); };
      if (img.decode) img.decode().then(done, () => {}); else img.onload = done;
    }, delay);
    return () => { dead = true; window.clearTimeout(timer); };
  }, [wantPhoto, photo, loaded, delay]);
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ background: gradient, '--run': live ? 'running' : 'paused' }}>
      {/* Jonli fon: har bir savolda boshqa mavzu (dengiz tubi, koinot, hayvonlar, shahar, Formula 1, parashyut...) — SVG, rasm yuklanmaydi */}
      {scene && <Scene theme={themeIdx} />}
      {/* Haqiqiy video (bo'lsa) sahna ustidan yumshoq paydo bo'ladi; fayl topilmasa sahna qoladi */}
      {videoSrc && <VideoLayer src={videoSrc} live={live} near={near} />}
      {wantPhoto && loaded && <div className="reels-photo absolute inset-0" style={{ backgroundImage: `url(${photo})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />}
      <div className="absolute inset-0" style={{ background: scene ? 'linear-gradient(180deg,rgba(0,0,0,.4) 0%,rgba(0,0,0,.08) 34%,rgba(0,0,0,.14) 52%,rgba(0,0,0,.62) 100%)' : 'linear-gradient(180deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,.24) 36%,rgba(0,0,0,.7) 100%)' }} />
    </div>
  );
}

const glass = { background: 'rgba(0,0,0,.42)', border: '1px solid rgba(255,255,255,.2)', color: '#fff' };

function qSizeFor(text, fontScale) {
  const base = Math.round(28 * fontScale / 0.85);
  const len = String(text || '').length;
  const factor = len > 260 ? 0.62 : len > 180 ? 0.7 : len > 120 ? 0.8 : len > 70 ? 0.9 : 1;
  return Math.max(15, Math.round(base * factor));
}

function Rail({ vertical, saved, music, hasDescription, cbRef }) {
  const c = cbRef.current;
  const cls = 'flex h-[42px] w-[42px] items-center justify-center rounded-full active:scale-95';
  return (
    <div className={vertical ? 'absolute z-10 flex flex-col items-center gap-2.5' : 'z-10 flex items-center justify-end gap-2.5 px-3 pb-2'} style={vertical ? { right: 10, bottom: 10 } : undefined}>
      <button type="button" onClick={c.onToggleSaved} aria-label={saved ? 'Saqlanganlardan olish' : 'Savolni saqlash'} aria-pressed={saved} className={cls} style={glass}><Heart size={21} fill={saved ? '#ff4d6d' : 'none'} style={{ color: saved ? '#ff4d6d' : '#fff' }} /></button>
      <button type="button" onClick={c.onOpenMap} aria-label="Savollar ro‘yxati" className={cls} style={glass}><ListChecks size={20} /></button>
      <button type="button" onClick={c.onToggleMusic} aria-label={music ? 'Musiqani o‘chirish' : 'Musiqani yoqish'} aria-pressed={music} className={cls} style={music ? { ...glass, background: 'rgba(255,255,255,.92)', color: '#111' } : glass}>{music ? <Music2 size={20} /> : <VolumeX size={20} />}</button>
      <button type="button" onClick={c.onOpenSettings} aria-label="Sozlamalar" className={cls} style={glass}><Settings size={20} /></button>
      {hasDescription && <button type="button" onClick={c.onOpenInfo} aria-label="Test haqida" className={`${cls} reels-rail-extra`} style={glass}><Info size={20} /></button>}
    </div>
  );
}

const Slide = memo(function Slide({ question, i, role, answer, showResult, scene, videoOn, photoAllowed, fontScale, correctAnim, wrongAnim, finished, saved, music, hasDescription, streak, cbRef }) {
  const bg = backgroundFor(question, i);
  const optSize = Math.max(13, Math.round(16 * fontScale / 0.85));
  const live = role === 0;
  const isMcq = question.type !== 'matching' && question.type !== 'open';
  // To'g'ri javobda konfetti: faqat javob shu zahoti ochilganda (qaytib kelganda takrorlanmaydi).
  const [boom, setBoom] = useState(false);
  const shownRef = useRef(showResult);
  useEffect(() => {
    const justRevealed = !shownRef.current && showResult;
    shownRef.current = showResult;
    if (!(justRevealed && live && isMcq && answer === question.correct)) return undefined;
    setBoom(true);
    const timer = window.setTimeout(() => setBoom(false), 1400);
    return () => window.clearTimeout(timer);
  }, [showResult]); // eslint-disable-line react-hooks/exhaustive-deps
  const prompt = streak >= 3 ? `${streak} ta ketma-ket to‘g‘ri! Seriyani davom ettira olasanmi?` : bg.prompt;
  const { renderMedia, renderMath, renderOther, onSelect } = cbRef.current;
  const badge = <span className="mr-2 inline-flex h-[26px] min-w-[26px] items-center justify-center rounded-lg px-1.5 align-middle text-[13px] font-bold" style={{ background: 'rgba(255,255,255,.22)', color: '#fff', fontSize: 13, lineHeight: 1, textShadow: 'none' }} aria-label={`Savol ${i + 1}`}>{i + 1}</span>;
  return (
    <section aria-hidden={!live} className="absolute inset-0 flex flex-col" style={{ transform: `translate3d(0,${role * 100}%,0)`, pointerEvents: live ? 'auto' : 'none' }}>
      <ReelBg gradient={bg.gradient} photo={bg.photo} wantPhoto={photoAllowed} scene={scene} themeIdx={bg.themeIdx} live={live} delay={live ? 0 : 700} videoSrc={videoOn ? bg.video : null} near={role === 1} />
      {boom && <div aria-hidden="true" className="pointer-events-none absolute left-1/2 z-20" style={{ top: '58%' }}>
        {Array.from({ length: 24 }, (_, k) => (
          <i key={k} className="reels-confetti" style={{ background: CONFETTI_COLORS[k % CONFETTI_COLORS.length], '--dx': `${Math.round((rnd(k + 1) - 0.5) * 340)}px`, '--dy': `${-Math.round(140 + rnd(k + 40) * 260)}px`, '--rot': `${Math.round((rnd(k + 80) - 0.5) * 900)}deg`, animationDelay: `${Math.round(rnd(k + 120) * 90)}ms` }} />
        ))}
      </div>}
      <div className="relative flex min-h-0 flex-1 flex-col" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 72px)' }}>
        {isMcq ? (
          <>
            <div className="relative flex min-h-0 flex-1 flex-col">
              {/* Savol ekranning o'rtasida, katta va markazda. Ustida qisqa o'ylantiruvchi savol (kichik yozuv). */}
              <div data-reels-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
                <div className="flex min-h-full flex-col items-center justify-center py-3 text-center">
                  <div className="w-full rounded-3xl px-4 py-4" style={{ background: 'rgba(8,8,24,.46)', border: '1px solid rgba(255,255,255,.14)', boxShadow: '0 8px 32px rgba(0,0,0,.28)' }}>
                    <div aria-hidden="true" className="mb-2.5 flex flex-col items-center gap-1.5">
                      <span className="rounded-full px-3 py-0.5 text-[11px] font-bold tracking-wide" style={{ background: 'rgba(255,255,255,.18)', color: '#fff' }}>{streak >= 3 ? `${streak} ta seriya` : 'O‘ylab ko‘r'}</span>
                      <p className="text-[13px] font-medium leading-snug" style={{ color: 'rgba(255,255,255,.82)' }}>{prompt}</p>
                    </div>
                    {!question.pdfSourceImageOnly ? <h2 id={live ? `reels-q-${i}` : undefined} className="font-bold leading-snug" style={{ color: '#fff', fontSize: qSizeFor(question.text, fontScale), textShadow: '0 2px 14px rgba(0,0,0,.5)' }}>{badge}{question.text}</h2> : <div>{badge}</div>}
                    {renderMedia && <div className="mt-3">{renderMedia(question)}</div>}
                  </div>
                </div>
              </div>
              <Rail saved={saved} music={music} hasDescription={hasDescription} cbRef={cbRef} />
            </div>
            <div data-reels-scroll data-reels-options role="group" aria-label="Javob variantlari" className="shrink-0 space-y-2 overflow-y-auto overscroll-contain px-3.5 pt-1" style={{ maxHeight: '52%', paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
              {question.options.map((option, optionIndex) => {
                const selected = answer === optionIndex;
                const correct = showResult && optionIndex === question.correct;
                const wrong = showResult && selected && optionIndex !== question.correct;
                const anim = correct ? correctAnim : wrong ? wrongAnim : 'none';
                const state = correct ? 'correct' : wrong ? 'wrong' : selected ? 'selected' : 'idle';
                const light = question.optionsAreMath && state === 'idle';
                const palette = {
                  idle: { background: light ? 'rgba(255,255,255,.93)' : 'rgba(10,10,24,.62)', border: 'rgba(255,255,255,.3)' },
                  selected: { background: 'rgba(255,255,255,.34)', border: '#fff' },
                  correct: { background: 'rgba(30,170,100,.95)', border: '#b7f5d2' },
                  wrong: { background: 'rgba(214,66,66,.95)', border: '#ffc9c9' },
                }[state];
                return (
                  <button key={optionIndex} type="button" disabled={!live || showResult || finished} aria-pressed={selected} onClick={() => onSelect(question.id, optionIndex)} className={`flex min-h-[52px] w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left active:scale-[.985] ${showResult && anim !== 'none' ? `quiz-result-${anim}` : ''}`} style={{ background: palette.background, borderColor: palette.border, color: light ? '#111' : '#fff', fontSize: optSize, transition: 'background-color .18s, border-color .18s, transform .12s' }}>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold" style={{ background: state === 'idle' ? (light ? '#e6e6e6' : 'rgba(255,255,255,.22)') : 'rgba(255,255,255,.92)', color: state === 'correct' ? '#0c7a45' : state === 'wrong' ? '#b32d2d' : state === 'selected' ? '#222' : light ? '#222' : '#fff' }}>{String.fromCharCode(65 + optionIndex)}</span>
                    {question.pdfSourceImageOnly ? <span className="flex-1" /> : <span className="min-w-0 flex-1 font-medium leading-snug">{question.optionsAreMath && renderMath ? renderMath(option) : option}</span>}
                    {correct && <Check size={20} className="shrink-0" />}{wrong && <X size={20} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <Rail saved={saved} music={music} hasDescription={hasDescription} cbRef={cbRef} />
            <div data-reels-scroll className="mx-3 min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-3xl p-4 shadow-2xl" style={{ background: cbRef.current.cardBg || '#fff', color: cbRef.current.cardInk || '#111', marginBottom: 'calc(env(safe-area-inset-bottom) + 14px)' }}>
              {renderOther(question, i, answer, showResult)}
            </div>
          </>
        )}
      </div>
    </section>
  );
});

export default function ReelsStage({
  questions, index, answers, revealed, immediate, playerPrefs, fontScale, reelsPrefs, testId, title, cardBg, cardInk,
  timeText, answeredCount, totalCount, hasDescription, finished, paused,
  notice, noticeTone, autoScroll, isCorrect,
  onSelect, onBack, onOpenMap, onOpenSettings, onOpenInfo, onFinish, onNavigate, onCancelAuto, onReelsPrefs,
  registerAdvance, renderOther, renderMedia, renderMath,
}) {
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const animRef = useRef(false);
  const gesture = useRef({ active: false, dragging: false, y0: 0, x0: 0, t0: 0, dy: 0, atTop: true, atBottom: true, decided: false });
  const lastWheel = useRef(0);
  const lastTap = useRef(0);
  const toastTimer = useRef(null);
  const audioRef = useRef(null);
  const propsRef = useRef({});
  const cbRef = useRef({});
  cbRef.current = { onSelect, renderMedia, renderMath, renderOther, cardBg, cardInk, onToggleSaved: () => toggleSavedRef.current(), onOpenMap, onOpenSettings, onOpenInfo, onToggleMusic: () => onReelsPrefs({ music: !propsRef.current.reelsPrefs.music }) };
  const toggleSavedRef = useRef(() => {});
  propsRef.current = { index, questions, paused, finished, onNavigate, onFinish, reelsPrefs };
  const [hearts, setHearts] = useState([]);
  const [toast, setToast] = useState('');
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`upcourse-reels-saved-${testId}`) || '[]'); } catch { return []; }
  });
  const photoAllowed = reelsPrefs.bg === 'photo' && !dataSaverOn();
  const count = questions.length;

  const streak = useMemo(() => {
    if (!immediate) return 0;
    let run = 0;
    for (let i = index; i >= 0; i -= 1) {
      const q = questions[i];
      const a = answers[q.id];
      const has = a !== undefined && a !== null && a !== '' && (q.type !== 'matching' || Object.keys(a || {}).length > 0);
      if (!has) { if (i === index) continue; break; }
      if (!isCorrect(q, a)) break;
      run += 1;
    }
    return run;
  }, [answers, index, questions, immediate, isCorrect]);

  function flash(message) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 1500);
  }

  /* ---------- Musiqa va tovush ---------- */
  function audio() {
    if (!audioRef.current) audioRef.current = createReelsAudio();
    return audioRef.current;
  }
  useEffect(() => () => { audioRef.current?.dispose(); audioRef.current = null; }, []);
  // Ilovadan chiqilganda, boshqa vkladkaga o'tilganda yoki ekran o'chganda musiqa to'xtaydi;
  // qaytib kelganda (musiqa yoqiq bo'lsa) davom etadi.
  useEffect(() => {
    const silence = () => audioRef.current?.halt();
    const wake = () => {
      if (document.hidden || !propsRef.current.reelsPrefs.music) return;
      audioRef.current?.start();
      // Ba'zi brauzerlar qaytganda birinchi bosishgacha ovozni to'xtatib turadi.
      window.addEventListener('pointerdown', () => { if (!document.hidden && propsRef.current.reelsPrefs.music) audioRef.current?.start(); }, { once: true });
    };
    const onVisibility = () => (document.hidden ? silence() : wake());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', silence);
    window.addEventListener('pageshow', wake);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', silence);
      window.removeEventListener('pageshow', wake);
    };
  }, []);
  useEffect(() => {
    if (!reelsPrefs.music) { audioRef.current?.stop(); return undefined; }
    const a = audio();
    a.setVolume(reelsPrefs.volume);
    a.setMood(reelsPrefs.musicMode === 'change' ? moodForQuestion(index) : reelsPrefs.track);
    if (!a.start()) return undefined;
    // Brauzer birinchi bosishgacha ovozni to'xtatib turishi mumkin.
    const resume = () => a.start();
    window.addEventListener('pointerdown', resume, { once: true });
    return () => window.removeEventListener('pointerdown', resume);
  }, [reelsPrefs.music, reelsPrefs.musicMode, reelsPrefs.track, reelsPrefs.volume, index]);

  const prevRevealed = useRef({});
  useEffect(() => {
    questions.forEach((q) => {
      if (revealed[q.id] && !prevRevealed.current[q.id]) {
        prevRevealed.current[q.id] = true;
        if (q.id === questions[index]?.id && reelsPrefs.sfx && immediate && q.type !== 'open') audio().sfx(isCorrect(q, answers[q.id]) ? 'correct' : 'wrong');
      }
    });
  }, [revealed]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastStreakToast = useRef(0);
  useEffect(() => {
    if (streak >= 3 && streak !== lastStreakToast.current && [3, 5, 8, 10, 15, 20].includes(streak)) flash(`🔥 ${streak} ta ketma-ket to‘g‘ri!`);
    lastStreakToast.current = streak;
  }, [streak]);

  /* ---------- Navigatsiya (surish, g'ildirak, klaviatura) ---------- */
  function setTrack(offset, transition) {
    const el = trackRef.current;
    if (!el) return;
    el.style.transition = transition || 'none';
    el.style.transform = offset ? `translate3d(0,${offset}px,0)` : '';
  }

  function slideTo(dir) {
    if (animRef.current) return;
    const stage = stageRef.current;
    if (!stage) return;
    const target = propsRef.current.index + dir;
    if (target < 0) return;
    if (target >= propsRef.current.questions.length) { propsRef.current.onFinish(); return; }
    animRef.current = true;
    setTrack(-dir * stage.clientHeight, `transform ${SLIDE_MS}ms ${SLIDE_EASE}`);
    window.setTimeout(() => {
      animRef.current = false;
      propsRef.current.onNavigate(target);
    }, SLIDE_MS + 6);
  }

  useEffect(() => {
    registerAdvance?.((target) => {
      const diff = target - propsRef.current.index;
      if (diff === 0) return;
      if (Math.abs(diff) === 1) slideTo(diff);
      else propsRef.current.onNavigate(target);
    });
    return () => registerAdvance?.(null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { setTrack(0); }, [index]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const blocked = (el) => el?.closest?.('input, textarea, select, math-field, [contenteditable="true"]');
    const onStart = (event) => {
      const g = gesture.current;
      g.active = false;
      if (propsRef.current.paused || propsRef.current.finished || animRef.current || blocked(event.target)) return;
      const touch = event.touches?.[0];
      if (!touch) return;
      const scroller = event.target.closest?.('[data-reels-scroll]');
      Object.assign(g, {
        active: true, dragging: false, decided: false, y0: touch.clientY, x0: touch.clientX, t0: Date.now(), dy: 0,
        atTop: !scroller || scroller.scrollTop <= 1,
        atBottom: !scroller || scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1,
      });
    };
    const onMove = (event) => {
      const g = gesture.current;
      if (!g.active) return;
      const touch = event.touches?.[0];
      if (!touch) return;
      const dy = touch.clientY - g.y0;
      const dx = touch.clientX - g.x0;
      if (!g.decided) {
        if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
        g.decided = true;
        const vertical = Math.abs(dy) > Math.abs(dx) * 1.2;
        if (!(vertical && ((dy < 0 && g.atBottom) || (dy > 0 && g.atTop)))) { g.active = false; return; }
        g.dragging = true;
      }
      if (!g.dragging) return;
      if (event.cancelable) event.preventDefault();
      const atEnd = dy > 0 && propsRef.current.index <= 0;
      g.dy = dy;
      setTrack(atEnd ? dy * 0.28 : dy);
    };
    const onEnd = () => {
      const g = gesture.current;
      if (!g.active || !g.dragging) { g.active = false; return; }
      g.active = false;
      g.dragging = false;
      const height = stage.clientHeight || 1;
      const speed = Math.abs(g.dy) / Math.max(1, Date.now() - g.t0);
      const commit = Math.abs(g.dy) > height * 0.16 || (speed > 0.45 && Math.abs(g.dy) > 28);
      const dir = g.dy < 0 ? 1 : -1;
      if (!commit) { setTrack(0, `transform 260ms ${SLIDE_EASE}`); return; }
      const target = propsRef.current.index + dir;
      if (target < 0) { setTrack(0, `transform 260ms ${SLIDE_EASE}`); return; }
      if (target >= propsRef.current.questions.length) { setTrack(0, `transform 260ms ${SLIDE_EASE}`); propsRef.current.onFinish(); return; }
      slideTo(dir);
    };
    const onWheel = (event) => {
      if (propsRef.current.paused || propsRef.current.finished || Math.abs(event.deltaY) < 30) return;
      const scroller = event.target.closest?.('[data-reels-scroll]');
      if (scroller && scroller.scrollHeight > scroller.clientHeight + 4) {
        const down = event.deltaY > 0;
        if (down && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 4) return;
        if (!down && scroller.scrollTop > 4) return;
      }
      event.preventDefault();
      const now = Date.now();
      if (now - lastWheel.current < 520) return;
      lastWheel.current = now;
      slideTo(event.deltaY > 0 ? 1 : -1);
    };
    const onKey = (event) => {
      if (propsRef.current.paused || propsRef.current.finished || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      if (blocked(event.target)) return;
      if (event.key === 'ArrowDown' || event.key === 'PageDown') { event.preventDefault(); slideTo(1); }
      else if (event.key === 'ArrowUp' || event.key === 'PageUp') { event.preventDefault(); slideTo(-1); }
    };
    stage.addEventListener('touchstart', onStart, { passive: true });
    stage.addEventListener('touchmove', onMove, { passive: false });
    stage.addEventListener('touchend', onEnd);
    stage.addEventListener('touchcancel', onEnd);
    stage.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      stage.removeEventListener('touchstart', onStart);
      stage.removeEventListener('touchmove', onMove);
      stage.removeEventListener('touchend', onEnd);
      stage.removeEventListener('touchcancel', onEnd);
      stage.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- Saqlash (qo'sh bosish yoki yurak tugmasi) ---------- */
  const currentId = questions[index]?.id;
  const isSaved = saved.includes(currentId);
  function toggleSaved() {
    if (currentId === undefined) return;
    const next = isSaved ? saved.filter((id) => id !== currentId) : [...saved, currentId];
    setSaved(next);
    try { localStorage.setItem(`upcourse-reels-saved-${testId}`, JSON.stringify(next)); } catch {}
    if (!isSaved && reelsPrefs.sfx) audio().sfx('save');
    flash(isSaved ? 'Saqlanganlardan olindi' : 'Savol saqlandi ♥');
  }
  toggleSavedRef.current = toggleSaved;
  function handleTap(event) {
    if (event.target.closest('button, input, textarea, select, math-field, a, [data-reels-options]')) return;
    const now = Date.now();
    if (now - lastTap.current < 300) {
      lastTap.current = 0;
      const rect = stageRef.current.getBoundingClientRect();
      const heart = { id: now, x: event.clientX - rect.left, y: event.clientY - rect.top };
      setHearts((list) => [...list, heart]);
      window.setTimeout(() => setHearts((list) => list.filter((item) => item.id !== heart.id)), 750);
      if (!isSaved) toggleSaved();
    } else lastTap.current = now;
  }

  /* ---------- Slayd ichi ---------- */
  const railBtn = 'flex h-11 w-11 items-center justify-center rounded-full active:scale-95';
  const segments = count <= 40;

  return (
    <div className="absolute inset-0 flex justify-center bg-black">
      <style>{`
${SCENE_CSS}
@keyframes reels-photo-in{from{opacity:0}to{opacity:1}}
@media (max-height:690px){.reels-rail-extra{display:none}}
@keyframes reels-heart{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}25%{opacity:1;transform:translate(-50%,-50%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-120%) scale(1)}}
@keyframes reels-toast{from{opacity:0;transform:translate(-50%,-6px)}to{opacity:1;transform:translate(-50%,0)}}
.reels-photo{animation:reels-photo-in .6s ease-out both}
@keyframes reels-drift{from{transform:translate3d(0,0,0) scale(1)}to{transform:translate3d(10%,12%,0) scale(1.2)}}
@keyframes reels-rise{0%{transform:translate3d(0,0,0) rotate(-10deg);opacity:0}14%{opacity:.5}86%{opacity:.5}100%{transform:translate3d(var(--dx,0),-112vh,0) rotate(16deg);opacity:0}}
@keyframes reels-confetti{0%{transform:translate3d(0,0,0) rotate(0);opacity:1}45%{opacity:1}100%{transform:translate3d(var(--dx),calc(var(--dy) + 300px),0) rotate(var(--rot));opacity:0}}
.reels-blob{position:absolute;aspect-ratio:1;border-radius:50%;will-change:transform;animation:reels-drift 14s ease-in-out infinite alternate;animation-play-state:var(--run,running)}
.reels-float{position:absolute;top:100%;line-height:1;will-change:transform,opacity;opacity:0;animation:reels-rise 12s linear infinite;animation-play-state:var(--run,running);filter:drop-shadow(0 2px 6px rgba(0,0,0,.35))}
.reels-confetti{position:absolute;left:0;top:0;width:9px;height:14px;border-radius:2px;opacity:0;animation:reels-confetti 1.25s cubic-bezier(.2,.7,.3,1) forwards}
@media(prefers-reduced-motion:reduce){.reels-photo{animation:none}.reels-blob,.reels-confetti{animation:none}.reels-float{display:none}}
`}</style>
      <div ref={stageRef} onClick={handleTap} className="relative h-full w-full max-w-[480px] select-none overflow-hidden" style={{ overscrollBehavior: 'none' }} aria-label="Reels uslubidagi savollar">
        <div ref={trackRef} className="absolute inset-0 will-change-transform">
          {[-1, 0, 1].map((role) => {
            const q = questions[index + role];
            if (!q) return null;
            return <Slide key={q.id} question={q} i={index + role} role={role} answer={answers[q.id]} showResult={immediate && q.type !== 'open' && !!revealed[q.id]} scene={reelsPrefs.bg === 'scene' || reelsPrefs.bg === 'video'} videoOn={reelsPrefs.bg === 'video' && !dataSaverOn()} photoAllowed={photoAllowed} fontScale={fontScale} correctAnim={playerPrefs.correctAnimation} wrongAnim={playerPrefs.wrongAnimation} finished={finished} saved={saved.includes(q.id)} music={!!reelsPrefs.music} hasDescription={hasDescription} streak={role === 0 ? streak : 0} cbRef={cbRef} />;
          })}
        </div>

        {/* Yuqori qism: progress + sarlavha */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 8px)', background: 'linear-gradient(180deg,rgba(0,0,0,.45),transparent)' }}>
          <div className="px-3">
            {segments ? (
              <div className="flex gap-1" role="progressbar" aria-valuemin={1} aria-valuemax={count} aria-valuenow={index + 1} aria-label="Test bajarilishi">
                {questions.map((q, i) => <i key={q.id} className="h-[3px] flex-1 rounded-full" style={{ background: i <= index ? '#fff' : 'rgba(255,255,255,.3)' }} />)}
              </div>
            ) : (
              <div className="h-[3px] overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,.3)' }} role="progressbar" aria-valuemin={1} aria-valuemax={count} aria-valuenow={index + 1} aria-label="Test bajarilishi"><div className="h-full rounded-full" style={{ width: `${((index + 1) / count) * 100}%`, background: '#fff', transition: 'width .3s' }} /></div>
            )}
            <div className="pointer-events-auto mt-2.5 flex items-center gap-2.5 pb-2">
              <button type="button" onClick={onBack} aria-label="Testdan chiqish" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={glass}><ChevronLeft size={20} /></button>
              <div className="min-w-0 flex-1 text-white" style={{ textShadow: '0 1px 8px rgba(0,0,0,.6)' }}>
                <div className="truncate text-sm font-semibold leading-tight">{title}</div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] opacity-90"><span>{index + 1}/{count}</span><span>·</span><span>{timeText}</span><span>·</span><span>{answeredCount}/{totalCount} javob</span>{streak >= 2 && <span className="inline-flex items-center gap-0.5 font-semibold" style={{ color: '#ffd37a' }}><Flame size={12} />{streak}</span>}</div>
              </div>
              <button type="button" onClick={onFinish} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold" style={{ background: '#fff', color: '#111' }}><CheckCircle2 size={15} />Yakunlash</button>
            </div>
          </div>
        </div>

        {/* Javobdan keyingi qisqa fikr */}
        {notice && <div role="status" aria-live="polite" className="absolute left-3 right-3 z-30 flex items-center gap-2 rounded-2xl px-3 py-2 text-xs text-white" style={{ top: 'calc(env(safe-area-inset-top) + 80px)', background: noticeTone === 'correct' ? 'rgba(30,150,90,.92)' : 'rgba(200,60,60,.92)' }}>
          <span className="min-w-0 flex-1">{notice}</span>
          {autoScroll && <button type="button" onClick={onCancelAuto} className="shrink-0 rounded-lg px-2 py-1 font-semibold" style={{ background: 'rgba(255,255,255,.22)' }}>Bekor</button>}
        </div>}

        {toast && <div className="pointer-events-none absolute left-1/2 z-30 rounded-full px-4 py-2 text-xs font-semibold text-white" style={{ top: 'calc(env(safe-area-inset-top) + 124px)', background: 'rgba(0,0,0,.62)', animation: 'reels-toast .2s ease-out both' }}>{toast}</div>}

        {hearts.map((heart) => <Heart key={heart.id} aria-hidden="true" size={84} fill="#ff4d6d" className="pointer-events-none absolute z-30" style={{ left: heart.x, top: heart.y, color: '#ff4d6d', animation: 'reels-heart .72s ease-out forwards', filter: 'drop-shadow(0 4px 12px rgba(0,0,0,.4))' }} />)}
      </div>

      {/* Kompyuterda: yon tomondagi o'tish tugmalari */}
      <div className="absolute right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        <button type="button" onClick={() => slideTo(-1)} disabled={index <= 0} aria-label="Oldingi savol" className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30" style={glass}><ChevronUp size={22} /></button>
        <button type="button" onClick={() => slideTo(1)} aria-label="Keyingi savol" className="flex h-11 w-11 items-center justify-center rounded-full" style={glass}><ChevronDown size={22} /></button>
      </div>
    </div>
  );
}
