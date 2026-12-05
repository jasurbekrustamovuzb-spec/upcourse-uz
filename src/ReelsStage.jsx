import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronUp, Flame, GraduationCap, Heart, Info, Lightbulb, ListChecks, Mountain, Music2, Rocket, Settings, Sprout, Target, Trophy, VolumeX, X } from 'lucide-react';
import { createReelsAudio, moodForQuestion } from './reelsAudio.js';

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

const SCENE_ICONS = [BookOpen, Lightbulb, Rocket, Mountain, Target, Trophy, GraduationCap, Sprout];
const PHRASES = [
  'Bilim — eng katta boylik.', 'Har bir savol seni cho‘qqiga yaqinlashtiradi.', 'Xato — o‘rganishning bir qismi.',
  'Bugungi mehnating — ertangi g‘alabang.', 'Kichik qadamlar katta natijaga olib boradi.', 'Maqsad sari davom et!',
  'Sen buni eplaysan!', 'O‘qigan — o‘sadi.', 'Intilgan albatta erishadi.', 'Har kuni 1% yaxshiroq bo‘l.',
  'Izlanish — muvaffaqiyat kaliti.', 'Orzu qilish kifoya emas — harakat qil.',
];

// Fon manbasi shu yerda almashtiriladi (keyinchalik savol mavzusiga mos fon / AI shu funksiyaga ulanadi).
// Qo'shni savollar doim har xil ko'rinadi: mavzu savol tartibiga qarab almashadi.
function backgroundFor(question, index) {
  const h = hashString(question?.id ?? index);
  const theme = index % PALETTES.length;
  const [a, b] = PALETTES[theme];
  return {
    gradient: `linear-gradient(160deg, ${a}, ${b})`,
    Icon: SCENE_ICONS[theme],
    phrase: PHRASES[(index * 5 + (h % 3)) % PHRASES.length],
    accent: b,
    photo: `https://picsum.photos/seed/upc${h}/540/960`,
  };
}

function dataSaverOn() {
  try { return Boolean(navigator.connection?.saveData); } catch { return false; }
}

