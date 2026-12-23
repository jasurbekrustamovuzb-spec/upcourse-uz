import { useState, useEffect, useContext, useRef, useMemo, memo, Suspense, lazy, startTransition } from 'react';
import { ArrowLeft, Award, Calculator, Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, Eye, FileCheck2, FileText, ListChecks, LogIn, LogOut, Moon, PanelTopClose, PanelTopOpen, Pause, Pencil, RotateCcw, Save, Settings, Share2, Sparkles, Sun, Trash2, Type, Users, X, Play } from 'lucide-react';
import { signInWithGoogle, supabase } from './supabaseClient.js';
import { AuthorLine, BrowseHeading, C, CategoryGrid, DEFAULT_TEST_PREFS, EmptyState, EntryNumber, GhostButton, ItemMenu, LiveQuizHub, MatchingTestQuestion, MiniLearningBadge, NavContext, ThemeContext, PinnedAddButton, SearchBox, SectionHeading, SectionLoading, SettingChip, SolidButton, TeamBattleHub, buildShareUrl, computeQuizQuestions, fontBody, fontDisplay, fontMono, formatDuration, getQuestionCount, getQuestionScore, isQuestionCorrect, shareItem, getBrowseCardStyle, writePosition } from './App.jsx';
import QuizSettingsPanel from './QuizSettingsPanel.jsx';
import { CELEBRATION_STYLE_OPTIONS, CORRECT_ANIMATION_OPTIONS, CORRECT_TRANSITION_OPTIONS, FxCanvas, MOTION_OPTIONS, QUIZ_FX_CSS, QuizOption, StreakChip, StreakToast, WRONG_ANIMATION_OPTIONS, WRONG_TRANSITION_OPTIONS, normalizedDelay, pickFeedback, resolveMotion } from './quizFx.jsx';
const MathInput = lazy(() => import('./MathInput.jsx'));
const PdfQuestionImage = lazy(() => import('./PdfQuestionImage.jsx'));
const NationalCertificate = lazy(() => import('./NationalCertificate.jsx'));
const LuckyWheel = lazy(() => import('./LuckyWheel.jsx'));
const ReelsStage = lazy(() => import('./ReelsStage.jsx'));
const ExamPrep = lazy(() => import('./ExamPrep.jsx'));
const DEFAULT_REELS_PREFS = { bg: 'photo' };
const QUIZ_LIST_BATCH_SIZE = 12;
// Ro‘yxatdagi savol kartasi faqat o‘z ma’lumoti (deps) o‘zgarganda qayta chiziladi.
// Boshqa savolga javob berilganda, o‘tish animatsiyasi vaqtida va hokazolarda butun ro‘yxat qayta chizilmaydi.
const MemoBlock = memo(function MemoBlock({ render }) { return render(); }, (prev, next) => prev.deps.length === next.deps.length && prev.deps.every((value, i) => Object.is(value, next.deps[i])));
const LIST_LOOKAHEAD = 4; // joriy savoldan keyingi nechta savol oldindan chizib qo‘yiladi
const LIST_ANCHOR_RATIO = 0.27; // keyingi savol ekranning shu balandligida to‘xtaydi (bosh barmoq yetadigan joy)

function countAnsweredUnits(questions, answers) {
  return questions.reduce((count, question) => {
    const answer = answers?.[question.id];
    if (question.type === 'matching') {
      const pairs = question.pairs || [];
      return count + (pairs.length ? pairs.filter((pair) => answer?.[pair.id] !== undefined).length : (answer === undefined ? 0 : 1));
    }
    if (question.type === 'open') return count + (typeof answer === 'string' && answer.trim() ? 1 : 0);
    return count + (answer === undefined ? 0 : 1);
  }, 0);
}
function normalizeSetupConfig(init, total) {
  const pickId = (options, value, fallback) => (options.some((option) => option.id === value) ? value : fallback);
  const fontValue = Number(init.fontScale);
  return {
    immediate: !!init.immediate,
    autoScroll: init.autoScroll !== false,
    autoAdvanceCorrectSeconds: normalizedDelay(init.autoAdvanceCorrectSeconds, 2),
    autoAdvanceWrongSeconds: normalizedDelay(init.autoAdvanceWrongSeconds, 3),
    correctAnimation: pickId(CORRECT_ANIMATION_OPTIONS, init.correctAnimation, 'pop'),
    wrongAnimation: pickId(WRONG_ANIMATION_OPTIONS, init.wrongAnimation, 'shake'),
    celebrationStyle: pickId(CELEBRATION_STYLE_OPTIONS, init.celebrationStyle, 'mixed'),
    correctTransition: pickId(CORRECT_TRANSITION_OPTIONS, init.correctTransition, 'shatter'),
    wrongTransition: pickId(WRONG_TRANSITION_OPTIONS, init.wrongTransition, 'fade'),
    motion: pickId(MOTION_OPTIONS, init.motion, 'full'),
    adaptiveFeedback: !!init.adaptiveFeedback,
    viewMode: init.viewMode === 'reels' ? 'reels' : 'list',
    shuffle: !!init.shuffle,
    mode: init.mode || 'all', // all | random | first | split
    count: Math.max(1, Math.min(init.count || 5, total)),
    partsTotal: Math.max(2, Math.min(total, Number(init.partsTotal) || 2)),
    partIndex: init.partIndex || 1,
    fontScale: Number.isFinite(fontValue) && fontValue > 0 ? Math.max(0.7, Math.min(1.3, fontValue)) : 0.85,
  };
}

export function QuizSetupPanel({ test, onExit, onStart, initialConfig, onSavePrefs }) {
  const total = test.questions.length;
  const unitTotal = getQuestionCount(test.questions);
  const itemLabel = test.questions.some((question) => question.type === 'matching') ? `${unitTotal} ta moslik` : `${unitTotal} ta savol`;
  const [cfg, setCfg] = useState(() => normalizeSetupConfig(initialConfig || DEFAULT_TEST_PREFS, total));
  const patch = (changes) => setCfg((current) => ({ ...current, ...changes }));
  const { theme, toggleTheme } = useContext(ThemeContext);
  const lastSavedSetupPrefsRef = useRef(null);

  useEffect(() => {
    if (!onSavePrefs) return;
    const serialized = JSON.stringify(cfg);
    if (lastSavedSetupPrefsRef.current === serialized) return;
    const changed = lastSavedSetupPrefsRef.current !== null;
    lastSavedSetupPrefsRef.current = serialized;
    if (changed) onSavePrefs(cfg);
  }, [onSavePrefs, cfg]);

  function start() {
    const questions = computeQuizQuestions(test, cfg);
    if (questions.length === 0) return;
    onStart({ ...cfg, questions });
  }

  return (
    <div className="pb-4">
      <button onClick={onExit} className="mb-5 inline-flex min-h-10 items-center gap-1 text-[15px] focus-visible:outline focus-visible:outline-2" style={{ ...fontBody, color: C.inkSoft, outlineColor: C.gold }}>
        <ArrowLeft size={16} /> Barcha testlar
      </button>
      <h3 className="mb-1 text-2xl sm:text-3xl" style={{ ...fontDisplay, color: C.ink, fontWeight: 600 }}>{test.title}</h3>
      {test.description && <p className="mb-3 text-[15px]" style={{ ...fontBody, color: C.inkSoft }}>{test.description}</p>}
      <div className="mb-5 text-xs" style={{ ...fontMono, color: C.gold }}>{itemLabel} mavjud</div>

      <section className="rounded-3xl border p-3 sm:p-4" style={{ background: C.surface, borderColor: C.rule }} aria-label="Test sozlamalari">
        <QuizSettingsPanel values={cfg} onChange={patch} questions={{ total }} theme={theme} onToggleTheme={toggleTheme} onFontScale={(fontScale) => patch({ fontScale })} />
      </section>

      <div className="sticky bottom-3 z-10 mt-5">
        <button type="button" onClick={start} className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl text-[16px] font-bold text-white active:scale-[.98]" style={{ ...fontBody, background: C.cover, boxShadow: '0 12px 26px -10px rgba(43,63,168,.65)', transition: 'transform .12s' }}>
          <Play size={19} fill="currentColor" />Testni boshlash
        </button>
      </div>
    </div>
  );
}

function QuizClock({ secondsRef, listenersRef }) {
  const [value, setValue] = useState(secondsRef.current);
  useEffect(() => {
    const listeners = listenersRef.current;
    setValue(secondsRef.current);
    listeners.add(setValue);
    return () => { listeners.delete(setValue); };
  }, [secondsRef, listenersRef]);
  return formatDuration(value);
}