function ReelBg({ gradient, photo, wantPhoto, delay, Icon, accent, scene }) {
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
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ background: gradient }}>
      {scene && <>
        <div className="absolute" style={{ width: '120%', aspectRatio: '1', left: '-35%', top: '-18%', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,.2), rgba(255,255,255,0) 68%)' }} />
        <div className="absolute" style={{ width: '90%', aspectRatio: '1', right: '-40%', bottom: '4%', borderRadius: '50%', background: `radial-gradient(circle, ${accent}, rgba(255,255,255,0) 70%)`, opacity: .55 }} />
        <Icon className="absolute" size={240} strokeWidth={1} style={{ left: '50%', top: '17%', marginLeft: -120, color: '#fff', opacity: .16 }} />
        <Icon className="absolute" size={110} strokeWidth={1.4} style={{ left: '8%', bottom: '38%', color: '#fff', opacity: .09 }} />
      </>}
      {wantPhoto && loaded && <div className="reels-photo absolute inset-0" style={{ backgroundImage: `url(${photo})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,.24) 36%,rgba(0,0,0,.7) 100%)' }} />
    </div>
  );
}

const glass = { background: 'rgba(0,0,0,.42)', border: '1px solid rgba(255,255,255,.2)', color: '#fff' };

function qSizeFor(text, fontScale) {
  const base = Math.round(24 * fontScale / 0.85);
  const len = String(text || '').length;
  const factor = len > 220 ? 0.72 : len > 140 ? 0.82 : len > 80 ? 0.92 : 1;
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

const Slide = memo(function Slide({ question, i, role, answer, showResult, scene, photoAllowed, fontScale, correctAnim, wrongAnim, finished, saved, music, hasDescription, cbRef }) {
  const bg = backgroundFor(question, i);
  const optSize = Math.max(13, Math.round(16 * fontScale / 0.85));
  const live = role === 0;
  const isMcq = question.type !== 'matching' && question.type !== 'open';
  const { renderMedia, renderMath, renderOther, onSelect } = cbRef.current;
  const badge = <span className="mr-2 inline-flex h-[26px] min-w-[26px] items-center justify-center rounded-lg px-1.5 align-middle text-[13px] font-bold" style={{ background: 'rgba(255,255,255,.22)', color: '#fff', fontSize: 13, lineHeight: 1, textShadow: 'none' }} aria-label={`Savol ${i + 1}`}>{i + 1}</span>;
  return (
    <section aria-hidden={!live} className="absolute inset-0 flex flex-col" style={{ transform: `translate3d(0,${role * 100}%,0)`, pointerEvents: live ? 'auto' : 'none' }}>
      <ReelBg gradient={bg.gradient} photo={bg.photo} wantPhoto={photoAllowed} scene={scene} Icon={bg.Icon} accent={bg.accent} delay={live ? 0 : 700} />
      <div className="relative flex min-h-0 flex-1 flex-col" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 72px)' }}>
        {isMcq ? (
          <>
            <div className="relative flex min-h-0 flex-1 flex-col">
              {/* Yuqori bo'sh joy: ruhlantiruvchi gap (savol uzun bo'lsa o'zi qisqarib yo'qoladi) */}
              <div aria-hidden="true" className="flex min-h-0 flex-1 items-center justify-center overflow-hidden px-9 text-center">
                <p className="font-medium italic leading-snug" style={{ color: 'rgba(255,255,255,.88)', fontSize: 19, textShadow: '0 2px 14px rgba(0,0,0,.5)' }}>“{bg.phrase}”</p>
              </div>
              {/* Savol: variantlar tepasida, chap tomonda (Shorts'dagi izoh kabi) */}
              <div data-reels-scroll className="shrink-0 overflow-y-auto overscroll-contain" style={{ maxHeight: '100%', paddingLeft: 16, paddingRight: 68, paddingBottom: 12 }}>
                {!question.pdfSourceImageOnly ? <h2 id={live ? `reels-q-${i}` : undefined} className="font-semibold leading-snug" style={{ color: '#fff', fontSize: qSizeFor(question.text, fontScale), textShadow: '0 2px 14px rgba(0,0,0,.55)' }}>{badge}{question.text}</h2> : <div>{badge}</div>}
                {renderMedia && <div className="mt-3">{renderMedia(question)}</div>}
              </div>
              <Rail vertical saved={saved} music={music} hasDescription={hasDescription} cbRef={cbRef} />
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
                  idle: { background: light ? 'rgba(255,255,255,.93)' : 'rgba(10,10,20,.45)', border: 'rgba(255,255,255,.3)' },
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
    const wake = () => { if (!document.hidden && propsRef.current.reelsPrefs.music) audioRef.current?.start(); };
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
    a.setMood(reelsPrefs.musicMode === 'change' ? moodForQuestion(index) : (reelsPrefs.track || 'lofi'));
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
@keyframes reels-photo-in{from{opacity:0}to{opacity:1}}
@media (max-height:690px){.reels-rail-extra{display:none}}
@keyframes reels-heart{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}25%{opacity:1;transform:translate(-50%,-50%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-120%) scale(1)}}
@keyframes reels-toast{from{opacity:0;transform:translate(-50%,-6px)}to{opacity:1;transform:translate(-50%,0)}}
.reels-photo{animation:reels-photo-in .6s ease-out both}
@media(prefers-reduced-motion:reduce){.reels-photo{animation:none}}
`}</style>
      <div ref={stageRef} onClick={handleTap} className="relative h-full w-full max-w-[480px] select-none overflow-hidden" style={{ overscrollBehavior: 'none' }} aria-label="Reels uslubidagi savollar">
        <div ref={trackRef} className="absolute inset-0 will-change-transform">
          {[-1, 0, 1].map((role) => {
            const q = questions[index + role];
            if (!q) return null;
            return <Slide key={q.id} question={q} i={index + role} role={role} answer={answers[q.id]} showResult={immediate && q.type !== 'open' && !!revealed[q.id]} scene={reelsPrefs.bg !== 'gradient'} photoAllowed={photoAllowed} fontScale={fontScale} correctAnim={playerPrefs.correctAnimation} wrongAnim={playerPrefs.wrongAnimation} finished={finished} saved={saved.includes(q.id)} music={!!reelsPrefs.music} hasDescription={hasDescription} cbRef={cbRef} />;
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