export function QuizPlayer({ test, config, onExit, onRestart, onRetry, onNextTest, nextTest, onSavePrefs, onTestComplete, onBadgeClaim, badgeClaimBusy, badgeClaimError, session, initialProgress, onPauseAttempt, onClearPaused, onRequireAccount, onReconfigure }) {
  // Older saved tests may store a single answer string or omit choices.
  // Normalize once so scoring and the result view accept both old and new rows.
  const questions = useMemo(() => Array.isArray(config.questions) ? config.questions.filter(Boolean).map((question) => ({
    ...question,
    answers: Array.isArray(question.answers) ? question.answers : (question.answers == null || question.answers === '' ? [] : [String(question.answers)]),
    options: Array.isArray(question.options) ? question.options : [],
  })) : [], [config.questions]);
  const matchingOnly = questions.length > 0 && questions.every((question) => question.type === 'matching');
  const [answers, setAnswers] = useState(() => initialProgress?.answers || {});
  const answersRef = useRef(initialProgress?.answers || {});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(() => Math.max(0, Math.min(questions.length - 1, Number(initialProgress?.questionIndex) || 0)));
  const playerPrefsRef = useRef(null);
  const [playerPrefs, setPlayerPrefs] = useState(() => ({ ...DEFAULT_TEST_PREFS, ...config }));
  const viewMode = playerPrefs.viewMode === 'reels' ? 'reels' : 'list';
  playerPrefsRef.current = playerPrefs;
  const motionLevel = resolveMotion(playerPrefs.motion || 'full');
  const [playerSettingsOpen, setPlayerSettingsOpen] = useState(false);
  const [playerAnimationsOpen, setPlayerAnimationsOpen] = useState(false);
  const [questionMapOpen, setQuestionMapOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [reconfigureDialog, setReconfigureDialog] = useState(false);
  const [autoAdvanceNotice, setAutoAdvanceNotice] = useState('');
  const [answerNoticeTone, setAnswerNoticeTone] = useState('correct');
  const [visibleListCount, setVisibleListCount] = useState(() => Math.min(questions.length, QUIZ_LIST_BATCH_SIZE));
  const [fontScale, setFontScale] = useState(() => {
    const saved = Number(config.fontScale);
    if (Number.isFinite(saved) && saved > 0) return Math.max(0.7, Math.min(1.3, saved));
    try { return Math.max(0.7, Math.min(1.3, Number(localStorage.getItem('upcourse-quiz-font-scale')) || 0.85)); } catch { return 0.85; }
  });
  const [revealed, setRevealed] = useState({});
  // O‘tish effektlari React holati orqali emas, to‘g‘ridan-to‘g‘ri DOM atributlari orqali boshqariladi:
  // har bir o‘tishda butun ro‘yxat qayta chizilmaydi — shu sabab qotish yo‘qoladi.
  const settledIdsRef = useRef(new Set());
  const exitNodeRef = useRef(null);
  const hotNodeRef = useRef(null);
  const hotTimerRef = useRef(0);
  const arriveTimerRef = useRef(0);
  const [feedbackToast, setFeedbackToast] = useState(null);
  const [streak, setStreak] = useState(0);
  const [headerH, setHeaderH] = useState(104);
  const [finished, setFinished] = useState(false);
  const finishedRef = useRef(false);
  const [showBadgeNotice, setShowBadgeNotice] = useState(false);
  // Vaqt ref’da saqlanadi: har soniyada butun test qayta chizilmaydi, faqat soat yangilanadi.
  const secondsRef = useRef(Math.max(0, Number(initialProgress?.seconds) || 0));
  const clockListenersRef = useRef(new Set());
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [finishDialog, setFinishDialog] = useState(!!initialProgress?.finishOnResume);
  const [questionInfoOpen, setQuestionInfoOpen] = useState(false);
  const [guestPausePrompt, setGuestPausePrompt] = useState(false);
  const [pauseBusy, setPauseBusy] = useState(false);
  const [accountSignInBusy, setAccountSignInBusy] = useState(false);
  const [leaveError, setLeaveError] = useState('');
  const questionRefs = useRef({});
  const resultSummaryRef = useRef(null);
  const autoScrollTimerRef = useRef(null);
  const autoExitTimerRef = useRef(null);
  const fxRef = useRef(null);
  const toastTimerRef = useRef(null);
  const streakRef = useRef({ current: 0, best: 0, wrongRun: 0, prevWasWrong: false, lastAt: Date.now() });
  const streakCountedRef = useRef(new Set());
  const feedbackHistoryRef = useRef([]);
  const controlsRef = useRef(null);
  const scrollAnimRef = useRef(0);
  const fontSaveTimerRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const feedbackOutcomesRef = useRef([]);
  const feedbackQuestionIdsRef = useRef(new Set());
  const autoAdvanceQuestionRef = useRef(null);
  const autoFinishTimerRef = useRef(null);
  const listContainerRef = useRef(null);
  const listProgrammaticScrollUntilRef = useRef(0);
  const reelsStageRef = useRef(null);
  const reelsQuestionBodyRef = useRef(null);
  const reelsAdvanceRef = useRef(null);
  const actionsRef = useRef({});
  const [reelsPrefs, setReelsPrefs] = useState(() => { try { const saved = JSON.parse(localStorage.getItem('upcourse-reels-prefs-v2') || '{}'); return { bg: saved.bg === 'gradient' ? 'gradient' : 'photo' }; } catch { return { ...DEFAULT_REELS_PREFS }; } });
  const updateReelsPrefs = (patch) => setReelsPrefs((current) => { const next = { bg: patch.bg === 'gradient' ? 'gradient' : patch.bg === 'photo' ? 'photo' : current.bg }; try { localStorage.setItem('upcourse-reels-prefs-v2', JSON.stringify(next)); } catch {} return next; });
  const swipeStartRef = useRef(null);
  const lastWheelAdvanceRef = useRef(0);
  const justSwipedRef = useRef(false);
  const { registerBackGuard } = useContext(NavContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const unregisterBackGuardRef = useRef(null);

  function questionNode(questionId) {
    const index = questions.findIndex((item) => item.id === questionId);
    return index >= 0 ? questionRefs.current[index] : null;
  }

  /** Chiqish effekti: { questionId, effect } yoki null. Faqat bitta atribut o‘zgaradi, React qayta chizmaydi. */
  function setTransitioningQuestion(value) {
    const previous = exitNodeRef.current;
    if (previous) { delete previous.dataset.exit; exitNodeRef.current = null; }
    if (!value || !value.effect || value.effect === 'none' || value.effect === 'fade') return;
    const node = questionNode(value.questionId);
    if (!node) return;
    node.dataset.exit = value.effect;
    exitNodeRef.current = node;
  }

  function markSettled(questionId) {
    settledIdsRef.current.add(questionId);
    const node = questionNode(questionId);
    if (node) node.dataset.settled = '1';
  }

  /** Javob berilgan zahoti kartani oldindan alohida qatlamga ko‘taramiz — o‘tish boshlanganda raster qotishi bo‘lmaydi. */
  function warmQuestion(questionId) {
    if (motionLevel !== 'full') return;
    const node = questionNode(questionId);
    if (!node) return;
    if (hotNodeRef.current && hotNodeRef.current !== node) delete hotNodeRef.current.dataset.hot;
    node.dataset.hot = '1';
    hotNodeRef.current = node;
    clearTimeout(hotTimerRef.current);
    hotTimerRef.current = setTimeout(() => { if (hotNodeRef.current) delete hotNodeRef.current.dataset.hot; hotNodeRef.current = null; }, 9000);
  }

  function coolQuestion() {
    clearTimeout(hotTimerRef.current);
    hotTimerRef.current = setTimeout(() => { if (hotNodeRef.current) delete hotNodeRef.current.dataset.hot; hotNodeRef.current = null; }, 700);
  }

  function markArriving(questionId) {
    const node = questionNode(questionId);
    if (!node || motionLevel !== 'full') return;
    node.dataset.arrive = '1';
    clearTimeout(arriveTimerRef.current);
    arriveTimerRef.current = setTimeout(() => { delete node.dataset.arrive; }, 800);
  }

  function requestLeave() {
    setLeaveError('');
    clearTimeout(autoScrollTimerRef.current);
    clearTimeout(autoExitTimerRef.current);
    setTransitioningQuestion(null);
    autoAdvanceQuestionRef.current = null;
    setAutoAdvanceNotice('');
    if (questionMapOpen) { setQuestionMapOpen(false); return; }
    if (playerSettingsOpen) { setPlayerSettingsOpen(false); return; }
    if (reconfigureDialog) { setReconfigureDialog(false); return; }
    // Close a lingering math keyboard before showing the leave-test prompt.
    if (window.mathVirtualKeyboard?.visible) {
      try { window.mathVirtualKeyboard.hide({ animate: false }); } catch { try { window.mathVirtualKeyboard.hide(); } catch {} }
      if (document.activeElement?.matches?.('math-field')) document.activeElement.blur();
      return;
    }
    // Orqaga qaytish avval ochiq yakunlash ogohlantirishini yopadi.
    if (finishDialog) { setFinishDialog(false); return; }
    setLeaveDialog(true);
  }
  const requestLeaveRef = useRef(requestLeave);
  requestLeaveRef.current = requestLeave;

  useEffect(() => {
    if (finished) return undefined;
    const unregister = registerBackGuard ? registerBackGuard(() => requestLeaveRef.current()) : null;
    unregisterBackGuardRef.current = unregister;
    return () => { unregister?.(); unregisterBackGuardRef.current = null; };
  }, [finished, registerBackGuard]);

  useEffect(() => {
    if (finished) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [finished]);

  useEffect(() => {
    if (finished || viewMode !== 'list' || !listContainerRef.current || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (performance.now() < listProgrammaticScrollUntilRef.current) return;
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const index = Number(visible.target.dataset.questionIndex);
      if (Number.isInteger(index)) setCurrentQuestionIndex(index);
    }, { root: listContainerRef.current, rootMargin: '-16% 0px -60% 0px', threshold: [0.15, 0.35, 0.6] });
    Object.values(questionRefs.current).forEach((node) => { if (node) observer.observe(node); });
    return () => observer.disconnect();
  }, [finished, viewMode, visibleListCount, questions.length]);

  useEffect(() => {
    if (finished || viewMode !== 'list') return;
    setVisibleListCount((count) => Math.max(count, Math.min(questions.length, currentQuestionIndex + 1)));
    scrollListToQuestion(currentQuestionIndex, 'auto');
  }, [viewMode]);

  // Keyingi savollar o‘tishdan OLDIN bo‘sh vaqtda chizib qo‘yiladi: o‘tish paytida og‘ir mount bo‘lmaydi.
  useEffect(() => {
    if (finished || viewMode !== 'list') return undefined;
    const want = Math.min(questions.length, currentQuestionIndex + 1 + LIST_LOOKAHEAD);
    if (want <= visibleListCount) return undefined;
    const run = () => setVisibleListCount((count) => Math.max(count, want));
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(run, { timeout: 600 });
      return () => window.cancelIdleCallback?.(id);
    }
    const id = setTimeout(run, 120);
    return () => clearTimeout(id);
  }, [currentQuestionIndex, finished, viewMode, visibleListCount, questions.length]);

  useEffect(() => {
    if (autoAdvanceQuestionRef.current !== null && currentQuestionIndex !== autoAdvanceQuestionRef.current) {
      clearTimeout(autoScrollTimerRef.current);
      clearTimeout(autoExitTimerRef.current);
      clearTimeout(noticeTimerRef.current);
      setTransitioningQuestion(null);
      autoAdvanceQuestionRef.current = null;
      setAutoAdvanceNotice('');
    }
  }, [currentQuestionIndex]);


  function exitTest() {
    unregisterBackGuardRef.current?.();
    unregisterBackGuardRef.current = null;
    onExit();
  }

  useEffect(() => () => { clearTimeout(autoScrollTimerRef.current); clearTimeout(autoExitTimerRef.current); clearTimeout(toastTimerRef.current); clearTimeout(fontSaveTimerRef.current); cancelAnimationFrame(scrollAnimRef.current); clearTimeout(autoFinishTimerRef.current); clearTimeout(noticeTimerRef.current); clearTimeout(hotTimerRef.current); clearTimeout(arriveTimerRef.current); }, []);

  useEffect(() => {
    const node = controlsRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => setHeaderH(node.offsetHeight || 104));
    observer.observe(node);
    return () => observer.disconnect();
  }, [viewMode, finished]);

  useEffect(() => {
    if (finished) return;
    const t = setInterval(() => { secondsRef.current += 1; clockListenersRef.current.forEach((notify) => notify(secondsRef.current)); }, 1000);
    return () => clearInterval(t);
  }, [finished]);

  useEffect(() => {
    if (!finished || !resultSummaryRef.current) return undefined;
    const frame = requestAnimationFrame(() => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      resultSummaryRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [finished]);

  const answeredCount = countAnsweredUnits(questions, answers);
  const totalCount = getQuestionCount(questions);
  const currentQuestion = questions[currentQuestionIndex] || null;
  const showAdaptiveFeedback = Boolean(autoAdvanceNotice && playerPrefs.adaptiveFeedback);

  function updatePlayerPrefs(patch) {
    clearTimeout(autoScrollTimerRef.current);
    clearTimeout(autoExitTimerRef.current);
    setTransitioningQuestion(null);
    autoAdvanceQuestionRef.current = null;
    setAutoAdvanceNotice('');
    const next = { ...playerPrefs, ...patch };
    setPlayerPrefs(next);
    if (patch.adaptiveFeedback === false) {
      clearTimeout(noticeTimerRef.current);
      setAutoAdvanceNotice('');
    }
    const { questions: _selectedQuestions, ...savedPrefs } = next;
    onSavePrefs?.(savedPrefs);
  }

  function celebrate(question, answer) {
    if (!playerPrefs.immediate || question?.type === 'open' || !isQuestionCorrect(question, answer)) return;
    fxRef.current?.cannon({ style: playerPrefs.celebrationStyle || 'mixed' });
  }

  function setQuizFontScale(value) {
    const next = Math.round(Math.max(0.7, Math.min(1.3, value)) * 20) / 20;
    setFontScale(next);
    setPlayerPrefs((current) => ({ ...current, fontScale: next }));
    try { localStorage.setItem('upcourse-quiz-font-scale', String(next)); } catch {}
    clearTimeout(fontSaveTimerRef.current);
    fontSaveTimerRef.current = setTimeout(() => {
      const { questions: _selectedQuestions, ...savedPrefs } = playerPrefsRef.current || {};
      onSavePrefs?.({ ...savedPrefs, fontScale: next });
    }, 450);
  }

  function goToQuestion(index) {
    clearTimeout(autoScrollTimerRef.current);
    clearTimeout(autoExitTimerRef.current);
    setTransitioningQuestion(null);
    autoAdvanceQuestionRef.current = null;
    setAutoAdvanceNotice('');
    const nextIndex = Math.max(0, Math.min(questions.length - 1, index));
    if (viewMode === 'reels' && reelsAdvanceRef.current && nextIndex !== currentQuestionIndex) { setQuestionMapOpen(false); reelsAdvanceRef.current(nextIndex); return; }
    setCurrentQuestionIndex(nextIndex);
    setQuestionMapOpen(false);
    if (viewMode === 'list') {
      setVisibleListCount((count) => Math.max(count, Math.min(questions.length, nextIndex + 1)));
      scrollListToQuestion(nextIndex, 'smooth');
    } else {
      if (reelsQuestionBodyRef.current) reelsQuestionBodyRef.current.scrollTop = 0;
    }
  }

  function commitReelsIndex(index) {
    clearTimeout(autoScrollTimerRef.current);
    clearTimeout(autoExitTimerRef.current);
    setTransitioningQuestion(null);
    autoAdvanceQuestionRef.current = null;
    setAutoAdvanceNotice('');
    setCurrentQuestionIndex(Math.max(0, Math.min(questions.length - 1, index)));
    setQuestionMapOpen(false);
  }

  function listAnchorTop(container) {
    // Savol ekranning yuqori qismida emas, bosh barmoq oson yetadigan balandlikda to‘xtaydi.
    const header = controlsRef.current;
    const headerBottom = controlsVisible && header ? header.getBoundingClientRect().bottom - container.getBoundingClientRect().top : 56;
    return Math.max(headerBottom + 14, container.clientHeight * LIST_ANCHOR_RATIO);
  }

  function cancelListScroll() {
    cancelAnimationFrame(scrollAnimRef.current);
    listProgrammaticScrollUntilRef.current = 0;
  }

  function runListScroll(index, behavior, onScrollEnd) {
    const container = listContainerRef.current;
    const target = questionRefs.current[index];
    if (!container || !target) { onScrollEnd?.(); return; }
    cancelAnimationFrame(scrollAnimRef.current);
    const from = container.scrollTop;
    const to = Math.max(0, from + target.getBoundingClientRect().top - container.getBoundingClientRect().top - listAnchorTop(container));
    const distance = to - from;
    const instant = behavior !== 'smooth' || motionLevel === 'off' || Math.abs(distance) < 2;
    // Qisqaroq va boshidanoq harakatlanadigan egri chiziq: eski "sekin boshlanish" qotish bo‘lib sezilardi.
    const duration = instant ? 0 : Math.max(380, Math.min(680, 320 + Math.abs(distance) * 0.22));
    listProgrammaticScrollUntilRef.current = performance.now() + duration + 160;
    if (!duration) { container.scrollTop = to; onScrollEnd?.(); return; }
    let startedAt = 0;
    const ease = (t) => 1 - (1 - t) ** 3;
    const step = (now) => {
      if (!startedAt) startedAt = now;
      const t = Math.min(1, Math.max(0, (now - startedAt) / duration));
      container.scrollTop = from + distance * ease(t);
      if (t < 1) scrollAnimRef.current = requestAnimationFrame(step);
      else onScrollEnd?.();
    };
    scrollAnimRef.current = requestAnimationFrame(step);
  }

  function scrollListToQuestion(index, behavior = 'smooth', onScrollEnd) {
    // Avtomatik o‘tish quiz konteyneri ichida qoladi (sahifaning o‘zi qimirlamaydi).
    // Kartalar yangi mount bo‘lishi mumkin bo‘lgani uchun layout tayyor bo‘lishini ikki kadr kutamiz.
    requestAnimationFrame(() => requestAnimationFrame(() => runListScroll(index, behavior, onScrollEnd)));
  }

  function handleListScroll() {
    const container = listContainerRef.current;
    if (!container || visibleListCount >= questions.length) return;
    if (performance.now() < listProgrammaticScrollUntilRef.current) return;
    if (container.scrollTop + container.clientHeight >= container.scrollHeight - 420) {
      setVisibleListCount((count) => Math.min(questions.length, count + QUIZ_LIST_BATCH_SIZE));
    }
  }

  function handleReelsTouchStart(event) {
    if (event.target?.closest?.('input, textarea, select, math-field, [contenteditable="true"]')) return;
    const touch = event.touches?.[0];
    if (touch) swipeStartRef.current = { y: touch.clientY, scrollTop: reelsQuestionBodyRef.current?.scrollTop || 0 };
  }

  function handleReelsTouchEnd(event) {
    const start = swipeStartRef.current;
    const touch = event.changedTouches?.[0];
    swipeStartRef.current = null;
    if (!start || !touch) return;
    const delta = start.y - touch.clientY;
    const body = reelsQuestionBodyRef.current;
    if (Math.abs(delta) < 56 || Math.abs((body?.scrollTop || 0) - start.scrollTop) > 6) return;
    justSwipedRef.current = true;
    window.setTimeout(() => { justSwipedRef.current = false; }, 450);
    goToQuestion(currentQuestionIndex + (delta > 0 ? 1 : -1));
  }

  function handleReelsWheel(event) {
    if (Math.abs(event.deltaY) < 36) return;
    const body = reelsQuestionBodyRef.current;
    const canScrollDown = body && body.scrollHeight > body.clientHeight + 4 && body.scrollTop + body.clientHeight < body.scrollHeight - 4;
    const canScrollUp = body && body.scrollTop > 4;
    if (event.deltaY > 0 && canScrollDown) return;
    if (event.deltaY < 0 && canScrollUp) return;
    const now = Date.now();
    if (now - lastWheelAdvanceRef.current < 420) return;
    lastWheelAdvanceRef.current = now;
    event.preventDefault();
    goToQuestion(currentQuestionIndex + (event.deltaY > 0 ? 1 : -1));
  }

  function scheduleAutoAdvance(question, questionIndex, answer) {
    clearTimeout(autoScrollTimerRef.current);
    clearTimeout(autoExitTimerRef.current);
    setTransitioningQuestion(null);
    autoAdvanceQuestionRef.current = null;
    clearTimeout(noticeTimerRef.current);
    setAutoAdvanceNotice('');
    if (countAnsweredUnits([question], { [question.id]: answer }) === 0) return;
    const correct = isQuestionCorrect(question, answer);
    const delay = normalizedDelay(correct ? playerPrefs.autoAdvanceCorrectSeconds : playerPrefs.autoAdvanceWrongSeconds, correct ? 2 : 3);

    // Seriya hisobi — har bir savolga faqat bir marta.
    let stats = null;
    if (playerPrefs.immediate && !streakCountedRef.current.has(question.id)) {
      streakCountedRef.current.add(question.id);
      const record = streakRef.current;
      const now = Date.now();
      const prevStreak = record.current;
      const prevWasWrong = record.prevWasWrong;
      record.current = correct ? record.current + 1 : 0;
      record.wrongRun = correct ? 0 : record.wrongRun + 1;
      record.best = Math.max(record.best, record.current);
      record.prevWasWrong = !correct;
      const fast = now - record.lastAt < 4200;
      record.lastAt = now;
      setStreak(record.current);
      stats = { correct, streak: record.current, prevStreak, wrongRun: record.wrongRun, prevWasWrong, best: record.best, fast };
    }
    if (stats && playerPrefs.adaptiveFeedback) {
      const feedback = pickFeedback(stats, feedbackHistoryRef.current);
      setAnswerNoticeTone(feedback.tone);
      setAutoAdvanceNotice(feedback.title); // Reels ko‘rinishi shu matndan foydalanadi
      clearTimeout(toastTimerRef.current);
      setFeedbackToast({ ...feedback, key: Date.now() });
      toastTimerRef.current = setTimeout(() => setFeedbackToast(null), 2700);
      if (!playerPrefs.autoScroll) noticeTimerRef.current = setTimeout(() => setAutoAdvanceNotice(''), 2400);
    }
    if (!playerPrefs.autoScroll) return;
    autoAdvanceQuestionRef.current = questionIndex;
    const exitEffect = correct ? (playerPrefs.correctTransition || 'shatter') : (playerPrefs.wrongTransition || 'fade');
    autoScrollTimerRef.current = setTimeout(() => {
      if (autoAdvanceQuestionRef.current !== questionIndex) return;
      const nextIndex = questionIndex + 1;
      if (nextIndex >= questions.length) {
        autoAdvanceQuestionRef.current = null;
        setAutoAdvanceNotice('');
        submit(answersRef.current);
        return;
      }
      if (viewMode === 'list') {
        // 1) javob berilgan savol tanlangan uslubda "o‘tib ketadi" va xiralashadi,
        // 2) ro‘yxat yumshoq easing bilan siljiydi, 3) keyingi savol joyiga "kelib" o‘rnashadi.
        // Hammasi DOM atributlari bilan: bu vaqtda React umuman qayta chizmaydi.
        setAutoAdvanceNotice('');
        setTransitioningQuestion({ questionId: question.id, effect: exitEffect });
        markSettled(question.id);
        const nextId = questions[nextIndex]?.id;
        const fast = exitEffect === 'none' || motionLevel !== 'full';
        const beginScroll = () => {
          if (autoAdvanceQuestionRef.current !== questionIndex) return;
          if (nextId != null) markArriving(nextId);
          const finish = () => {
            autoAdvanceQuestionRef.current = null;
            setTransitioningQuestion(null);
            coolQuestion();
            startTransition(() => setCurrentQuestionIndex(nextIndex));
          };
          if (questionRefs.current[nextIndex]) runListScroll(nextIndex, 'smooth', finish);
          else { setVisibleListCount((count) => Math.max(count, Math.min(questions.length, nextIndex + 1))); scrollListToQuestion(nextIndex, 'smooth', finish); }
        };
        if (fast) beginScroll();
        else autoExitTimerRef.current = setTimeout(beginScroll, 240);
      } else {
        autoAdvanceQuestionRef.current = null;
        setAutoAdvanceNotice('');
        if (reelsAdvanceRef.current) reelsAdvanceRef.current(nextIndex);
        else setCurrentQuestionIndex(nextIndex);
      }
    }, delay * 1000);
  }

  function createPauseSnapshot() {
    const { questions: _selectedQuestions, ...prefs } = config;
    const currentAnswers = answersRef.current;
    return { testId: test.id, testTitle: test.title, questionIds: questions.map((question) => question.id), optionOrders: questions.flatMap((question) => Array.isArray(question.optionOrder) ? [{ id: question.id, order: question.optionOrder }] : []), questionIndex: currentQuestionIndex, prefs: { ...prefs, immediate: playerPrefs.immediate, autoScroll: playerPrefs.autoScroll, autoAdvanceCorrectSeconds: playerPrefs.autoAdvanceCorrectSeconds, autoAdvanceWrongSeconds: playerPrefs.autoAdvanceWrongSeconds, correctAnimation: playerPrefs.correctAnimation, wrongAnimation: playerPrefs.wrongAnimation, celebrationStyle: playerPrefs.celebrationStyle, correctTransition: playerPrefs.correctTransition, wrongTransition: playerPrefs.wrongTransition, adaptiveFeedback: playerPrefs.adaptiveFeedback, motion: playerPrefs.motion, viewMode: playerPrefs.viewMode, fontScale, shuffle: playerPrefs.shuffle }, answers: currentAnswers, seconds: secondsRef.current, answeredCount: countAnsweredUnits(questions, currentAnswers), totalCount, savedAt: new Date().toISOString(), hiddenOnHome: false };
  }

  async function pauseAndExit() {
    if (!session) { setGuestPausePrompt(true); return; }
    if (!onPauseAttempt) { setLeaveError('Testni saqlab bo‘lmadi. Qayta urinib ko‘ring.'); return; }
    setPauseBusy(true);
    setLeaveError('');
    try {
      const saved = await onPauseAttempt(createPauseSnapshot());
      if (!saved) throw new Error('save-failed');
      setLeaveDialog(false);
      exitTest();
    } catch {
      setLeaveError('Javoblarni saqlab bo‘lmadi. Internetni tekshirib, yana urinib ko‘ring.');
    } finally {
      setPauseBusy(false);
    }
  }

  async function signInToSavePause() {
    if (accountSignInBusy) return;
    setAccountSignInBusy(true);
    setLeaveError('');
    try {
      const snapshot = createPauseSnapshot();
      let currentSession = session;
      if (!currentSession?.user?.id) {
        try {
          const { data } = await supabase.auth.getSession();
          currentSession = data?.session || null;
        } catch {}
      }
      if (currentSession?.user?.id && onPauseAttempt) {
        const saved = await onPauseAttempt(snapshot);
        if (!saved) throw new Error('pause-save-failed');
        setGuestPausePrompt(false);
        setLeaveDialog(false);
        exitTest();
        return;
      }
      let result;
      if (onRequireAccount) {
        result = await onRequireAccount(snapshot);
      } else {
        sessionStorage.setItem('upcourse-pending-test-pause', JSON.stringify(snapshot));
        const { error } = await signInWithGoogle();
        result = error ? { error } : { ok: true };
      }
      if (result?.error) setLeaveError('Google orqali kirish oynasini ochib bo‘lmadi. Qayta urinib ko‘ring.');
    } catch {
      setLeaveError('Javoblarni saqlab yoki Google orqali kirish oynasini ochib bo‘lmadi. Qayta urinib ko‘ring.');
    } finally {
      setAccountSignInBusy(false);
    }
  }

  function select(qid, idx, anchorEl) {
    if (finished) return;
    const next = { ...answersRef.current, [qid]: idx };
    answersRef.current = next;
    setAnswers(next);
    if (playerPrefs.immediate) setRevealed((r) => ({ ...r, [qid]: true }));
    const question = questions.find((item) => item.id === qid);
    if (question) {
      const questionIndex = questions.findIndex((item) => item.id === qid);
      celebrate(question, idx);
      warmQuestion(qid);
      scheduleAutoAdvance(question, questionIndex, idx);
    }
  }

  function selectMatching(qid, pairId, optionIndex) {
    if (finished) return;
    const nextMatching = { ...(answersRef.current[qid] || {}) };
    if (optionIndex === undefined) delete nextMatching[pairId];
    else nextMatching[pairId] = optionIndex;
    const next = { ...answersRef.current, [qid]: nextMatching };
    answersRef.current = next;
    setAnswers(next);
    const question = questions.find((q) => q.id === qid);
    const matchingComplete = (question?.pairs || []).every((pair) => nextMatching[pair.id] !== undefined);
    if (!matchingOnly && playerPrefs.immediate && matchingComplete) {
      setRevealed((revealedAnswers) => ({ ...revealedAnswers, [qid]: true }));
    }
    if (question && matchingComplete) {
      const questionIndex = questions.findIndex((item) => item.id === qid);
      celebrate(question, nextMatching);
      warmQuestion(qid);
      scheduleAutoAdvance(question, questionIndex, nextMatching);
    }
    if (matchingOnly) {
      const allCorrect = questions.every((question) => getQuestionScore(question, next[question.id]) === getQuestionCount([question]));
      clearTimeout(autoFinishTimerRef.current);
      if (allCorrect) autoFinishTimerRef.current = setTimeout(() => submit(next), 360);
    }
  }

  function setOpenAnswer(qid, text) {
    if (finished) return;
    const next = { ...answersRef.current, [qid]: text };
    answersRef.current = next;
    setAnswers(next);
  }

  // Xotirada saqlangan (memo) kartalar ham doim eng yangi funksiyalarni chaqirishi uchun.
  actionsRef.current = { select, selectMatching, setOpenAnswer };

  function finishTest(latestAnswers = answersRef.current) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearTimeout(autoFinishTimerRef.current);
    clearTimeout(autoExitTimerRef.current);
    setTransitioningQuestion(null);
    const correctCount = questions.reduce((s, question) => s + getQuestionScore(question, latestAnswers[question.id]), 0);
    const percent = totalCount ? Math.round((correctCount / totalCount) * 100) : 0;
    answersRef.current = latestAnswers;
    setAnswers(latestAnswers);
    setRevealed(Object.fromEntries(questions.map((q) => [q.id, true])));
    setFinishDialog(false);
    setLeaveDialog(false);
    onClearPaused?.(test.id);
    setFinished(true);
    if (percent >= 70 && onTestComplete) {
      Promise.resolve()
        .then(() => onTestComplete(percent))
        .then((shouldNotify) => { if (shouldNotify) setShowBadgeNotice(true); })
        .catch(() => {});
    }
  }

  function submit(latestAnswers = answersRef.current) {
    if (finishedRef.current) return;
    clearTimeout(autoScrollTimerRef.current);
    clearTimeout(autoExitTimerRef.current);
    setTransitioningQuestion(null);
    autoAdvanceQuestionRef.current = null;
    setAutoAdvanceNotice('');
    if (countAnsweredUnits(questions, latestAnswers) < totalCount) {
      setLeaveDialog(false);
      setFinishDialog(true);
      return;
    }
    finishTest(latestAnswers);
  }

  if (finished) {
    const correctCount = questions.reduce((s, qq) => s + getQuestionScore(qq, answers[qq.id]), 0);
    const totalCount = getQuestionCount(questions);
    const resultAnsweredCount = countAnsweredUnits(questions, answers);
    const incorrectCount = Math.max(0, resultAnsweredCount - correctCount);
    const unansweredCount = Math.max(0, totalCount - resultAnsweredCount);
    const percent = totalCount ? Math.round((correctCount / totalCount) * 100) : 0;
    return (
      <div>
        <button
          onClick={onExit}
          className="inline-flex items-center gap-1 text-sm mb-3 focus-visible:outline focus-visible:outline-2"
          style={{ ...fontBody, color: C.inkSoft, outlineColor: C.gold }}
        >
          <ArrowLeft size={15} /> Barcha testlar
        </button>

        <section ref={resultSummaryRef} aria-labelledby="quiz-result-title" className="max-w-3xl rounded-xl border p-4 sm:p-5 mb-3" style={{ background: C.surface, borderColor: C.rule, scrollMarginTop: '5rem' }}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[.16em]" style={{ ...fontBody, color: C.inkSoft }}>Test yakunlandi</div>
              <h3 id="quiz-result-title" className="mt-1 text-xl sm:text-2xl" style={{ ...fontDisplay, color: C.ink, fontWeight: 600 }}>{test.title}</h3>
            </div>
            <button type="button" aria-label="Natijani ulashish" title="Natijani ulashish" onClick={() => {
              const message = `🏆 Men «${test.title}» testidan ${percent}% oldim — ${correctCount}/${totalCount}! ⏱️ ${formatDuration(secondsRef.current)}\nBu mavzuni siz qanchalik yaxshi bilasiz? Bilimingizni sinab ko‘ring 👇`;
              shareItem(buildShareUrl({ test: test.id }), `${test.title} · UpCourse Uz`, message);
            }} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition hover:scale-105 focus-visible:outline focus-visible:outline-2" style={{ color: C.cover, borderColor: C.rule, background: C.successTint, outlineColor: C.gold }}>
              <Share2 size={17} />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg px-3 py-2" style={{ background: C.successTint }}>
              <div className="text-2xl leading-none" style={{ ...fontMono, color: C.accent, fontWeight: 700 }}>{percent}%</div>
              <div className="mt-1 text-[11px]" style={{ ...fontBody, color: C.inkSoft }}>Natija</div>
            </div>
            <div className="rounded-lg px-3 py-2" style={{ background: C.successTint }}>
              <div className="inline-flex items-center gap-1.5 text-lg leading-none" style={{ ...fontMono, color: C.accent, fontWeight: 700 }}><Check size={16} /> {correctCount}/{totalCount}</div>
              <div className="mt-1 text-[11px]" style={{ ...fontBody, color: C.inkSoft }}>To‘g‘ri</div>
            </div>
            <div className="rounded-lg px-3 py-2" style={{ background: C.dangerTint }}>
              <div className="inline-flex items-center gap-1.5 text-lg leading-none" style={{ ...fontMono, color: C.red, fontWeight: 700 }}><X size={16} /> {incorrectCount}</div>
              <div className="mt-1 text-[11px]" style={{ ...fontBody, color: C.inkSoft }}>Xato</div>
            </div>
            <div className="rounded-lg px-3 py-2" style={{ background: 'rgba(184, 137, 57, .11)' }}>
              <div className="inline-flex items-center gap-1.5 text-lg leading-none" style={{ ...fontMono, color: C.gold, fontWeight: 700 }}><Clock3 size={15} /> {formatDuration(secondsRef.current)}</div>
              <div className="mt-1 text-[11px]" style={{ ...fontBody, color: C.inkSoft }}>Vaqt</div>
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full" style={{ background: C.dangerTint }} role="progressbar" aria-label="Test natijasi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, background: C.accent }} />
          </div>
          {unansweredCount > 0 && <p className="mt-2 text-xs" style={{ ...fontBody, color: C.inkSoft }}>{resultAnsweredCount}/{totalCount} ta javob belgilandi · {unansweredCount} ta javobsiz</p>}
          <p className="mt-2 text-xs" style={{ ...fontBody, color: C.inkSoft }}>
            {percent === 100 ? 'Ajoyib! Mavzuni juda yaxshi o‘zlashtirdingiz.' : 'Yaxshi urinish — yana bir bor urinib, natijangizni oshiring.'}
          </p>
        </section>

        <div className={`grid ${nextTest ? 'grid-cols-3' : 'grid-cols-2'} max-w-2xl gap-2 mb-5`}>
          <button type="button" onClick={onRestart} aria-label="Sozlamalarni oʻzgartirish" title="Sozlamalarni oʻzgartirish" className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-center transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2" style={{ ...fontBody, color: C.ink, background: C.surface, borderColor: C.rule, outlineColor: C.gold }}>
            <Settings size={16} /><span className="text-[11px] sm:text-xs font-semibold">Sozlash</span>
          </button>
          <button type="button" onClick={onRetry} aria-label="Qayta ishlash" title="Qayta ishlash" className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-center transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2" style={{ ...fontBody, color: C.ink, background: C.surface, borderColor: C.rule, outlineColor: C.gold }}>
            <RotateCcw size={16} /><span className="text-[11px] sm:text-xs font-semibold">Qayta</span>
          </button>
          {nextTest && <button type="button" onClick={onNextTest} aria-label={`Keyingi test: ${nextTest.title}`} title={`Keyingi test: ${nextTest.title}`} className="flex min-h-[48px] items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2" style={{ ...fontBody, color: C.ink, background: C.goldSoft, borderColor: C.goldSoft, outlineColor: C.cover }}>
            <ChevronRight size={18} /><span className="text-[11px] sm:text-xs font-semibold">Keyingi</span>
          </button>}
        </div>
        {showBadgeNotice && (
          <div role="status" className="mb-6 flex max-w-2xl flex-wrap items-center gap-3 rounded-xl px-3 py-3 sm:px-4" style={{ background: 'rgba(232, 229, 238, .78)', border: '1px solid #D2CDD7', backdropFilter: 'blur(8px)', boxShadow: '0 4px 14px rgba(45, 40, 58, .07)' }}>
            <MiniLearningBadge size={34} />
            <div className="min-w-[150px] flex-1">
              <div className="text-sm font-semibold" style={{ ...fontBody, color: C.ink }}>Tabriklaymiz, shart bajarildi!</div>
              <div className="mt-0.5 text-xs" style={{ ...fontBody, color: C.inkSoft }}>“Bilimga qadam” nishonini kolleksiyaga qo‘shing.</div>
            </div>
            <button type="button" disabled={badgeClaimBusy} onClick={async () => { try { await onBadgeClaim?.(); setShowBadgeNotice(false); } catch {} }} className="rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-60" style={{ background: '#65539A', color: '#fff' }}>{badgeClaimBusy ? '...' : session ? 'Qabul qilish' : 'Kirish va olish'}</button>
            <button type="button" aria-label="Yopish" onClick={() => setShowBadgeNotice(false)} className="rounded-md px-2 py-1 text-xs" style={{ color: C.inkSoft }}>Yopish</button>
            {badgeClaimError && <div className="w-full text-xs" style={{ ...fontBody, color: C.red }}>{badgeClaimError}</div>}
          </div>
        )}
        <section className="max-w-2xl mb-8">
          <h4 className="text-lg mb-3" style={{ ...fontDisplay, color: C.ink, fontWeight: 600 }}>Javoblar tahlili</h4>
          <div className="space-y-3">
            {questions.map((q, qi) => {
              const userAnswer = answers[q.id];
              const correct = getQuestionScore(q, userAnswer);
              const total = getQuestionCount([q]);
              let chosenText = 'Javob berilmadi';
              let correctText = '';
              if (q.type === 'open') {
                chosenText = typeof userAnswer === 'string' && userAnswer.trim() ? userAnswer : 'Javob berilmadi';
                correctText = (q.answers || []).join(' yoki ');
              } else if (q.type === 'matching') {
                const pairs = q.pairs || [{ id: q.id, text: q.text, correct: q.correct }];
                const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
                if (!q.pairs) {
                  chosenText = q.options?.[userAnswer] ?? 'Javob berilmadi';
                  correctText = q.options?.[q.correct] ?? '';
                } else {
                  chosenText = pairs.map((pair, i) => `${i + 1}. ${userAnswer?.[pair.id] === undefined ? '—' : letters[userAnswer[pair.id]]}`).join(' · ');
                  correctText = pairs.map((pair, i) => `${i + 1}. ${letters[pair.correct]}`).join(' · ');
                }
              } else {
                chosenText = q.options?.[userAnswer] ?? 'Javob berilmadi';
                correctText = q.options?.[q.correct] ?? '';
              }
              const isCorrect = correct === total;
              return (
                <article key={q.id} className="p-4 rounded-sm" style={{ background: isCorrect ? C.successTint : C.dangerTint, border: `1px solid ${isCorrect ? C.accent : C.red}` }}>
                  <div className="text-sm mb-3" style={{ ...fontBody, color: C.ink, fontWeight: 600 }}>{qi + 1}. {q.text || 'Moslashtirish savoli'}{q.mathFormula && <Suspense fallback={null}><MathInput value={q.mathFormula} readOnly compact /></Suspense>}</div>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <div style={{ ...fontBody, color: C.inkSoft }}>Sizning javobingiz</div>
                      {q.answerMode === 'math' && chosenText !== 'Javob berilmadi' ? <Suspense fallback={<div className="mt-1 break-words">{chosenText}</div>}><MathInput value={chosenText} readOnly compact /></Suspense> : <div className="mt-1 break-words" style={{ ...fontBody, color: C.ink }}>{chosenText}</div>}
                    </div>
                    <div>
                      <div style={{ ...fontBody, color: C.inkSoft }}>Toʻgʻri javob</div>
                      {q.answerMode === 'math' && correctText ? <Suspense fallback={<div className="mt-1 break-words">{correctText}</div>}><MathInput value={correctText} readOnly compact /></Suspense> : <div className="mt-1 break-words" style={{ ...fontBody, color: C.accent, fontWeight: 600 }}>{correctText || 'Javob kiritilmagan'}</div>}
                    </div>
                  </div>
                  <div className="mt-3 text-xs" style={{ ...fontMono, color: isCorrect ? C.accent : C.red }}>
                    {isCorrect ? 'Toʻgʻri' : 'Notoʻgʻri'} · {correct}/{total} ball
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  const quizPal = { ink: C.ink, soft: C.inkSoft, surface: C.surface, paper: C.paper, rule: C.rule, accent: C.cover };
  const renderQuestionCard = (question, index, reel = false) => {
    const answer = answers[question.id];
    const showResult = playerPrefs.immediate && question.type !== 'open' && !!revealed[question.id];
    const layoutClass = reel
      ? 'quiz-reel-enter flex h-full min-h-0 w-full flex-col'
      : `quiz-card ${question.type === 'matching' ? 'w-full border-b pb-2 pt-0.5 last:border-b-0' : 'w-full border-b py-5 last:border-b-0'}`;
    return (
      <article
        key={question.id}
        ref={(node) => { if (node) { questionRefs.current[index] = node; if (!reel && settledIdsRef.current.has(question.id)) node.dataset.settled = '1'; } else delete questionRefs.current[index]; }}
        data-question-index={index}
        aria-labelledby={`quiz-question-title-${index}`}
        className={`relative ${layoutClass}`}
        style={reel ? undefined : { borderColor: C.rule }}
      >
        {reel ? (
          <div ref={reelsQuestionBodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-3 sm:px-6 sm:pb-5" style={{ touchAction: 'pan-y', paddingTop: controlsVisible ? `calc(env(safe-area-inset-top) + ${showAdaptiveFeedback ? 150 : 112}px)` : 'calc(env(safe-area-inset-top) + 56px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 18px)' }}>
            {renderQuestionContent(question, index, answer, showResult)}
          </div>
        ) : (
          <div className={question.type === 'matching' ? 'w-full px-0' : 'mx-auto max-w-3xl px-2 sm:px-3'}>
            {renderQuestionContent(question, index, answer, showResult)}
          </div>
        )}
      </article>
    );
  };

  function renderQuestionContent(question, index, answer, showResult) {
    return (
      <>
        <div className={question.type === 'matching' ? "mb-1 flex flex-wrap items-center gap-2" : "mb-2 flex flex-wrap items-center gap-2"}>
          <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold" style={{ ...fontMono, color: C.cover, background: C.goldSoft }}>Savol {index + 1}</span>
          {question.type === 'matching' && <span className="text-xs" style={{ ...fontBody, color: C.inkSoft }}>Moslikni toping</span>}
          {countAnsweredUnits([question], answers) > 0 && <span className="ml-auto inline-flex items-center gap-1 text-xs" style={{ ...fontBody, color: C.accent }}><Check size={13} /> Belgilangan</span>}
        </div>
        {question.type !== 'matching' && !question.pdfSourceImageOnly && <h2 id={`quiz-question-title-${index}`} className="mb-3 max-w-3xl font-medium leading-snug" style={{ ...fontBody, color: C.ink, fontSize: `${Math.round(18 * fontScale)}px` }}>
          {question.text}
          {question.mathFormula && <Suspense fallback={null}><MathInput value={question.mathFormula} readOnly compact scale={fontScale} /></Suspense>}
        </h2>}
        {question.type === 'matching' && <h2 id={`quiz-question-title-${index}`} className="sr-only">{question.text || `Moslik savoli ${index + 1}`}</h2>}
        {question.pdfSourceImageOnly && <h2 id={`quiz-question-title-${index}`} className="sr-only">{question.text || `Savol ${index + 1}`}</h2>}
        {question.imageUrl && <Suspense fallback={<div className="mb-3 h-28 animate-pulse rounded-xl" style={{ background: C.rule }} />}><PdfQuestionImage src={question.imageUrl} alt={question.text || 'Savol rasmi'} /></Suspense>}
        {question.type === 'matching' ? (
          <MatchingTestQuestion question={question} answer={answer} onChange={(pairId, optionIndex) => actionsRef.current.selectMatching(question.id, pairId, optionIndex)} disabled={finished} showResult={showResult} fontScale={fontScale} />
        ) : question.type === 'open' ? (
          <div>
            {question.answerMode === 'math' ? (
              <Suspense fallback={<div className="py-3 text-sm" style={{ ...fontBody, color: C.inkSoft }}>Javob maydoni…</div>}><MathInput value={answer || ''} onChange={(value) => actionsRef.current.setOpenAnswer(question.id, value)} disabled={finished} scale={fontScale} /></Suspense>
            ) : (
              <input type="text" value={answer || ''} onChange={(event) => actionsRef.current.setOpenAnswer(question.id, event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }} disabled={finished} className="w-full min-h-12 rounded-xl px-4 py-2.5 outline-none" style={{ ...fontBody, color: C.ink, background: C.surface, border: `1px solid ${C.rule}`, fontSize: `${Math.round(17 * fontScale)}px` }} />
            )}
            {showResult && <div className="mt-2 flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm" style={{ ...fontBody, color: isQuestionCorrect(question, answer) ? C.accent : C.red, background: isQuestionCorrect(question, answer) ? C.successTint : C.dangerTint }}>
              {isQuestionCorrect(question, answer) ? <Check size={17} className="mt-0.5 shrink-0" /> : <X size={17} className="mt-0.5 shrink-0" />}<span>To‘g‘ri javob: {(question.answers || []).join(' yoki ') || 'Javob kaliti kiritilmagan'}</span>
            </div>}
          </div>
        ) : (
          <div className="space-y-2.5" role="group" aria-label="Javob variantlari">
            {question.options.map((option, optionIndex) => {
              const selected = answer === optionIndex;
              const isRight = optionIndex === question.correct;
              let state = 'idle';
              if (showResult) state = selected ? (isRight ? 'correct' : 'wrong') : isRight ? 'missed' : 'dim';
              else if (selected) state = 'selected';
              const anim = state === 'correct' ? playerPrefs.correctAnimation : state === 'wrong' ? playerPrefs.wrongAnimation : 'none';
              return (
                <QuizOption key={optionIndex} letter={String.fromCharCode(65 + optionIndex)} state={state} anim={anim} pal={quizPal} fontSize={Math.round(16 * fontScale)} disabled={showResult} onClick={(event) => actionsRef.current.select(question.id, optionIndex, event.currentTarget)}>
                  {question.pdfSourceImageOnly ? null : (question.optionsAreMath ? <Suspense fallback={<span>{option}</span>}><MathInput value={option} readOnly compact scale={fontScale} /></Suspense> : option)}
                </QuizOption>
              );
            })}
          </div>
        )}
      </>
    );
  }

  const toastPalette = { card: theme === 'dark' ? 'rgba(27,35,56,.96)' : 'rgba(255,255,255,.97)', ink: C.ink, soft: C.inkSoft, line: C.rule, okLine: theme === 'dark' ? 'rgba(76,195,138,.5)' : 'rgba(31,157,99,.4)' };
  const dockBackground = theme === 'dark' ? 'rgba(27,35,56,.92)' : 'rgba(255,255,255,.93)';
  const iconButtonClass = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border active:scale-95';
  const iconButtonStyle = { color: C.ink, background: C.surface, borderColor: C.rule, transition: 'transform .1s', WebkitTapHighlightColor: 'transparent' };
  const cancelPendingAdvance = () => { clearTimeout(autoScrollTimerRef.current); clearTimeout(autoExitTimerRef.current); autoAdvanceQuestionRef.current = null; setTransitioningQuestion(null); setAutoAdvanceNotice(''); };

  return (
    <div className="quiz-fx-root fixed inset-0 z-[80] flex h-[100dvh] w-full flex-col overflow-hidden" data-theme={theme} data-motion={motionLevel} style={{ background: viewMode === 'reels' ? '#000' : C.paper, color: C.ink, paddingTop: viewMode === 'reels' ? 0 : 'env(safe-area-inset-top)', paddingBottom: viewMode === 'reels' ? 0 : 'env(safe-area-inset-bottom)' }}>
      <style>{QUIZ_FX_CSS + `
@keyframes quiz-reel-enter{from{opacity:.55;transform:translate3d(0,14px,0) scale(.99)}to{opacity:1;transform:translate3d(0,0,0) scale(1)}}
@keyframes quiz-feedback-enter{from{opacity:0;transform:translate3d(0,-3px,0)}to{opacity:1;transform:translate3d(0,0,0)}}
.quiz-reel-enter{animation:quiz-reel-enter 220ms cubic-bezier(.2,.7,.2,1);backface-visibility:hidden}
.quiz-feedback-enter{animation:quiz-feedback-enter 160ms ease-out}
`}</style>
      <FxCanvas ref={fxRef} level={motionLevel} />
      {viewMode === 'list' && <StreakToast key={feedbackToast?.key} data={feedbackToast} bottom={controlsVisible ? 'calc(env(safe-area-inset-bottom) + 88px)' : 'calc(env(safe-area-inset-bottom) + 20px)'} palette={toastPalette} />}
      <div ref={controlsRef} className={`quiz-control-panel absolute inset-x-0 top-0 z-30 border-b px-3 pb-2.5 sm:px-5 ${viewMode === 'reels' ? 'hidden' : ''}`} data-hidden={!controlsVisible} aria-hidden={!controlsVisible} style={{ background: C.paper, borderColor: C.rule, paddingTop: 'calc(env(safe-area-inset-top) + 8px)' }}>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={requestLeave} aria-label="Testdan chiqish amallari" title="Ortga" className={iconButtonClass} style={iconButtonStyle}><ArrowLeft size={20} /></button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14.5px] font-bold leading-tight" style={{ ...fontBody, color: C.ink }}>{test.title}</div>
            <div className="mt-0.5 flex items-center gap-2 text-[12px]" style={{ ...fontMono, color: C.inkSoft }}><span className="inline-flex items-center gap-1"><Clock3 size={12} /><QuizClock secondsRef={secondsRef} listenersRef={clockListenersRef} /></span>{playerPrefs.adaptiveFeedback && playerPrefs.immediate && <StreakChip streak={streak} />}</div>
          </div>
          <button type="button" onClick={() => { cancelPendingAdvance(); setPlayerSettingsOpen(true); }} aria-label="Test sozlamalari" title="Sozlamalar" className={iconButtonClass} style={iconButtonStyle}><Settings size={20} /></button>
          <button type="button" onClick={() => setControlsVisible(false)} aria-label="Yuqori boshqaruvni yashirish" title="Boshqaruvni yig‘ish" className={iconButtonClass} style={iconButtonStyle}><PanelTopClose size={20} /></button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-[12px]" style={{ ...fontBody, color: C.inkSoft }}><span>Savol <b style={{ color: C.ink }}>{Math.min(currentQuestionIndex + 1, Math.max(questions.length, 1))}</b> / {questions.length}</span><span><b style={{ color: C.ink }}>{answeredCount}</b> / {totalCount} javob</span></div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: C.rule }} role="progressbar" aria-label="Test bajarilishi" aria-valuemin={0} aria-valuemax={totalCount} aria-valuenow={answeredCount}><div className="h-full rounded-full" style={{ width: `${totalCount ? Math.min(100, answeredCount / totalCount * 100) : 0}%`, background: `linear-gradient(90deg, ${C.cover}, #4F6BFF)`, transition: 'width .45s cubic-bezier(.2,.8,.2,1)' }} /></div>
      </div>

      {viewMode !== 'reels' && <div className="quiz-dock pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3 sm:px-5" data-hidden={!controlsVisible} aria-hidden={!controlsVisible} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 10px)' }}>
        <div className="pointer-events-auto mx-auto flex max-w-xl items-center gap-2 rounded-[24px] border p-2" style={{ background: dockBackground, borderColor: C.rule, boxShadow: '0 14px 34px -12px rgba(15,20,36,.38)' }}>
          {test.description && <button type="button" onClick={() => setQuestionInfoOpen(true)} aria-label="Test ma’lumotini ko‘rish" title="Test haqida" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl active:scale-95" style={{ color: C.cover, background: C.paper, transition: 'transform .1s' }}><Eye size={20} /></button>}
          <button type="button" onClick={() => { cancelPendingAdvance(); setQuestionMapOpen(true); }} aria-label="Savollar ro‘yxati" title="Savollar" className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-3 text-left active:scale-[.98]" style={{ color: C.ink, background: C.paper, transition: 'transform .1s' }}>
            <ListChecks size={20} style={{ color: C.cover }} />
            <span className="min-w-0 leading-tight"><span className="block text-[13px] font-bold" style={fontBody}>Savollar</span><span className="block text-[11px] tabular-nums" style={{ ...fontMono, color: C.inkSoft }}>{Math.min(currentQuestionIndex + 1, Math.max(questions.length, 1))} / {questions.length}</span></span>
          </button>
          <button type="button" onClick={() => submit(answersRef.current)} aria-label="Testni yakunlash" className="flex h-12 shrink-0 items-center gap-2 rounded-2xl px-4 text-[14px] font-bold text-white active:scale-95" style={{ ...fontBody, background: C.cover, transition: 'transform .1s' }}><CheckCircle2 size={18} />Yakunlash</button>
        </div>
      </div>}

      {questions.length ? viewMode === 'reels' ? (
        <Suspense fallback={<div className="relative min-h-0 w-full flex-1" style={{ background: '#0b0b12' }} aria-busy="true" />}>
          <div className="relative min-h-0 w-full flex-1">
            <ReelsStage
              questions={questions} index={currentQuestionIndex} answers={answers} revealed={revealed} immediate={!!playerPrefs.immediate}
              playerPrefs={playerPrefs} fontScale={fontScale} reelsPrefs={reelsPrefs} testId={test.id} title={test.title}
              cardBg={C.paper} cardInk={C.ink} timeText={<QuizClock secondsRef={secondsRef} listenersRef={clockListenersRef} />} answeredCount={answeredCount} totalCount={totalCount}
              hasDescription={!!test.description} finished={finished}
              paused={questionMapOpen || playerSettingsOpen || leaveDialog || finishDialog || reconfigureDialog || questionInfoOpen}
              notice={showAdaptiveFeedback ? autoAdvanceNotice : ''} noticeTone={answerNoticeTone} autoScroll={!!playerPrefs.autoScroll}
              isCorrect={isQuestionCorrect}
              onSelect={select} onBack={requestLeave}
              onOpenMap={() => { clearTimeout(autoScrollTimerRef.current); autoAdvanceQuestionRef.current = null; setAutoAdvanceNotice(''); setQuestionMapOpen(true); }}
              onOpenSettings={() => { clearTimeout(autoScrollTimerRef.current); autoAdvanceQuestionRef.current = null; setAutoAdvanceNotice(''); setPlayerSettingsOpen(true); }}
              onOpenInfo={() => setQuestionInfoOpen(true)}
              onFinish={() => submit(answersRef.current)}
              onNavigate={commitReelsIndex}
              onCancelAuto={() => { clearTimeout(autoScrollTimerRef.current); autoAdvanceQuestionRef.current = null; setAutoAdvanceNotice(''); }}
              registerAdvance={(fn) => { reelsAdvanceRef.current = fn; }}
              renderOther={(question, i, answer, showResult) => renderQuestionContent(question, i, answer, showResult)}
              renderMedia={(question) => <>
                {question.mathFormula && <div className="mb-2 rounded-xl p-2" style={{ background: 'rgba(255,255,255,.94)', color: '#111' }}><Suspense fallback={null}><MathInput value={question.mathFormula} readOnly compact scale={fontScale} /></Suspense></div>}
                {question.imageUrl && <div className="overflow-hidden rounded-2xl" style={{ background: 'rgba(255,255,255,.94)' }}><Suspense fallback={<div className="h-28 animate-pulse" />}><PdfQuestionImage src={question.imageUrl} alt={question.text || 'Savol rasmi'} /></Suspense></div>}
              </>}
              renderMath={(value) => <Suspense fallback={<span>{value}</span>}><MathInput value={value} readOnly compact scale={fontScale} /></Suspense>}
            />
          </div>
        </Suspense>
      ) : (
        <div ref={listContainerRef} onScroll={handleListScroll} onTouchStart={cancelListScroll} onWheel={cancelListScroll} onPointerDown={cancelListScroll} className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6" style={{ overflowAnchor: 'none', paddingTop: controlsVisible ? `calc(${headerH}px - env(safe-area-inset-top) + 10px)` : '58px', paddingBottom: controlsVisible ? 'calc(env(safe-area-inset-bottom) + 96px)' : 'calc(env(safe-area-inset-bottom) + 24px)', transition: 'padding-top .3s cubic-bezier(.2,.7,.2,1)' }} aria-label="Savollar ro‘yxati">
          {questions.slice(0, visibleListCount).map((question, index) => {
            return <MemoBlock key={question.id} deps={[question, index, answers[question.id], !!revealed[question.id], fontScale, theme, finished, playerPrefs.immediate, playerPrefs.correctAnimation, playerPrefs.wrongAnimation]} render={() => renderQuestionCard(question, index)} />;
          })}
          {visibleListCount < questions.length && <div className="py-4 text-center text-xs" style={{ ...fontBody, color: C.inkSoft }}>Pastga suring — keyingi savollar yuklanadi…</div>}
          {visibleListCount >= questions.length && <div className="mx-auto max-w-3xl px-2 pb-6 pt-8 text-center">
            <p className="mb-3 text-[13px]" style={{ ...fontBody, color: C.inkSoft }}>{answeredCount >= totalCount ? 'Barcha savollarga javob berdingiz.' : `${totalCount - answeredCount} ta savol javobsiz qoldi.`}</p>
            <button type="button" onClick={() => submit(answersRef.current)} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-6 text-[15px] font-bold text-white active:scale-[.98]" style={{ ...fontBody, background: C.cover, transition: 'transform .1s' }}><CheckCircle2 size={19} />Testni yakunlash</button>
          </div>}
          {visibleListCount >= questions.length && <div aria-hidden="true" style={{ height: '46dvh' }} />}
        </div>
      ) : <div className="my-8 rounded-2xl border p-5 text-center" style={{ ...fontBody, color: C.inkSoft, background: C.surface, borderColor: C.rule }}>Bu testda ishlash uchun savollar topilmadi.</div>}

      {!controlsVisible && viewMode !== 'reels' && <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-4 pb-2 pt-2" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 7px)', background: `linear-gradient(180deg, ${C.paper} 72%, transparent)` }}>
        <div className="min-w-0 flex-1 text-xs" style={{ ...fontBody, color: C.ink }}><span className="font-semibold">{Math.min(currentQuestionIndex + 1, Math.max(questions.length, 1))}/{questions.length}</span><span className="mx-2" style={{ color: C.inkSoft }}>·</span><span style={{ color: C.inkSoft }}>{answeredCount}/{totalCount} javob</span><span className="mx-2" style={{ color: C.inkSoft }}>·</span><span className="inline-flex items-center gap-1" style={{ ...fontMono, color: C.inkSoft }}><Clock3 size={12} /><QuizClock secondsRef={secondsRef} listenersRef={clockListenersRef} /></span></div>
        <button type="button" onClick={() => setControlsVisible(true)} aria-label="Yuqori boshqaruvni ko‘rsatish" title="Boshqaruvni ko‘rsatish" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-md backdrop-blur" style={{ color: C.ink, background: C.surface, borderColor: C.rule }}><PanelTopOpen size={18} /></button>
      </div>}

      {questionMapOpen && <div className="quiz-fade-in fixed inset-0 z-[105] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuestionMapOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="question-map-title" className="quiz-sheet-in w-full max-w-xl rounded-t-[28px] p-4 shadow-2xl sm:rounded-[28px]" style={{ background: C.paper, border: `1px solid ${C.rule}`, paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div><h3 id="question-map-title" className="text-lg font-semibold" style={{ ...fontDisplay, color: C.ink }}>Savollar</h3><p className="text-xs" style={{ ...fontBody, color: C.inkSoft }}>{answeredCount}/{totalCount} javob belgilangan</p></div>
            <button type="button" onClick={() => setQuestionMapOpen(false)} aria-label="Yopish" className="flex h-9 w-9 items-center justify-center rounded-full" style={{ color: C.ink, background: C.surface }}><X size={18} /></button>
          </div>
          <div className="grid max-h-[55dvh] grid-cols-6 gap-2 overflow-y-auto overscroll-contain p-1 sm:grid-cols-8">
            {questions.map((question, index) => {
              const units = countAnsweredUnits([question], answers);
              const unitTotal = getQuestionCount([question]);
              const complete = units >= unitTotal;
              const partial = units > 0 && !complete;
              const current = index === currentQuestionIndex;
              const judged = complete && playerPrefs.immediate && question.type !== 'open';
              const right = judged && isQuestionCorrect(question, answers[question.id]);
              const wrongOne = judged && !right;
              return <button key={question.id} type="button" onClick={() => goToQuestion(index)} aria-label={`Savol ${index + 1}${complete ? (judged ? (right ? ', to‘g‘ri' : ', xato') : ', javob berilgan') : partial ? ', qisman javob berilgan' : ', javobsiz'}`} className="relative flex h-12 items-center justify-center rounded-xl border-[1.5px] text-sm font-bold active:scale-95" style={{ ...fontMono, color: right ? 'var(--fx-ok)' : wrongOne ? 'var(--fx-bad)' : current ? C.coverDeep : complete ? C.accent : C.ink, background: right ? 'var(--fx-ok-bg)' : wrongOne ? 'var(--fx-bad-bg)' : current ? C.goldSoft : complete ? C.successTint : C.surface, borderColor: current ? C.cover : right ? 'var(--fx-ok)' : wrongOne ? 'var(--fx-bad)' : partial ? C.gold : C.rule, transition: 'transform .1s' }}>
                {index + 1}{partial && <span className="absolute bottom-1 h-1 w-1 rounded-full" style={{ background: C.gold }} />}
              </button>;
            })}
          </div>
          <div className="mt-3 flex items-center gap-4 text-xs" style={{ ...fontBody, color: C.inkSoft }}><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: 'var(--fx-ok-bg)', border: '1px solid var(--fx-ok)' }} />To‘g‘ri</span><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: 'var(--fx-bad-bg)', border: '1px solid var(--fx-bad)' }} />Xato</span><span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: C.goldSoft }} />Hozirgi</span></div>
        </section>
      </div>}

      {playerSettingsOpen && <div className="quiz-fade-in fixed inset-0 z-[105] flex items-end justify-center bg-black/50 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPlayerSettingsOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="quiz-settings-title" className="quiz-sheet-in flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] shadow-2xl sm:rounded-[28px]" style={{ background: C.paper, border: `1px solid ${C.rule}` }}>
          <div className="px-4 pb-3 pt-2.5">
            <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full" style={{ background: C.rule }} />
            <div className="flex items-center justify-between gap-3">
              <div><h3 id="quiz-settings-title" className="text-[19px] font-bold" style={{ ...fontBody, color: C.ink }}>Sozlamalar</h3><p className="text-[12px]" style={{ ...fontBody, color: C.inkSoft }}>O‘zgarishlar darhol qo‘llanadi va saqlanadi.</p></div>
              <button type="button" onClick={() => setPlayerSettingsOpen(false)} aria-label="Yopish" className="grid h-10 w-10 place-items-center rounded-full active:scale-95" style={{ color: C.ink, background: C.surface, border: `1px solid ${C.rule}` }}><X size={18} /></button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
            <QuizSettingsPanel values={playerPrefs} onChange={updatePlayerPrefs} theme={theme} onToggleTheme={toggleTheme} onFontScale={setQuizFontScale} reelsBg={reelsPrefs.bg} onReelsBg={(bg) => updateReelsPrefs({ bg })} />
          </div>
          <div className="border-t px-4 pb-4 pt-3" style={{ borderColor: C.rule, paddingBottom: 'calc(env(safe-area-inset-bottom) + 14px)' }}>
            <button type="button" onClick={() => { setPlayerSettingsOpen(false); setReconfigureDialog(true); }} className="min-h-12 w-full rounded-2xl border px-3 text-[13.5px] font-semibold active:scale-[.99]" style={{ ...fontBody, color: C.ink, background: C.surface, borderColor: C.rule }}>Savollar soni va tartibini o‘zgartirish…</button>
          </div>
        </section>
      </div>}

      {reconfigureDialog && <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/50 p-3 sm:items-center" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setReconfigureDialog(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="reconfigure-title" className="w-full max-w-md rounded-2xl p-4 shadow-2xl" style={{ background: C.paper, border: `1px solid ${C.rule}` }}><h3 id="reconfigure-title" className="text-lg font-semibold" style={{ ...fontDisplay, color: C.ink }}>Testni qayta sozlaysizmi?</h3><p className="mt-2 text-sm" style={{ ...fontBody, color: C.inkSoft }}>Savollar soni yoki aralashish tartibini o‘zgartirish uchun test qayta boshlanadi. Hozirgi javoblaringiz tozalanadi.</p><div className="mt-4 grid grid-cols-2 gap-2"><button type="button" onClick={() => setReconfigureDialog(false)} className="min-h-11 rounded-xl border text-sm font-semibold" style={{ ...fontBody, color: C.ink, background: C.surface, borderColor: C.rule }}>Davom etish</button><button type="button" onClick={() => { setReconfigureDialog(false); onReconfigure?.(playerPrefs); }} className="min-h-11 rounded-xl text-sm font-semibold" style={{ ...fontBody, color: C.white, background: C.cover }}>Qayta sozlash</button></div></section>
      </div>}

      {(leaveDialog || finishDialog) && (
        <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/50 p-3 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setLeaveDialog(false); setFinishDialog(false); setGuestPausePrompt(false); } }}>
          <section role="dialog" aria-modal="true" aria-labelledby="quiz-exit-title" className="w-full max-w-md rounded-2xl p-4 shadow-2xl sm:p-5" style={{ background: C.paper, border: `1px solid ${C.rule}` }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="quiz-exit-title" className="text-xl font-semibold" style={{ ...fontDisplay, color: C.ink }}>{finishDialog ? 'Testni yakunlaysizmi?' : 'Testni to‘xtatish'}</h3>
                <p className="mt-1 text-sm" style={{ ...fontBody, color: C.inkSoft }}>{finishDialog ? `${countAnsweredUnits(questions, answersRef.current)}/${totalCount} ta javob belgilangan. Qolgan savollar javobsiz hisoblanadi.` : 'Javoblaringizni saqlab davom ettirishingiz yoki testdan chiqishingiz mumkin.'}</p>
              </div>
              <button type="button" onClick={() => { setLeaveDialog(false); setFinishDialog(false); setGuestPausePrompt(false); }} aria-label="Yopish" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: C.surface, color: C.inkSoft }}><X size={18} /></button>
            </div>
            {finishDialog ? (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setFinishDialog(false)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium" style={{ ...fontBody, color: C.ink, background: C.surface, borderColor: C.rule }}><ArrowLeft size={16} /> Davom etish</button>
                <button type="button" onClick={() => finishTest(answersRef.current)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold" style={{ ...fontBody, color: C.white, background: C.cover }}><CheckCircle2 size={17} /> Yakunlash</button>
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  
                  <button type="button" onClick={() => { setLeaveDialog(false); exitTest(); }} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold" style={{ ...fontBody, color: C.red, background: C.surface, borderColor: C.rule }}><LogOut size={18} />Chiqish</button>
                  <button type="button" disabled={pauseBusy} onClick={pauseAndExit} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold disabled:opacity-60" style={{ ...fontBody, color: C.ink, background: C.surface, borderColor: C.rule }}><Save size={18} style={{ color: C.accent }} />{pauseBusy ? 'Saqlanmoqda…' : 'Tanaffus'}</button>
                  <button type="button" onClick={() => submit(answersRef.current)} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold" style={{ ...fontBody, color: C.ink, background: C.goldSoft, borderColor: C.goldSoft }}><CheckCircle2 size={18} />Yakunlash</button>
                </div>
                {guestPausePrompt && <div className="mt-3 rounded-xl p-3 text-sm" style={{ ...fontBody, color: C.ink, background: C.goldSoft }}><div className="flex items-start gap-2"><LogIn size={17} className="mt-0.5 shrink-0" />Testni tanaffusga saqlash uchun hisobga kiring. Hisob bilan javoblaringiz keyin ham saqlanadi.</div><button type="button" onClick={() => onRequireAccount?.(createPauseSnapshot())} className="mt-2 rounded-lg px-3 py-2 text-xs font-semibold" style={{ color: C.white, background: C.cover }}>Hisobga kirish</button></div>}
                {leaveError && <p role="alert" className="mt-3 text-sm" style={{ ...fontBody, color: C.red }}>{leaveError}</p>}
              </>
            )}
          </section>
        </div>
      )}
      {questionInfoOpen && <div className="fixed inset-0 z-[125] grid place-items-center bg-black/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuestionInfoOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="quiz-info-title" className="w-full max-w-lg rounded-2xl p-5 shadow-xl" style={{ background: C.paper, border: `1px solid ${C.rule}` }}><div className="flex items-center justify-between gap-3"><h2 id="quiz-info-title" className="text-lg font-semibold" style={{ ...fontDisplay, color: C.ink }}>Test haqida</h2><button type="button" aria-label="Yopish" onClick={() => setQuestionInfoOpen(false)} className="rounded-full p-2" style={{ color: C.inkSoft, background: C.surface }}><X size={18} /></button></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6" style={{ ...fontBody, color: C.inkSoft }}>{test.description}</p></section></div>}
    </div>
  );
}

export function QuizView({ test, onExit, onNextTest, nextTest, effectivePrefs, forceSetup, onSavePrefs, onTestComplete, onBadgeClaim, badgeClaimBusy, badgeClaimError, session, initialProgress, initialStartConfig, onPauseAttempt, onClearPaused, onRequireAccount, onRequireTestAccount }) {
  const prefs = effectivePrefs || DEFAULT_TEST_PREFS;
  const [resumeProgress, setResumeProgress] = useState(initialProgress || null);
  const [config, setConfig] = useState(() => {
    const optionOrders = new Map((initialProgress?.optionOrders || []).map(({ id, order }) => [id, order]));
    const restoredQuestions = initialProgress?.questionIds?.map((id) => {
      const question = test.questions.find((item) => item.id === id);
      if (!question) return null;
      const order = optionOrders.get(id);
      if (!Array.isArray(question.options) || !Array.isArray(order) || order.length !== question.options.length || order.some((index) => !Number.isInteger(index) || index < 0 || index >= question.options.length) || new Set(order).size !== question.options.length) return question;
      const newIndexByOldIndex = new Map(order.map((oldIndex, newIndex) => [oldIndex, newIndex]));
      return {
        ...question,
        options: order.map((oldIndex) => question.options[oldIndex]),
        optionOrder: order,
        ...(Number.isInteger(question.correct) ? { correct: newIndexByOldIndex.get(question.correct) ?? question.correct } : {}),
        ...(Array.isArray(question.pairs) ? { pairs: question.pairs.map((pair) => Number.isInteger(pair.correct) ? { ...pair, correct: newIndexByOldIndex.get(pair.correct) ?? pair.correct } : pair) } : {}),
      };
    }).filter(Boolean);
    if (restoredQuestions?.length) return { ...(initialProgress.prefs || prefs), questions: restoredQuestions };
    return forceSetup ? null : { ...prefs, questions: computeQuizQuestions(test, prefs) };
  });
  const [lastConfig, setLastConfig] = useState(prefs);
  const [attemptKey, setAttemptKey] = useState(0);

  async function handleStart(cfg) {
    const { questions, ...rest } = cfg;
    if (!session?.user?.id) {
      const access = await onRequireTestAccount?.({ testId: test.id, action: 'start', startConfig: rest });
      if (!access?.authenticated) return;
    }
    setResumeProgress(null);
    setLastConfig(rest);
    setConfig(cfg);
    if (onSavePrefs) onSavePrefs(rest);
  }

  const resumedStartRef = useRef(null);
  useEffect(() => {
    if (!initialStartConfig || !session?.user?.id || !Array.isArray(test.questions) || !test.questions.length || config) return;
    const startKey = `${test.id}:${JSON.stringify(initialStartConfig)}`;
    if (resumedStartRef.current === startKey) return;
    resumedStartRef.current = startKey;
    handleStart({ ...initialStartConfig, questions: computeQuizQuestions(test, initialStartConfig) });
    // Resume only once after OAuth returns; handleStart uses the current test and config.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialStartConfig, session?.user?.id, test.id, test.questions, config]);

  function savePlayerPrefs(nextPrefs) {
    setLastConfig(nextPrefs);
    setConfig((current) => current ? { ...current, ...nextPrefs } : current);
    return onSavePrefs?.(nextPrefs);
  }

  function handleReconfigure(nextPrefs) {
    onClearPaused?.(test.id);
    setLastConfig(nextPrefs);
    setResumeProgress(null);
    setConfig(null);
    setAttemptKey((key) => key + 1);
  }

  function handleRetry() {
    onClearPaused?.(test.id);
    setResumeProgress(null);
    setConfig((current) => current ? { ...current, questions: computeQuizQuestions(test, current) } : current);
    setAttemptKey((key) => key + 1);
  }

  if (!config) {
    return <QuizSetupPanel test={test} onExit={onExit} onStart={handleStart} initialConfig={lastConfig} onSavePrefs={onSavePrefs} />;
  }
  return <QuizPlayer key={attemptKey} test={test} config={config} initialProgress={resumeProgress} onExit={onExit} onRestart={() => { onClearPaused?.(test.id); setResumeProgress(null); setConfig(null); }} onRetry={handleRetry} onNextTest={onNextTest} nextTest={nextTest} onSavePrefs={savePlayerPrefs} onReconfigure={handleReconfigure} onTestComplete={onTestComplete} onBadgeClaim={onBadgeClaim} badgeClaimBusy={badgeClaimBusy} badgeClaimError={badgeClaimError} session={session} onPauseAttempt={onPauseAttempt} onClearPaused={onClearPaused} onRequireAccount={onRequireAccount} />;
}

function LiveEntryLoading() {
  return (
    <div role="status" aria-live="polite" style={{ minHeight: '65vh', display: 'grid', placeItems: 'center', padding: '24px 12px' }}>
      <div style={{ width: 'min(100%, 380px)', padding: '28px 24px', borderRadius: 22, textAlign: 'center', background: '#FFFFFF', border: '1px solid #DDE2EF', boxShadow: '0 16px 44px rgba(31,61,43,.08)' }}>
        <div style={{ width: 48, height: 48, margin: '0 auto 14px', borderRadius: 16, display: 'grid', placeItems: 'center', color: '#2B3FA8', background: '#FFD3C9', fontSize: 23 }} aria-hidden="true">◉</div>
        <div style={{ font: "700 20px Georgia, 'Times New Roman', serif", color: '#2B3FA8' }}>Jonli testga ulanish</div>
        <div style={{ marginTop: 8, color: '#556079', font: '14px/1.5 system-ui, sans-serif' }}>Xona tayyorlanmoqda. Bir oz kuting.</div>
      </div>
    </div>
  );
}

export function TestsView({ tests, testsLoading, testsLoadError, onRetryTests, categories, updateTest, deleteTest, renameCategory, deleteCategory, onGoToCommunity, onReadingChange, isAdmin, session, profile, saveTestPrefs, initialOpenId, openRequest, onOpenRequestHandled, initialCategoryId, initialLiveCode, initialLiveSession, initialBattleToken, initialTeamBattle = false, onInitialTeamBattleHandled, initialCertificateId, ensureTestContent, loadTestForOpening, onTestComplete, onBadgeClaim, badgeClaimBusy, badgeClaimError, onPauseAttempt, onClearPaused, onRequireAccount, onHostAccountRequired, onRequireTestAccount, onExitInitialLive, onExitInitialTest, onShareToFollowers }) {
  const { theme } = useContext(ThemeContext);
  const [categoryId, setCategoryId] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [activeResumeState, setActiveResumeState] = useState(null);
  const [activeStartConfig, setActiveStartConfig] = useState(null);
  const [openingInitialTest, setOpeningInitialTest] = useState(Boolean(initialOpenId || openRequest));
  const [activeTestOverride, setActiveTestOverride] = useState(null);
  const [openTestError, setOpenTestError] = useState(null);
  const openTestGenerationRef = useRef(0);
  const handledOpenRequestRef = useRef(null);
  const [setupMode, setSetupMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [query, setQuery] = useState('');
  const [liveOpen, setLiveOpen] = useState(Boolean(initialLiveCode || initialLiveSession));
  const [liveEntryDirect, setLiveEntryDirect] = useState(Boolean(initialLiveCode || initialLiveSession));
  const [teamBattleOpen, setTeamBattleOpen] = useState(Boolean(initialBattleToken || initialTeamBattle));
  const [luckyWheelOpen, setLuckyWheelOpen] = useState(false);
  const [certificateOpen, setCertificateOpen] = useState(Boolean(initialCertificateId || new URLSearchParams(window.location.search).get('verifyCertificate')));
  useEffect(() => {
    if (!initialTeamBattle) return;
    setTeamBattleOpen(true);
    onInitialTeamBattleHandled?.();
  }, [initialTeamBattle, onInitialTeamBattleHandled]);
  /* Jonli xona holati (xona ochgan/qo'shilgan bo'lsa) — LiveQuizHub
     shuni o'zgarganda xabar beradi, biz esa sessionStorage'ga yozamiz,
     shu tufayli refresh qilinganda xonaga qaytib kirish mumkin. */
  const [liveSession, setLiveSession] = useState(initialLiveSession || null);
  const { pushNav, back } = useContext(NavContext);
  const goCategory = (id) => { setCategoryId(id); pushNav(() => setCategoryId(null)); };
  const exitInitialLiveRoute = () => {
    onExitInitialLive?.();
    setLiveOpen(false);
  };
  /* forceSetup=true bo'lsa (⋮ menyudagi "Sozlamalar"), test ochilishidan
     oldin sozlamalar ekrani ko'rsatiladi; aks holda (oddiy "Boshlash")
     saqlangan/andoza sozlamalar bilan darhol boshlanadi. */
  const openTest = async (id, forceSetup = false, resumeState = null, onLeave = null, startConfig = null, recordHistory = true) => {
    if (!session?.user?.id && !forceSetup) {
      const access = await onRequireTestAccount?.({ testId: id, action: 'open' });
      if (!access?.authenticated) { setOpeningInitialTest(false); return; }
    }
    const generation = ++openTestGenerationRef.current;
    setOpeningInitialTest(true);
    setOpenTestError(null);
    setActiveTestOverride(null);
    setActiveId(id);
    setActiveResumeState(resumeState);
    setActiveStartConfig(startConfig);
    setSetupMode(!!forceSetup);
    if (recordHistory) pushNav(() => {
      openTestGenerationRef.current += 1;
      setActiveId(null);
      setActiveTestOverride(null);
      setOpenTestError(null);
      setOpeningInitialTest(false);
      setActiveResumeState(null);
      setActiveStartConfig(null);
      setSetupMode(false);
      onLeave?.();
    });
    try {
      let result;
      if (loadTestForOpening) result = await loadTestForOpening(id);
      else {
        const questions = ensureTestContent ? await ensureTestContent(id) : undefined;
        const cached = tests.find((test) => test.id === id);
        result = cached ? { status: 'ok', test: { ...cached, questions: questions ?? cached.questions } } : { status: 'missing' };
      }
      if (generation !== openTestGenerationRef.current) return;
      if (result?.status === 'ok' && result.test) setActiveTestOverride(result.test);
      else setOpenTestError(result?.status === 'missing' ? 'missing' : 'error');
    } catch {
      if (generation === openTestGenerationRef.current) setOpenTestError('error');
    } finally {
      if (generation === openTestGenerationRef.current) setOpeningInitialTest(false);
    }
  };
  const goTest = (id, forceSetup, resumeState = null, onLeave = null, startConfig = null) => openTest(id, forceSetup, resumeState, onLeave, startConfig, true);
  const goEdit = (id) => { if (ensureTestContent) ensureTestContent(id); setEditId(id); pushNav(() => setEditId(null)); };
  const goLive = () => { setLiveEntryDirect(false); setLiveOpen(true); pushNav(() => setLiveOpen(false)); };
  const goTeamBattle = () => { setTeamBattleOpen(true); pushNav(() => setTeamBattleOpen(false)); };
  const goLuckyWheel = () => { setLuckyWheelOpen(true); pushNav(() => setLuckyWheelOpen(false)); };
  const goCertificateCenter = () => { setCertificateOpen(true); pushNav(() => setCertificateOpen(false)); };
  const goTxtImport = () => onGoToCommunity('testlar', '', 'txt');
  const goMathTest = () => onGoToCommunity('testlar', '', 'math');
  const goMatchingTest = () => onGoToCommunity('testlar', '', 'matching');

  const myId = session?.user?.id;
  const approved = tests.filter((t) => t.status === 'approved');
  const approvedCategories = categories.filter((c) => c.status !== 'pending' || approved.some((test) => test.categoryId === c.id));
  const viewable = isAdmin ? tests : tests.filter((t) => t.status === 'approved' || t.authorId === myId);
  /* To'liq tests ro'yxatidan qidiramiz (faqat viewable'dan emas) — shu
     tufayli ulashilgan havola orqali kirilgan tekshirilmoqda/xususiy
     test ham (uning muallifi yoki admin bo'lmasa ham) ochiladi:
     ensureTestContent uni ID bo'yicha to'g'ridan-to'g'ri yuklab, tests
     ro'yxatiga qo'shib qo'yadi. */
  const active = activeTestOverride?.id === activeId ? activeTestOverride : tests.find((t) => t.id === activeId);
  const activeCategoryTests = active ? approved.filter((test) => test.categoryId === active.categoryId) : [];
  const activeCategoryIndex = activeCategoryTests.findIndex((test) => test.id === activeId);
  const nextTest = activeCategoryIndex >= 0 ? activeCategoryTests[activeCategoryIndex + 1] || null : null;
  const editing = approved.find((t) => t.id === editId);
  const activeCategory = categories.find((c) => c.id === categoryId);
  const inCategory = approved.filter((t) => t.categoryId === categoryId);
  const q = query.trim().toLowerCase();
  const effectivePrefs = { ...DEFAULT_TEST_PREFS, ...(profile?.testPrefs || {}) };
  const onSavePrefs = session ? saveTestPrefs : undefined;

  /* Ulashilgan havola orqali kirilgan bo'lsa (?test=ID), shu testni
     avtomatik ochamiz — faqat ilk yuklanganda, bitta marta. Statusidan
     qat'i nazar ochishga urinib ko'ramiz (ensureTestContent ID bo'yicha
     to'g'ridan-to'g'ri so'raydi). Havola bo'lmasa, oxirgi saqlangan
     pozitsiyani tiklaymiz — masalan internet uzilib sahifa yangilanib
     ketgan bo'lsa, foydalanuvchi Bosh sahifaga emas, aynan shu test
     turgan joyga qaytadi (test qaytadan, boshidan boshlanadi — allaqachon
     bergan javoblar saqlanmaydi, lekin hech bo'lmasa qaysi testda
     ekanini qayta izlashga hojat qolmaydi). */
  useEffect(() => {
    if (initialOpenId) {
      goTest(initialOpenId, false, null, onExitInitialTest);
    }
    else if (initialCategoryId) goCategory(initialCategoryId);
    if (initialLiveCode) pushNav(exitInitialLiveRoute);
    else if (initialLiveSession) { setLiveSession(initialLiveSession); setLiveOpen(true); pushNav(() => setLiveOpen(false)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Navigatsiya testlar sahifasini lazy-load qilayotgan paytda kelishi mumkin.
  // So‘rovni mount bilan bog‘lamaymiz: komponent tayyor bo‘lgach aniq testni ochadi.
  useEffect(() => {
    if (!openRequest || handledOpenRequestRef.current === openRequest.requestId) return;
    handledOpenRequestRef.current = openRequest.requestId;
    goTest(openRequest.id, Boolean(openRequest.startConfig), openRequest.resumeState || null, onExitInitialTest, openRequest.startConfig || null);
    onOpenRequestHandled?.(openRequest.requestId);
    // goTest/nav callback render oralig‘ida yangilanadi; requestId bir marta bajarilishini ta’minlaydi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openRequest, onOpenRequestHandled]);

  /* Joriy holatni (qaysi test yoki soha ochiq, jonli xonadamizmi)
     sessionStorage'ga yozib boramiz. Agar bu test keyinchalik
     o'chirilgan bo'lsa, "active" topilmay qoladi va sahifa oddiy
     ro'yxatga qaytadi — xatolik chiqmaydi. */
  useEffect(() => {
    writePosition({ testlar: { openId: activeId, categoryId, live: liveSession } });
  }, [activeId, categoryId, liveOpen, liveSession]);

  useEffect(() => {
    if (initialCertificateId || new URLSearchParams(window.location.search).has('verifyCertificate')) pushNav(() => setCertificateOpen(false));
    // Deep link is captured once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const matchedCategories = q ? approvedCategories.filter((cat) => cat.name.toLowerCase().includes(q) && approved.some((t) => t.categoryId === cat.id)) : [];
  const matchedTests = q ? approved.filter((t) => t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q)) : [];
  const isSearching = q.length > 0;
  const noSearchResults = isSearching && matchedCategories.length === 0 && matchedTests.length === 0;

  useEffect(() => {
    if (onReadingChange) onReadingChange(!!active || (Boolean(initialOpenId) && (openingInitialTest || Boolean(activeId))) || ((Boolean(initialLiveCode) || Boolean(initialLiveSession)) && liveOpen));
    return () => { if (onReadingChange) onReadingChange(false); };
  }, [active, activeId, initialOpenId, initialLiveCode, initialLiveSession, liveOpen, onReadingChange, openingInitialTest]);

  if (certificateOpen) return <Suspense fallback={<SectionLoading label="Milliy sertifikat markazi yuklanmoqda…" />}><NationalCertificate tests={approved} session={session} profile={profile} isAdmin={isAdmin} initialVerifyId={initialCertificateId || new URLSearchParams(window.location.search).get('verifyCertificate') || ''} onBack={() => setCertificateOpen(false)} /></Suspense>;

  if (active && active.questions !== undefined) {
    const openNextTest = nextTest ? async () => {
      setActiveTestOverride(null);
      setActiveId(nextTest.id);
      setOpeningInitialTest(true);
      setOpenTestError(null);
      try {
        const result = loadTestForOpening ? await loadTestForOpening(nextTest.id) : null;
        if (result?.status === 'ok') {
          onClearPaused?.(active.id);
          setActiveTestOverride(result.test);
          setActiveResumeState(null);
          setSetupMode(false);
        } else {
          setOpenTestError(result?.status === 'missing' ? 'missing' : 'error');
        }
      } finally {
        setOpeningInitialTest(false);
      }
    } : undefined;
    return <QuizView key={active.id} test={active} initialProgress={activeResumeState} initialStartConfig={activeStartConfig} onPauseAttempt={onPauseAttempt} onClearPaused={onClearPaused} onRequireAccount={onRequireAccount} onRequireTestAccount={onRequireTestAccount} onExit={back} onNextTest={openNextTest} nextTest={nextTest} effectivePrefs={effectivePrefs} forceSetup={setupMode} onSavePrefs={onSavePrefs} onTestComplete={onTestComplete} onBadgeClaim={onBadgeClaim} badgeClaimBusy={badgeClaimBusy} badgeClaimError={badgeClaimError} session={session} />;
  }
  if (active && active.questions === undefined && !openTestError) return <SectionLoading label="Test yuklanmoqda…" compact />;

  // Mavzudan testga o'tishda ro'yxatni ko'rsatib yubormaymiz: tanlangan
  // test metadata/savollari kelguncha foydalanuvchi bevosita ochilish holatini ko'radi.
  if (openingInitialTest || activeId) {
    return (
      <div className="flex flex-col items-start gap-3 py-6" aria-live="polite">
        <button onClick={back} className="inline-flex items-center gap-1 text-[15px]" style={{ ...fontBody, color: C.inkSoft }}><ArrowLeft size={15} /> Ortga</button>
        {openTestError === 'missing' ? (
          <div role="status" className="w-full rounded-xl p-5" style={{ background: C.surface, border: `1px solid ${C.rule}` }}>
            <div className="font-semibold" style={{ ...fontDisplay, color: C.ink }}>Test mavjud emas</div>
            <p className="mt-1 text-sm" style={{ ...fontBody, color: C.inkSoft }}>Bu test o‘chirilgan yoki havolasi eskirgan.</p>
          </div>
        ) : openTestError === 'error' ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm" style={{ ...fontBody, color: C.red }}>
            <span>Testni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.</span>
            <button type="button" onClick={() => openTest(activeId, setupMode, activeResumeState, null, activeStartConfig, false)} className="rounded-sm px-3 py-1.5" style={{ color: C.white, background: C.cover }}>Qayta urinish</button>
          </div>
        ) : testsLoadError ? (
          <div className="flex flex-wrap items-center gap-3 text-sm" style={{ ...fontBody, color: C.red }}>
            <span>Testni yuklab bo‘lmadi.</span>
            <button type="button" onClick={onRetryTests} className="rounded-sm px-3 py-1.5" style={{ color: C.white, background: C.cover }}>Qayta urinish</button>
          </div>
        ) : (
          <SectionLoading label="Tanlangan test ochilmoqda…" compact />
        )}
      </div>
    );
  }

  if (liveOpen) return (
    <Suspense fallback={(initialLiveCode || initialLiveSession) ? <LiveEntryLoading /> : <SectionLoading label="Jonli test yuklanmoqda…" />}>
      <LiveQuizHub tests={viewable} testsLoading={testsLoading} testsLoadError={testsLoadError} onRetryTests={onRetryTests} session={session} onExit={() => { if (liveEntryDirect) { setLiveOpen(false); onExitInitialLive?.(); } else back(); }} onRequireAccount={onHostAccountRequired} initialCode={initialLiveCode} restoreSession={liveSession} onSessionChange={setLiveSession} ensureTestContent={ensureTestContent} />
    </Suspense>
  );

  if (teamBattleOpen) return (
    <Suspense fallback={<SectionLoading label="Jamoaviy test yuklanmoqda…" />}>
      <TeamBattleHub tests={viewable} testsLoading={testsLoading} testsLoadError={testsLoadError} onRetryTests={onRetryTests} categories={categories} ensureTestContent={ensureTestContent} onExit={back} session={session} initialShareToken={initialBattleToken} />
    </Suspense>
  );

  if (luckyWheelOpen) return <Suspense fallback={<SectionLoading label="Ismlar barabani yuklanmoqda…" />}><LuckyWheel onBack={back} tests={viewable} ensureTestContent={ensureTestContent} /></Suspense>;

  if (editing) {
    return (
      <div>
        <button
          onClick={back}
          className="inline-flex items-center gap-1 text-[15px] mb-5 focus-visible:outline focus-visible:outline-2"
          style={{ ...fontBody, color: C.inkSoft, outlineColor: C.gold }}
        >
          <ArrowLeft size={15} /> Ortga
        </button>
        <SectionHeading eyebrow="Tahrirlash" title={editing.title} />
        {editing.questions === undefined ? (
          <SectionLoading label="Test ma’lumotlari yuklanmoqda…" compact />
        ) : (
          <EditTestForm test={editing?.pendingEdit ? { ...editing, ...editing.pendingEdit } : editing} onSave={(data) => updateTest(editing.id, data, editing.title, editing)} onDone={back} />
        )}
      </div>
    );
  }

  if (!categoryId) {
    return (
      <div>
        <PinnedAddButton icon={ListChecks} label="Test tuzish" onClick={() => onGoToCommunity('testlar')} />
        <button
          onClick={goLive}
          className="w-full flex items-center gap-3 px-4 py-3 mb-2.5 rounded-2xl text-left transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2"
          style={{ background: C.liveTint, border: `1.5px solid ${C.live}`, outlineColor: C.liveSoft }}
        >
          <div className="relative flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center" style={{ background: C.live }}>
            <Users size={18} style={{ color: C.white }} />
            <span
              className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full live-pulse"
              style={{ background: '#e5484d', border: `2px solid ${C.paper}` }}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[15px]" style={{ ...fontBody, color: C.ink, fontWeight: 600 }}>Jonli test rejimi</span>
              <span
                className="px-1.5 py-0.5 rounded text-[10px] tracking-wider uppercase live-pulse"
                style={{ ...fontMono, background: C.live, color: C.white, fontWeight: 700 }}
              >
                Live
              </span>
            </div>
            <div className="text-xs mt-0.5" style={{ ...fontBody, color: C.inkSoft }}>Guruh boʻlib bir vaqtda ishlang</div>
          </div>
          <ChevronRight size={16} style={{ color: C.live, flexShrink: 0, marginLeft: 'auto' }} />
        </button>
        <button type="button" onClick={goCertificateCenter} className="group mb-3 flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors hover:shadow-sm focus-visible:outline focus-visible:outline-2" style={{ background: C.surface, borderColor: theme === 'dark' ? '#52645A' : '#D2DDD4', outlineColor: C.accent }}>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ color: theme === 'dark' ? '#A9C4AF' : '#476554', background: theme === 'dark' ? '#35453A' : '#E8EFE9' }}><FileCheck2 size={20} /></span>
          <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold" style={{ ...fontBody, color: C.ink }}>Milliy sertifikat mock testlari</span><span className="mt-0.5 block text-xs" style={{ ...fontBody, color: C.inkSoft }}>Fan bo‘yicha sinov, natija va sertifikat</span></span><ChevronRight className="transition-transform group-hover:translate-x-0.5" size={17} style={{ color: theme === 'dark' ? '#A8CBE0' : '#315A78' }} />
        </button>
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          <button
            onClick={goMatchingTest}
            className="flex items-center justify-center gap-1.5 min-w-0 min-h-11 px-2 py-2 rounded-xl text-[12px] leading-tight text-center focus-visible:outline focus-visible:outline-2"
            style={{ ...fontBody, color: C.math, background: C.mathTint, border: `1px solid ${C.mathSoft}`, outlineColor: C.mathSoft, fontWeight: 600 }}
          >
            <svg aria-hidden="true" viewBox="0 0 28 24" className="h-5 w-5 shrink-0">
              <path d="M6 4 C12 4 16 20 22 20" fill="none" stroke="#D4554B" strokeWidth="2" strokeLinecap="round" />
              <path d="M6 12 C12 12 16 4 22 4" fill="none" stroke="#4778C8" strokeWidth="2" strokeLinecap="round" />
              <path d="M6 20 C12 20 16 12 22 12" fill="none" stroke="#41956A" strokeWidth="2" strokeLinecap="round" />
              <circle cx="4" cy="4" r="3" fill="#D4554B" stroke="#FFF" strokeWidth="1.2" />
              <circle cx="4" cy="12" r="3" fill="#4778C8" stroke="#FFF" strokeWidth="1.2" />
              <circle cx="4" cy="20" r="3" fill="#41956A" stroke="#FFF" strokeWidth="1.2" />
              <circle cx="24" cy="4" r="3" fill="#4778C8" stroke="#FFF" strokeWidth="1.2" />
              <circle cx="24" cy="12" r="3" fill="#41956A" stroke="#FFF" strokeWidth="1.2" />
              <circle cx="24" cy="20" r="3" fill="#D4554B" stroke="#FFF" strokeWidth="1.2" />
            </svg> Moslik testi
          </button>
          <button
            onClick={goTeamBattle}
            className="flex items-center justify-center gap-0.5 min-w-0 min-h-11 px-2 py-2 rounded-xl border text-[10px] leading-tight text-center transition-colors hover:shadow-sm focus-visible:outline focus-visible:outline-2"
            style={{ ...fontBody, color: C.ink, background: C.surface, borderColor: theme === 'dark' ? '#52645A' : '#D2DDD4', outlineColor: C.accent, fontWeight: 600 }}
          >
            <svg aria-hidden="true" viewBox="0 0 36 22" className="h-5 w-8 shrink-0">
              <path d="M1.5 2h11v9.2c0 3.1-3.1 5.5-5.5 7.2-2.4-1.7-5.5-4.1-5.5-7.2z" fill="#3AA56B" stroke="#205D42" strokeWidth="1" strokeLinejoin="round" />
              <path d="M3 4h8" stroke="#A9DD83" strokeWidth="1.6" strokeLinecap="round" />
              <text x="7" y="11.2" textAnchor="middle" fontFamily="system-ui,sans-serif" fontSize="7" fontWeight="800" fill="#FFFDF3">A</text>
              <path d="M23.5 2h11v9.2c0 3.1-3.1 5.5-5.5 7.2-2.4-1.7-5.5-4.1-5.5-7.2z" fill="#D94F45" stroke="#91362F" strokeWidth="1" strokeLinejoin="round" />
              <path d="M25 4h8" stroke="#FFC15B" strokeWidth="1.6" strokeLinecap="round" />
              <text x="29" y="11.2" textAnchor="middle" fontFamily="system-ui,sans-serif" fontSize="7" fontWeight="800" fill="#FFFDF3">B</text>
              <circle cx="18" cy="10.5" r="5.4" fill="#F2C44E" stroke="#FFF9E9" strokeWidth="1.2" />
              <text x="18" y="12.1" textAnchor="middle" fontFamily="system-ui,sans-serif" fontSize="5.3" fontWeight="900" fill="#28352C">VS</text>
            </svg> Jamoaviy jang
          </button>
          <button
            onClick={goLuckyWheel}
            className="flex items-center justify-center gap-1.5 min-w-0 min-h-11 px-2 py-2 rounded-xl border text-[12px] leading-tight text-center transition-colors hover:shadow-sm focus-visible:outline focus-visible:outline-2"
             style={{ ...fontBody, color: C.ink, background: C.surface, borderColor: theme === 'dark' ? '#52645A' : '#D2DDD4', outlineColor: C.accent, fontWeight: 600 }}
          >
             <svg aria-hidden="true" viewBox="0 0 32 32" className="h-7 w-7 shrink-0 drop-shadow-sm">
              <path d="M16 17 L16 4 A13 13 0 0 1 27.26 10.5 Z" fill="#D94F45" stroke="#FFF9EC" strokeWidth="1.1" />
              <path d="M16 17 L27.26 10.5 A13 13 0 0 1 27.26 23.5 Z" fill="#416EC4" stroke="#FFF9EC" strokeWidth="1.1" />
              <path d="M16 17 L27.26 23.5 A13 13 0 0 1 16 30 Z" fill="#3F9862" stroke="#FFF9EC" strokeWidth="1.1" />
              <path d="M16 17 L16 30 A13 13 0 0 1 4.74 23.5 Z" fill="#E99A32" stroke="#FFF9EC" strokeWidth="1.1" />
              <path d="M16 17 L4.74 23.5 A13 13 0 0 1 4.74 10.5 Z" fill="#8055A8" stroke="#FFF9EC" strokeWidth="1.1" />
              <path d="M16 17 L4.74 10.5 A13 13 0 0 1 16 4 Z" fill="#269A98" stroke="#FFF9EC" strokeWidth="1.1" />
              <circle cx="16" cy="17" r="2.8" fill="#FFF9EC" stroke="#27352E" strokeWidth="1.2" />
              <path d="M12.2 4.8 16 1.5l3.8 3.3H17.6l-1.6 2.4-1.6-2.4z" fill="#27352E" stroke="#FFF9EC" strokeWidth=".7" strokeLinejoin="round" />
              <circle cx="16" cy="17" r="12.8" fill="none" stroke="#27352E" strokeWidth="1.2" />
            </svg> Omad charxpalagi
          </button>
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder="Test yoki soha nomi boʻyicha qidirish..." />
        <Suspense fallback={null}><ExamPrep /></Suspense>
        {testsLoading && !tests.length ? (
          <SectionLoading label="Testlar yuklanmoqda…" />
        ) : testsLoadError && !tests.length ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 py-6 text-sm" style={{ ...fontBody, color: C.red }}>
            <span>{testsLoadError}</span>
            <button type="button" onClick={onRetryTests} className="px-3 py-1.5 rounded-sm" style={{ color: C.white, background: C.cover }}>Qayta yuklash</button>
          </div>
        ) : isSearching ? (
          noSearchResults ? (
            <EmptyState text="Hech narsa topilmadi." cta="Boshqa soʻz bilan qidirib koʻring." />
          ) : (
            <div className="space-y-6">
              {matchedCategories.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wide mb-2" style={{ ...fontMono, color: C.inkSoft }}>Sohalar</div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {matchedCategories.map((cat) => {
                      const count = approved.filter((t) => t.categoryId === cat.id).length;
                      return (
                        <div
                          key={cat.id}
                          className="min-w-0 flex items-start justify-between gap-2 p-4 rounded-3xl cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md"
                          style={getBrowseCardStyle(theme, 'area')}
                          onClick={() => goCategory(cat.id)}
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-base truncate" style={{ ...fontBody, color: C.ink }}>{cat.name}</div>
                            <div className="mt-1 text-xs" style={{ ...fontBody, color: C.inkSoft }}>{count} ta test</div>
                            <AuthorLine authorId={cat.authorId} authorName={cat.author} className="text-xs mt-1" />
                          </div>
                          <ChevronRight size={16} style={{ color: C.gold, flexShrink: 0 }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {matchedTests.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wide mb-2" style={{ ...fontMono, color: C.inkSoft }}>Testlar</div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {matchedTests.map((t) => (
                      <div key={t.id} className="min-w-0 flex items-start justify-between gap-2 p-4 rounded-3xl" style={getBrowseCardStyle(theme, 'test')}>
                        <div className="min-w-0">
                          <div className="text-xs uppercase tracking-wide mb-0.5 truncate" style={{ ...fontMono, color: C.gold }}>
                            {categories.find((cat) => cat.id === t.categoryId)?.name || ''}
                          </div>
                          <div className="font-medium text-base truncate" style={{ ...fontBody, color: C.ink }}>{t.title}</div>
                          <div className="mt-2 inline-flex items-center gap-1.5 text-xs" style={{ ...fontBody, color: C.inkSoft }}><ListChecks size={13} style={{ color: theme === 'dark' ? '#D2AA8C' : '#8A553F' }} />{t.questionCount ?? t.questions?.length ?? 0} savol</div>
                        </div>
                        <button
                          onClick={() => goTest(t.id)}
                          className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-sm flex-shrink-0"
                          style={{ ...fontBody, color: C.white, background: C.cover }}
                        >
                          <Award size={13} /> Boshlash
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          <>
          <BrowseHeading icon={ListChecks} kind="test" eyebrow={`${approvedCategories.filter((cat) => approved.some((t) => t.categoryId === cat.id)).length} ta soha`} title="Testlar" />
          <CategoryGrid
            categories={approvedCategories.filter((cat) => approved.some((t) => t.categoryId === cat.id))}
            itemsByCategory={approved.reduce((acc, t) => { acc[t.categoryId] = (acc[t.categoryId] || 0) + 1; return acc; }, {})}
            itemLabel="test"
            onSelect={goCategory}
            renameCategory={renameCategory}
            deleteCategory={deleteCategory}
            onGoToCommunity={() => onGoToCommunity('testlar')}
            isAdmin={isAdmin}
            userId={session?.user?.id}
            shareParam="testCategory"
            onShareCategory={onShareToFollowers ? (cat) => onShareToFollowers('test_category', cat) : undefined}
          />
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={back}
        className="inline-flex items-center gap-1 text-[15px] mb-5 focus-visible:outline focus-visible:outline-2"
        style={{ ...fontBody, color: C.inkSoft, outlineColor: C.gold }}
      >
        <ArrowLeft size={15} /> Barcha sohalar
      </button>
      <SectionHeading eyebrow={`${inCategory.length} ta test`} title={activeCategory ? activeCategory.name : 'Testlar'} />
      <PinnedAddButton icon={ListChecks} label="Test tuzish" onClick={() => onGoToCommunity('testlar', activeCategory ? activeCategory.name : '')} />
      {testsLoading && !tests.length ? (
        <SectionLoading label="Testlar yuklanmoqda…" />
      ) : testsLoadError && !tests.length ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 py-6 text-sm" style={{ ...fontBody, color: C.red }}>
          <span>{testsLoadError}</span>
          <button type="button" onClick={onRetryTests} className="px-3 py-1.5 rounded-sm" style={{ color: C.white, background: C.cover }}>Qayta yuklash</button>
        </div>
      ) : inCategory.length === 0 ? (
        <EmptyState text="Bu sohada hozircha test qoʻshilmagan." cta="Quyidagi tugma orqali birinchi testni qoʻshing." />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {inCategory.map((t, i) => (
            <div key={t.id} className="min-w-0 flex items-start justify-between p-4 rounded-3xl transition-all hover:-translate-y-0.5 hover:shadow-md" style={getBrowseCardStyle(theme, 'test')}>
              <div className="flex items-start min-w-0">
                <EntryNumber icon={ListChecks} kind="test" />
                <div className="min-w-0">
                  <div className="font-medium text-base" style={{ ...fontBody, color: C.ink }}>{t.title}</div>
                  {t.description && <div className="text-[15px] mt-1 line-clamp-2" style={{ ...fontBody, color: C.inkSoft }}>{t.description}</div>}
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs" style={{ ...fontBody, color: C.inkSoft }}><ListChecks size={13} style={{ color: theme === 'dark' ? '#D2AA8C' : '#8A553F' }} />{t.questionCount ?? t.questions?.length ?? 0} savol</div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                <ItemMenu actions={[
                  { label: 'Sozlamalar', icon: Settings, onClick: () => goTest(t.id, true) },
                  { label: 'Ulashish', icon: Share2, onClick: () => shareItem(buildShareUrl({ test: t.id }), t.title) },
                  ...(isAdmin ? [
                    { label: 'Tahrirlash', icon: Pencil, onClick: () => goEdit(t.id) },
                    { label: 'Oʻchirish', icon: Trash2, danger: true, onClick: () => deleteTest(t.id, t.title) },
                  ] : []),
                ]} />
                <button
                  onClick={() => goTest(t.id)}
                  className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-sm"
                  style={{ ...fontBody, color: C.white, background: C.cover }}
                >
                  <Award size={13} /> Boshlash
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      
    </div>
  );
}
import { EditTestForm } from './DeferredTestForms.jsx';
