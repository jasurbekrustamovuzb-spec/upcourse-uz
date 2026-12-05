import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, useContext, useMemo, lazy, Suspense } from 'react';
import {
  BookOpen, ListChecks, MessageCircle, Info, Plus, X, Check,
  ChevronRight, ArrowLeft, Trash2, Award, Loader2,
  Paperclip, RotateCcw, MoreVertical, Pencil, CheckCircle2, Users, Search,
  Sun, Moon, LogIn, LogOut, UserCircle2, ShieldCheck, Lock, Clock3, Home, Settings, Share2,
  Trophy, Medal, Coins, ShoppingBag, Tag, Image as ImageIcon, Calculator, FileText, Compass, Maximize2, Zap, Gift, Star, Gem, Crown, Repeat2
} from 'lucide-react';
import { supabase, signInWithGoogle, switchGoogleAccount, signOut as sbSignOut } from './supabaseClient';

const PausedTestsPanel = lazy(() => import('./PausedTestsPanel.jsx'));

/* ------------------------------------------------------------------ */
/*  Admin panel faqat "Admin panel" boʻlimiga kirilganda yuklanadi     */
/*  (React.lazy) — bu boshlang'ich yuklanish hajmini kamaytiradi.      */
/* ------------------------------------------------------------------ */
const AdminPanelView = lazy(() => import('./AdminPanel.jsx'));
export const LiveQuizHub = lazy(() => import('./LiveQuiz.jsx'));
const MatchingTestForm = lazy(() => import('./MatchingTestForm.jsx'));
const MatchingTestInteraction = lazy(() => import('./MatchingTestInteraction.jsx'));
export const TeamBattleHub = lazy(() => import('./TeamBattle.jsx'));
const DailyArenaView = lazy(() => import('./DailyArena.jsx'));
const GlobalSearchView = lazy(() => import('./GlobalSearch.jsx'));
export const ProfileFollowView = lazy(() => import('./ProfileFollow.jsx'));
const DeferredSharedResourcesPanel = lazy(() => import('./DeferredSharedResources.jsx').then((module) => ({ default: module.SharedResourcesPanel })));
const CommunityChatView = lazy(() => import('./CommunityChat.jsx'));
export const PublicCollectionsView = lazy(() => import('./PublicCollections.jsx'));
const CourseLinkedTestsView = lazy(() => import('./CourseLinkedTests.jsx'));
const CoursePlatform = lazy(() => import('./CoursePlatform.jsx'));
const LearningTasksModal = lazy(() => import('./LearningTasks.jsx'));
const DeferredTestsView = lazy(() => import('./DeferredTestsView.jsx').then((module) => ({ default: module.TestsView })));
const DeferredCourseBody = lazy(() => import('./DeferredCourseContent.jsx').then((module) => ({ default: module.CourseBody })));
const DeferredProfileView = lazy(() => import('./DeferredProfileViews.jsx').then((module) => ({ default: module.ProfileView })));
const DeferredPublicProfileView = lazy(() => import('./DeferredProfileViews.jsx').then((module) => ({ default: module.PublicProfileView })));
const DeferredGiftModal = lazy(() => import('./DeferredProfileViews.jsx').then((module) => ({ default: module.GiftModal })));

// A shared live-room link has a narrow first screen (join by code). Warm its
// two route chunks together so it does not wait for TestsView, then LiveQuiz.
const isLiveRoomEntry = (() => {
  try { return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('live'); }
  catch { return false; }
})();
if (isLiveRoomEntry) {
  void import('./DeferredTestsView.jsx').catch(() => {});
  void import('./LiveQuiz.jsx').catch(() => {});
}

// A direct shared-test URL should render its test without waiting for the
// full catalog. Warm only the lazy test-view chunk on that route.
const isSharedTestEntry = (() => {
  try { return typeof window !== 'undefined' && Boolean(new URLSearchParams(window.location.search).get('test')); }
  catch { return false; }
})();
if (isSharedTestEntry) void import('./DeferredTestsView.jsx').catch(() => {});

function LiveEntryLoading() {
  return (
    <div role="status" aria-live="polite" style={{ minHeight: '65vh', display: 'grid', placeItems: 'center', padding: '24px 12px' }}>
      <div style={{ width: 'min(100%, 380px)', padding: '28px 24px', borderRadius: 22, textAlign: 'center', background: '#FBFAF3', border: '1px solid #B7C4AE', boxShadow: '0 16px 44px rgba(31,61,43,.08)' }}>
        <div style={{ width: 48, height: 48, margin: '0 auto 14px', borderRadius: 16, display: 'grid', placeItems: 'center', color: '#1F3D2B', background: '#DCC28F', fontSize: 23 }} aria-hidden="true">◉</div>
        <div style={{ font: "700 20px Georgia, 'Times New Roman', serif", color: '#1F3D2B' }}>Jonli testga ulanish</div>
        <div style={{ marginTop: 8, color: '#5C6152', font: '14px/1.5 system-ui, sans-serif' }}>Xona tayyorlanmoqda. Bir oz kuting.</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Shriftlarni erta va bloklamaydigan holda yuklash.                  */
/*  Bu kod modul yuklanishi bilanoq (React render boshlanishidan       */
/*  oldin) ishga tushadi va shrift so'rovini fon rejimida boshlaydi —  */
/*  sahifa render qilinishini kutib turmaydi, "Yuklanmoqda" jarayonini */
/*  tezlashtiradi.                                                     */
/* ------------------------------------------------------------------ */
// Tizim shriftlari ishlatiladi — tashqi shrift so‘rovi va yuklanishdagi kutish yo‘q.

/* ------------------------------------------------------------------ */
/*  Design tokens — "ledger book" system                              */
/*  C obyekti mutatsiya qilinadi (theme almashganda) — shu sababli    */
/*  butun ilova bo'ylab bitta manba orqali kunduzgi/tungi rejim       */
/*  qo'llaniladi.                                                     */
/* ------------------------------------------------------------------ */
const LIGHT_PALETTE = {
  cover: '#1F3D2B',
  coverDeep: '#153020',
  coverLine: 'rgba(184,134,59,0.42)',
  paper: '#F0EDE0',
  paperSoft: '#F7F5EA',
  rule: '#C7C5B2',
  red: '#A8433A',
  gold: '#A97931',
  goldSoft: '#DCC28F',
  ink: '#222A24',
  inkSoft: '#5C6152',
  white: '#FBFAF3',
  surface: '#FBFAF3',
  successTint: 'rgba(49,91,62,0.10)',
  dangerTint: 'rgba(168,67,58,0.10)',
  selectedTint: 'rgba(184,134,59,0.08)',
  dangerBannerTint: 'rgba(168,67,58,0.08)',
  accent: '#42627A',
  live: '#C9622A',
  liveSoft: '#E8A874',
  liveDeep: '#7A3A16',
  liveTint: 'rgba(201,98,42,0.10)',
  silver: '#8B8F86',
  bronze: '#A9713F',
  math: '#2C5F7C',
  mathSoft: '#5C90AC',
  mathDeep: '#173544',
  mathTint: 'rgba(44,95,124,0.08)',
};

const DARK_PALETTE = {
  cover: '#234B35',
  coverDeep: '#173624',
  coverLine: 'rgba(184,194,160,0.30)',
  paper: '#171E19',
  paperSoft: '#202922',
  rule: '#526256',
  red: '#E08A7D',
  gold: '#D1AE6C',
  goldSoft: '#D8C08D',
  ink: '#E8EDE8',
  inkSoft: '#BAC6BC',
  white: '#F0F4F0',
  surface: '#252F28',
  successTint: 'rgba(94,168,118,0.17)',
  dangerTint: 'rgba(224,138,125,0.17)',
  selectedTint: 'rgba(212,172,110,0.13)',
  dangerBannerTint: 'rgba(224,138,125,0.12)',
  accent: '#91B9D0',
  live: '#E8965A',
  liveSoft: '#F0B888',
  liveDeep: '#3D2411',
  liveTint: 'rgba(232,150,90,0.18)',
  silver: '#AEB3A8',
  bronze: '#C89566',
  math: '#6FA8CC',
  mathSoft: '#9CC5E0',
  mathDeep: '#12222C',
  mathTint: 'rgba(111,168,204,0.13)',
};

export const C = { ...LIGHT_PALETTE };

// Catalog API is still loading, show one tiny built-in recommendation so
// the homepage has useful content immediately. Once the public catalog
// arrives, CoursesView replaces this fallback with the current course row.
const FEATURED_COURSE_FALLBACK = {
  id: 'mtfm92fnml9sf',
  title: '1. "To Be" feʼli nima va qanday qoʻllanilishi',
  category: 'Ingliz tili grammatikasi',
};

function BrandMark({ size = 28 }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'inline-grid',
        placeItems: 'center',
        position: 'relative',
        border: `2px solid ${C.goldSoft}`,
        borderRadius: `${Math.round(size * 0.28)}px ${Math.round(size * 0.28)}px ${Math.round(size * 0.34)}px ${Math.round(size * 0.34)}px`,
        color: C.goldSoft,
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: Math.round(size * 0.68),
        fontWeight: 700,
        lineHeight: 1,
        paddingBottom: Math.round(size * 0.09),
      }}
    >
      U
      <span
        style={{
          position: 'absolute',
          bottom: Math.max(3, Math.round(size * 0.15)),
          left: '25%',
          right: '25%',
          height: 1.5,
          borderRadius: 2,
          background: C.goldSoft,
        }}
      />
    </span>
  );
}

export const fontDisplay = { fontFamily: "Georgia, 'Times New Roman', serif" };
export const fontBody = { fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };
export const fontMono = { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" };

const SectionLoadingContext = React.createContext(null);
let sectionLoadingSequence = 0;

function SectionLoadingProvider({ children }) {
  const [activeId, setActiveId] = useState(null);
  const queue = useRef([]);
  const register = useCallback((id) => {
    if (!queue.current.includes(id)) queue.current.push(id);
    setActiveId(queue.current[0] || null);
    return () => {
      queue.current = queue.current.filter((queuedId) => queuedId !== id);
      setActiveId(queue.current[0] || null);
    };
  }, []);
  const value = useMemo(() => ({ activeId, register }), [activeId, register]);
  return <SectionLoadingContext.Provider value={value}>{children}</SectionLoadingContext.Provider>;
}

export function SectionLoading() {
  const registry = useContext(SectionLoadingContext);
  const register = registry?.register;
  const id = useRef(null);
  if (id.current === null) id.current = ++sectionLoadingSequence;
  useEffect(() => register?.(id.current), [register]);
  if (registry && registry.activeId !== id.current) return null;
  return (
    <div role="status" aria-live="polite" aria-label="Yuklanmoqda" className="flex min-h-[72px] w-full items-center justify-center gap-2 py-5" style={{ ...fontBody, color: C.inkSoft }}>
      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
      <span className="text-[13px]">Yuklanmoqda</span>
    </div>
  );
}

export function GoogleBrandMark() {
  return (
    <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full border" style={{ borderColor: C.rule, background: C.white }}>
      <svg viewBox="0 0 48 48" className="h-[17px] w-[17px]" focusable="false">
        <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2l6.6 5.1c3.9-3.6 6.1-8.9 6.1-15z" />
        <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4l-6.8 5.2A20 20 0 0 0 24 44z" />
        <path fill="#FBBC05" d="M12.6 27.5a12 12 0 0 1 0-7l-6.8-5.2a20 20 0 0 0 0 17.4z" />
        <path fill="#EA4335" d="M24 12c3 0 5.7 1 7.8 3l5.8-5.8A19.5 19.5 0 0 0 24 4 20 20 0 0 0 5.8 15.3l6.8 5.2C14.2 15.6 18.7 12 24 12z" />
      </svg>
    </span>
  );
}

function TestAccountPrompt({ loading, busy, error, onSignIn, onBrowse, modal = false }) {
  const card = (
    <section className="w-full max-w-md rounded-2xl p-5 sm:p-6" style={{ background: C.surface, border: `1px solid ${C.rule}`, boxShadow: '0 18px 50px rgba(15,27,18,.18)' }} aria-labelledby="test-account-title">
      <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl" style={{ color: C.cover, background: C.goldSoft }}><ShieldCheck size={25} /></div>
      <h2 id="test-account-title" className="text-center text-2xl" style={{ ...fontDisplay, color: C.ink, fontWeight: 700 }}>Test ishlash uchun akkauntga kiring</h2>
      <p className="mx-auto mt-2 max-w-sm text-center text-sm leading-6" style={{ ...fontBody, color: C.inkSoft }}>Ommaviy va maxfiy testlarni ishlash, natijalarni saqlash uchun akkaunt kerak. Birinchi marta kirsangiz, Google akkauntingiz UpCourse profiliga ulanadi.</p>
      <button type="button" disabled={loading || busy} onClick={onSignIn} className="mt-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border px-4 text-sm font-semibold transition-colors disabled:cursor-wait disabled:opacity-60" style={{ ...fontBody, color: C.ink, background: C.white, borderColor: C.rule }}>
        {loading || busy ? <Loader2 size={18} className="animate-spin" /> : <GoogleBrandMark />}
        {loading ? 'Akkaunt tekshirilmoqda…' : busy ? 'Google ochilmoqda…' : 'Google orqali davom etish'}
      </button>
      {error && <p role="alert" className="mt-3 text-center text-sm" style={{ ...fontBody, color: C.red }}>{error}</p>}
      {onBrowse && <button type="button" onClick={onBrowse} className="mt-4 w-full rounded-lg py-2 text-sm font-medium" style={{ ...fontBody, color: C.inkSoft }}>Testlar ro‘yxatiga qaytish</button>}
      <a href="/privacy-policy.html" className="mt-3 inline-block text-xs underline underline-offset-2" style={{ ...fontBody, color: C.inkSoft }}>Maxfiylik siyosati</a>
    </section>
  );
  if (!modal) return <div className="grid min-h-[55vh] place-items-center px-3 py-8">{card}</div>;
  return <div className="fixed inset-0 z-[150] grid place-items-center bg-black/55 p-3 sm:p-5" role="presentation">{card}</div>;
}

function CourseContentLoadError({ onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
      <span className="text-sm" style={{ ...fontBody, color: C.inkSoft }}>Mavzuni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-10 items-center gap-2 rounded-sm px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2"
        style={{ ...fontBody, color: C.white, background: C.cover, outlineColor: C.gold }}
      >
        <RotateCcw size={15} /> Qayta urinish
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Seed content — shown the first time the shared ledger is empty    */
/* ------------------------------------------------------------------ */
const SEED_CATEGORIES = [
  { id: 'cat1', name: 'Iqtisodiyot nazariyasi' },
];

const SEED_COURSES = [
  {
    id: 'c1',
    categoryId: 'cat1',
    title: 'Talab va taklif qonuni',
    summary: 'Bozor narxlari qanday shakllanishini tushuntiruvchi asosiy qonuniyat.',
    content:
      'Talab — bu isteʼmolchilarning maʼlum narxda maʼlum tovarni sotib olishga tayyor va qodir boʻlgan miqdori. Narx pasaysa, talab odatda ortadi; narx oshsa, talab kamayadi. Bu bogʻliqlik "talab qonuni" deb ataladi va grafikda pastga qarab tushuvchi egri chiziq bilan ifodalanadi.\n\nTaklif esa — ishlab chiqaruvchilarning maʼlum narxda sotishga tayyor boʻlgan tovar miqdori. Narx oshganda ishlab chiqaruvchilar koʻproq mahsulot taklif qilishga qiziqadi, shuning uchun taklif egri chizigʻi yuqoriga qarab koʻtariladi.\n\nBozor muvozanati talab va taklif egri chiziqlari kesishgan nuqtada yuzaga keladi — bu yerda muvozanat narxi va muvozanat miqdori aniqlanadi. Agar narx muvozanatdan yuqori boʻlsa, ortiqcha taklif yuzaga keladi; past boʻlsa, tanqislik paydo boʻladi.\n\nTalab va taklifga taʼsir qiluvchi omillar: isteʼmolchi daromadi, aholi soni, didlar, oʻrinbosar va toʻldiruvchi tovarlar narxi, ishlab chiqarish xarajatlari, texnologiya, kutilmalar va davlat siyosati.',
  },
  {
    id: 'c2',
    categoryId: 'cat1',
    title: 'YAIM: Yalpi ichki mahsulot nima va qanday hisoblanadi',
    summary: 'Mamlakat iqtisodiy faoliyatini oʻlchashning asosiy koʻrsatkichi.',
    content:
      'Yalpi ichki mahsulot (YAIM) — maʼlum davr ichida mamlakat ichida ishlab chiqarilgan barcha yakuniy tovar va xizmatlarning bozor qiymati. YAIM iqtisodiyot hajmini va uning oʻsish suʼratini baholashda asosiy koʻrsatkich hisoblanadi.\n\nYAIM uchta usulda hisoblanishi mumkin: 1) Xarajatlar usuli — isteʼmol, investitsiya, davlat xarajatlari va sof eksport yigʻindisi; 2) Daromadlar usuli — ish haqi, foyda, renta va foizlar yigʻindisi; 3) Ishlab chiqarish usuli — har bir tarmoqda yaratilgan qoʻshilgan qiymatlar yigʻindisi.\n\nNominal YAIM joriy narxlarda hisoblanadi, real YAIM esa narxlar oʻzgarishi taʼsirini hisobga olgan holda bazaviy yil narxlarida hisoblanadi. Real YAIM iqtisodiy oʻsishni solishtirish uchun koʻproq foydalidir.\n\nYAIM aholi jon boshiga boʻlinganda, mamlakatlar turmush darajasini taxminiy solishtirish imkonini beradi, biroq daromad taqsimotidagi notenglikni koʻrsatmaydi.',
  },
  {
    id: 'c3',
    categoryId: 'cat1',
    title: 'Inflyatsiya: turlari va sabablari',
    summary: 'Narxlar umumiy darajasining oshishi va uni keltirib chiqaruvchi omillar.',
    content:
      'Inflyatsiya — iqtisodiyotdagi tovar va xizmatlar narxlari umumiy darajasining vaqt oʻtishi bilan barqaror oshib borishi boʻlib, natijada pulning sotib olish qobiliyati pasayadi. Inflyatsiya darajasi odatda isteʼmol narxlari indeksi (CPI) orqali oʻlchanadi.\n\nInflyatsiyaning ikki asosiy turi mavjud: talab tortishi inflyatsiyasi — jami talab jami taklifdan tezroq oʻsganda yuzaga keladi; va xarajat turtkisi inflyatsiyasi — ishlab chiqarish xarajatlari oshishi natijasida narxlar koʻtarilganda kuzatiladi.\n\nMoʻʼtadil inflyatsiya iqtisodiyot uchun odatiy hisoblanadi, biroq giperinflyatsiya pulga boʻlgan ishonchni yoʻqotadi va iqtisodiy beqarorlikka olib keladi. Aksincha, deflyatsiya ham isteʼmol va investitsiyalarni kechiktirib, iqtisodiyotga salbiy taʼsir koʻrsatishi mumkin.\n\nMarkaziy banklar odatda pul-kredit siyosati orqali inflyatsiyani nazorat qilishga harakat qiladi.',
  },
];

const SEED_TESTS = [
  {
    id: 't1',
    categoryId: 'cat1',
    title: 'Talab va taklif — bilim testi',
    description: 'Talab va taklif qonuni boʻyicha asosiy tushunchalarni tekshiring.',
    questions: [
      { id: 'q1', text: 'Narx oshganda, talab qonuniga koʻra nima yuz beradi?', options: ['Talab miqdori ortadi', 'Talab miqdori kamayadi', 'Talab oʻzgarmaydi', 'Taklif kamayadi'], correct: 1 },
      { id: 'q2', text: 'Bozor muvozanati qachon yuzaga keladi?', options: ['Talab taklifdan koʻp boʻlganda', 'Taklif talabdan koʻp boʻlganda', 'Talab va taklif egri chiziqlari kesishganda', 'Davlat narxni belgilaganda'], correct: 2 },
      { id: 'q3', text: 'Narx muvozanat darajasidan yuqori boʻlsa, bozorda nima kuzatiladi?', options: ['Tanqislik', 'Ortiqcha taklif', 'Muvozanat saqlanadi', 'Talab ortadi'], correct: 1 },
      { id: 'q4', text: 'Quyidagilardan qaysi biri taklifga taʼsir qiluvchi omil emas?', options: ['Ishlab chiqarish texnologiyasi', 'Xomashyo narxi', 'Isteʼmolchining sevimli rangi', 'Soliqlar'], correct: 2 },
      { id: 'q5', text: 'Taklif egri chizigʻi odatda qanday koʻrinishga ega?', options: ['Pastga qarab tushuvchi', 'Yuqoriga qarab koʻtariluvchi', 'Gorizontal', 'Vertikal'], correct: 1 },
    ],
  },
];

const SEED_NEWS = [
  { id: 'n1', title: '"UpCourse Uz"ga xush kelibsiz', date: '2026-08-16', content: 'Ushbu platforma iqtisodiyotni oʻrganuvchilar uchun ochiq va bepul manba sifatida yaratildi. Kurslar boʻlimida mavzularni oʻqing, Testlar boʻlimida bilimingizni sinab koʻring. Roʻyxatdan oʻtish shart emas — barcha material hammaga ochiq.' },
  { id: 'n2', title: 'Yangi mavzu va testlar muntazam qoʻshib boriladi', date: '2026-08-16', content: 'Platforma tarkibi vaqt oʻtishi bilan kengaytiriladi: yangi mavzular, testlar va yangiliklar muntazam ravishda qoʻshib boriladi. Yangilanishlarni kuzatib boring.' },
];

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* --- Ulashish havolalari (kurs/test/profil/jonli xona) --- */
export function buildShareUrl(params) {
  try {
    const url = new URL(window.location.origin + window.location.pathname);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    return url.toString();
  } catch (e) {
    return '';
  }
}
/* Sahifa ochilgandayoq URL'dagi ?course=/?test=/?live=/?u= parametrlarini o'qiydi.
   Faqat bir marta, ilova ilk yuklanganda chaqiriladi. */
function parseDeepLink() {
  try {
    const p = new URLSearchParams(window.location.search);
    if (p.get('verifyCertificate')) return { type: 'certificate', value: p.get('verifyCertificate') };
    if (p.get('course')) return { type: 'course', value: p.get('course') };
    if (p.get('test')) return { type: 'test', value: p.get('test') };
    if (p.get('courseCategory')) return { type: 'courseCategory', value: p.get('courseCategory') };
    if (p.get('testCategory')) return { type: 'testCategory', value: p.get('testCategory') };
    if (p.get('live')) return { type: 'live', value: p.get('live').toUpperCase() };
    if (p.get('battle')) return { type: 'battle', value: p.get('battle') };
    if (p.get('teamBattle') === '1') return { type: 'teamBattle' };
    if (p.get('u')) return { type: 'profile', value: p.get('u') };
    if (p.get('chatInvite')) return { type: 'chatInvite', value: p.get('chatInvite') };
    try {
      const pendingInvite = sessionStorage.getItem('upcourse-pending-chat-invite');
      if (pendingInvite) { sessionStorage.removeItem('upcourse-pending-chat-invite'); return { type: 'chatInvite', value: pendingInvite }; }
    } catch (e) { /* taklif bo‘lmasa oddiy kirish */ }
  } catch (e) { /* URL o'qib bo'lmasa, oddiy holatda ochiladi */ }
  return null;
}

const PENDING_TEST_AUTH_KEY = 'upcourse-pending-test-auth';
function readPendingTestAuthIntent() {
  try {
    const value = JSON.parse(sessionStorage.getItem(PENDING_TEST_AUTH_KEY) || 'null');
    return value && typeof value.testId === 'string' && value.testId
      ? { testId: value.testId, action: value.action === 'start' ? 'start' : 'open', ...(value.startConfig && typeof value.startConfig === 'object' ? { startConfig: value.startConfig } : {}) }
      : null;
  } catch { return null; }
}

/* ------------------------------------------------------------------ */
/*  "Qayerda edim?" — sahifa yangilanganda (refresh) foydalanuvchini    */
/*  Bosh sahifaga emas, oxirgi turgan joyiga qaytarish uchun.           */
/*                                                                      */
/*  sessionStorage ishlatiladi: refreshda davom etadi, tab muddati       */
/*  tugagach eski jarayon tiklanmaydi. Live sessiya 24 soatdan keyin    */
/*  eskirgan hisoblanadi; oldingi localStorage nusxalari o'chadi.       */
/*  Hech qanday tarmoq so'rovi yubormaydi, shuning uchun yuklanish      */
/*  jarayoniga umuman ta'sir qilmaydi.                                  */
const POSITION_KEY = 'upcourse_last_position';

function readPosition() {
  try {
    const raw = sessionStorage.getItem(POSITION_KEY);
    const position = raw ? JSON.parse(raw) : {};
    // Oldingi build live sessiyani localStorage'da saqlagan; u keyinroq
    // kutilmaganda qaytib kelmasin. Yangi sessiya faqat shu tabda tiklanadi.
    localStorage.removeItem('upcourse_live_session');
    const live = position?.testlar?.live;
    const age = live?.savedAt ? Date.now() - Number(live.savedAt) : Infinity;
    if (live?.code && age >= 0 && age < 24 * 60 * 60 * 1000) return position;
    if (live) {
      const next = { ...position, testlar: { ...(position.testlar || {}) } };
      delete next.testlar.live;
      sessionStorage.setItem(POSITION_KEY, JSON.stringify(next));
      return next;
    }
    return position;
  } catch (e) {
    return {};
  }
}

/* Faqat berilgan kalitlarni yangilaydi, qolganlariga tegmaydi — shu
   tufayli turli bo'limlar (Kurslar, Testlar, Admin panel) bir-birining
   saqlagan holatini o'chirib qo'ymaydi. */
export function writePosition(patch) {
  try {
    const current = readPosition();
    const safePatch = { ...patch };
    if (Object.prototype.hasOwnProperty.call(patch.testlar || {}, 'live') && patch.testlar.live?.code) {
      safePatch.testlar = { ...patch.testlar, live: { ...patch.testlar.live, savedAt: Date.now() } };
    }
    const next = { ...current, ...safePatch };
    sessionStorage.setItem(POSITION_KEY, JSON.stringify(next));
    if (Object.prototype.hasOwnProperty.call(patch.testlar || {}, 'live')) localStorage.removeItem('upcourse_live_session');
  } catch (e) { /* xotira yo'q yoki to'lgan bo'lsa e'tiborsiz qoldiriladi */ }
}

export function formatDate(iso) {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}.${mm}.${d.getFullYear()}`;
  } catch (e) {
    return iso;
  }
}

/* ------------------------------------------------------------------ */
/*  Supabase connection                                                */
/*                                                                      */
/*  1. Create a free project at https://supabase.com                   */
/*  2. Open the SQL Editor and run the supabase-setup.sql file         */
/*  3. Project Settings → API → copy "Project URL" and "anon public"   */
/*     key, and paste them below.                                      */
/*                                                                      */
/*  NOTE: this talks to Supabase over plain network requests (fetch),  */
/*  which the Claude.ai artifact preview does not allow to reach       */
/*  outside domains — so this tab will show a setup message until the  */
/*  file is deployed to real hosting (Vercel, Netlify, etc.).          */
/* ------------------------------------------------------------------ */
const SUPABASE_URL = 'https://cuubcnnzjlmvcbgnctvb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN1dWJjbm56amxtdmNiZ25jdHZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4NjkzMTAsImV4cCI6MjEwMjQ0NTMxMH0.x-b1KKEtjh928Ae2LXoyYPNK5Ov1rE5tv8nUJk-4Kn0';

function isSupabaseConfigured() {
  return (
    SUPABASE_URL && !SUPABASE_URL.includes('YOUR-PROJECT') &&
    SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.includes('YOUR-ANON')
  );
}

/* Har bir so'rovga joriy foydalanuvchining login tokenini (bo'lsa) yoki
   aks holda umumiy "anon" kalitni qo'shadi. Supabase'dagi RLS (Row Level
   Security) qoidalari aynan shu token orqali "bu odam kim, admin yoki
   yo'q, o'ziniki qaysi qatorlar" ekanini biladi. */
/* Qurilma soati bilan Supabase server soati orasidagi farqni kuzatib
   boradi. Har bir HTTP javobida server "Date" sarlavhasini yuboradi —
   shundan foydalanib, "agar bu qurilma soati X soniya noto'g'ri
   bo'lsa ham, haqiqiy (server) vaqt shu" deb hisoblashimiz mumkin.
   Jonli test taymeri shu tuzatilgan vaqtdan foydalanadi — shu bilan
   barcha qurilmalar (soati notoʻgʻri sozlanganlari ham) bitta xil
   "haqiqiy" vaqtni koʻradi. */
let serverClockOffsetMs = 0;
export function estimatedServerNow() {
  return Date.now() + serverClockOffsetMs;
}

/* Ilgari har bir sbRequest() chaqirig'i supabase.auth.getSession()ni
   qayta-qayta so'rar edi. Supabase kutubxonasi ichki tarzda bu
   chaqiruvlarni bitta "qulf" (lock) orqali navbatga qo'yadi — natijada
   bir vaqtning o'zida yuborilgan bir nechta so'rov (masalan turli
   mualliflarning profil/nishonini yuklashda) parallel emas, ketma-ket
   ~500ms-1s kechikish bilan bajarilardi (sahifa ochilishini sekinlashtirib
   yuborardi). Endi token faqat BIR MARTA — ilova ochilganda — so'raladi
   va xotirada saqlanadi; onAuthStateChange orqali kirish holati
   o'zgarganda kesh darhol yangilanadi. Shu bilan barcha so'rovlar
   haqiqatan parallel yuborila oladi. */
let cachedAccessToken; // undefined = hali aniqlanmagan, null = kirish qilinmagan
let sessionReadyPromise = null;
function setCachedAccessToken(token) {
  cachedAccessToken = token || null;
}
async function getAccessToken() {
  if (cachedAccessToken !== undefined) return cachedAccessToken;
  // Guests can use the anon key immediately. Do not wait for Supabase auth
  // initialization before starting public profile lookups on the home page.
  let hasStoredSession = true;
  try {
    const isOAuthCallback = window.location.hash.includes('access_token') || window.location.search.includes('code=');
    if (!isOAuthCallback) hasStoredSession = !!localStorage.getItem('sb-cuubcnnzjlmvcbgnctvb-auth-token');
  } catch { /* If storage is unavailable, keep the regular SDK flow. */ }
  if (!hasStoredSession) {
    cachedAccessToken = null;
    return null;
  }
  if (!sessionReadyPromise) {
    sessionReadyPromise = supabase.auth.getSession()
      .then(({ data }) => { cachedAccessToken = data?.session?.access_token || null; return cachedAccessToken; })
      .catch(() => { cachedAccessToken = null; return null; });
  }
  return sessionReadyPromise;
}

async function sbRequest(path, options = {}) {
  function doFetch(token) {
    return fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...options,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  }

  const token = (await getAccessToken()) || SUPABASE_ANON_KEY;
  let res = await doFetch(token);

  /* Nozik holat: sahifa endigina ochilganda, keshlangan token hali
     server tomonidan yangilanish jarayonida bo'lishi mumkin — shu payt
     u eskirgan/yaroqsiz bo'lsa, Supabase butun so'rovni 401 bilan rad
     etadi, hatto so'ralayotgan ma'lumot (masalan tasdiqlangan
     kurslar/testlar) hammaga ochiq bo'lsa ham. Bunday holatda — FAQAT
     401 uchun — so'rovni token keshini chetlab o'tib, toʻgʻridan-toʻgʻri
     ommaviy kalit bilan bir marta qayta yuboramiz. Agar resurs
     haqiqatan ham kirish talab qilsa (masalan shaxsiy ma'lumot), bu
     qayta urinish ham 401/403 bilan tugaydi va xato baribir to'g'ri
     ko'rsatiladi — bu faqat "yolg'on signal" holatlarini qutqaradi,
     haqiqiy ruxsat xatolarini yashirmaydi. Token keshlash mexanizmining
     o'ziga tegilmagan, faqat ustiga qo'shilgan zaxira qatlam. */
  if (res.status === 401 && token !== SUPABASE_ANON_KEY) {
    res = await doFetch(SUPABASE_ANON_KEY);
  }

  try {
    const serverDate = res.headers.get('date');
    if (serverDate) {
      const serverMs = new Date(serverDate).getTime();
      if (!Number.isNaN(serverMs)) serverClockOffsetMs = serverMs - Date.now();
    }
  } catch (e) { /* soat farqini o'lchay olmasak, oldingi qiymat qoladi */ }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Supabase ${options.method || 'GET'} ${path} — ${res.status}: ${text}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const sbSelect = (table, filter, orderColumn = 'created_at', options = {}) => sbRequest(`${table}?select=*&order=${orderColumn}.asc${filter ? `&${filter}` : ''}`, options);

/* Profil ochilgandagina muallifning yengil roʻyxatini yuklaydi.
   Bosh sahifa soʻrovlari va katta content/questions ustunlariga taʼsir qilmaydi. */
async function sbSelectContentRevisions(kind, ownerId) {
  if (!ownerId || !['courses', 'tests'].includes(kind)) return [];
  const table = kind === 'courses' ? 'course_revisions' : 'test_revisions';
  try {
    return await sbRequest(table + '?select=' + (kind === 'courses' ? 'course_id,draft,updated_at' : 'test_id,draft,updated_at') + '&owner_id=eq.' + encodeURIComponent(ownerId));
  } catch (error) {
    if (/\b404\b|PGRST205|42P01/i.test(String(error?.message || error))) return [];
    throw error;
  }
}
async function sbSelectAllContentRevisions(kind, options = {}) {
  const table = kind === 'courses' ? 'course_revisions' : 'test_revisions';
  const cols = kind === 'courses' ? 'course_id,draft,updated_at,owner_id' : 'test_id,draft,updated_at,owner_id';
  try { return await sbRequest(table + '?select=' + cols, options); }
  catch (error) {
    if (/\b404\b|PGRST205|42P01/i.test(String(error?.message || error))) return [];
    throw error;
  }
}
async function sbUpsertContentRevision(kind, id, ownerId, data) {
  const course = kind === 'courses';
  const table = course ? 'course_revisions' : 'test_revisions';
  const key = course ? 'course_id' : 'test_id';
  const draft = course
    ? { category_id: data.categoryId || null, title: data.title, summary: data.summary || '', content: data.content || '', video_url: data.videoUrl || null }
    : { category_id: data.categoryId || null, title: data.title, description: data.description || '', questions: data.questions || [] };
  await sbRequest(table + '?on_conflict=' + key, {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({ [key]: id, owner_id: ownerId, draft, updated_at: new Date().toISOString() }),
  });
}
async function sbDeleteContentRevision(kind, id) {
  const key = kind === 'courses' ? 'course_id' : 'test_id';
  const table = kind === 'courses' ? 'course_revisions' : 'test_revisions';
  await sbRequest(table + '?' + key + '=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
}
export async function sbSelectAuthorContent(kind, authorId, approvedOnly = false, authorProfile = null) {
  if (!authorId || !['courses', 'tests'].includes(kind)) return [];
  const columns = kind === 'courses'
    ? 'id,category_id,title,summary,video_url,author,author_id,status,created_at'
    : 'id,category_id,title,description,author,author_id,status,created_at,question_count';
  // Yangi kontent author_id orqali topiladi. Eski author_id'siz qatorlar
  // faqat shu profilning username/ismi bilan aynan mos tushsa qo'shiladi.
  // Wildcard qidiruv katta jadvalni skanerlab profilni kutdirmasligi uchun olib tashlandi.
  const authorNames = [
    authorProfile?.username,
    authorProfile?.username ? '@' + authorProfile.username : '',
    (authorProfile?.firstName || '') + ' ' + (authorProfile?.lastName || ''),
  ].map((name) => String(name || '').trim()).filter(Boolean);
  const normalizedAuthorNames = new Set(authorNames.map((name) => name.toLocaleLowerCase()));
  const escapeFilterValue = (value) => '"' + String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"';
  const legacyFilters = [...new Set(authorNames)].map((name) => 'author.ilike.' + escapeFilterValue(name));
  const ownerFilter = legacyFilters.length
    ? '(' + ['author_id.eq.' + authorId, 'and(author_id.is.null,or(' + legacyFilters.join(',') + '))'].join(',') + ')'
    : '(author_id.eq.' + authorId + ')';
  const params = new URLSearchParams({ select: columns, or: ownerFilter, order: 'created_at.asc' });
  if (approvedOnly) params.set('status', 'eq.approved');
  const [rows, revisionRows] = await Promise.all([
    sbRequest(kind + '?' + params.toString()),
    approvedOnly ? Promise.resolve([]) : sbSelectContentRevisions(kind, authorId),
  ]);
  const revisionKey = kind === 'courses' ? 'course_id' : 'test_id';
  const revisions = new Map(revisionRows.map((revision) => [String(revision[revisionKey]), revision]));
  const ownedRows = rows.filter((row) => {
    if (String(row.author_id || '') === String(authorId)) return true;
    if (row.author_id || (approvedOnly && row.status !== 'approved')) return false;
    return normalizedAuthorNames.has(String(row.author || '').trim().toLocaleLowerCase());
  });
  return ownedRows.map((row) => {
    const item = (kind === 'courses' ? courseFromRow : testFromRow)(row);
    const revision = revisions.get(String(row.id));
    if (!revision || row.status !== 'approved') return item;
    const draft = revision.draft || {};
    const pendingEdit = kind === 'courses'
      ? { categoryId: draft.category_id || item.categoryId, title: draft.title ?? item.title, summary: draft.summary ?? item.summary, content: draft.content ?? item.content, videoUrl: draft.video_url ?? item.videoUrl }
      : { categoryId: draft.category_id || item.categoryId, title: draft.title ?? item.title, description: draft.description ?? item.description, questions: draft.questions ?? item.questions };
    return { ...item, pendingEdit, pendingEditUpdatedAt: revision.updated_at };
  });
}

/* Tasdiqlanmagan (pending) yozuvlarni faqat administrator (hammasini,
   tekshirish uchun) yoki muallifning o'zi (o'z holatini ko'rishi uchun)
   so'raydi. Boshqa barcha holatlarda serverdan faqat tasdiqlangan
   (approved) qatorlar so'raladi — shu tufayli tasdiqlanmagan kontent
   endi hamma foydalanuvchining bosh yuklanishiga behuda tushmaydi. */
function visibilityFilter(myId, isAdminFlag) {
  if (isAdminFlag) return '';
  if (myId) return `or=(status.eq.approved,author_id.eq.${myId})`;
  return 'status=eq.approved';
}
export const sbInsert = (table, row) => sbRequest(table, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) });
export const sbUpdate = (table, id, patch) => sbRequest(`${table}?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch) });
export const sbDelete = (table, id) => sbRequest(`${table}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
const sbUpsert = (table, row) => sbRequest(`${table}`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify(row) });

/* Savol rasmlari (geometriya chizmalari va h.k.) shu omborga yuklanadi. */
const IMAGE_BUCKET = 'question-images';
export async function sbUploadImage(file) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token || SUPABASE_ANON_KEY;
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${IMAGE_BUCKET}/${path}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Rasm yuklashda xatolik — ${res.status}: ${text}`);
  }
  return `${SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;
}

/* Test o'chirilganda unga tegishli savol rasmlari ombordan (Storage)
   ham o'chirilishi uchun — aks holda fayllar "egasiz" holda saqlanaverib,
   ombor hajmini behuda band qilib turadi. Xatolik bo'lsa (masalan fayl
   allaqachon yo'q) jim tarzda o'tkazib yuboriladi — bu asosiy
   o'chirish amalini to'xtatmasligi kerak. */
async function sbDeleteImage(url) {
  if (!url || !url.includes(`/${IMAGE_BUCKET}/`)) return;
  try {
    const path = url.split(`/${IMAGE_BUCKET}/`)[1];
    if (!path) return;
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token || SUPABASE_ANON_KEY;
    await fetch(`${SUPABASE_URL}/storage/v1/object/${IMAGE_BUCKET}/${path}`, {
      method: 'DELETE',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
    });
  } catch (e) {
    // Jim tarzda o'tkazib yuborish.
  }
}

/* --- Jonli test rejimi uchun yordamchi funksiyalar --- */
export function randomRoomCode() {
  let s = '';
  for (let i = 0; i < 6; i++) s += Math.floor(Math.random() * 10);
  return s;
}
export function getDeviceKey() {
  try {
    let k = localStorage.getItem('upcourse_device_key');
    if (!k) { k = uid() + uid(); localStorage.setItem('upcourse_device_key', k); }
    return k;
  } catch (e) {
    return uid() + uid();
  }
}
export const liveRoomFromRow = (r) => {
  const questionOrder = Array.isArray(r.question_order) ? r.question_order : null;
  return {
    id: r.id, code: r.code, testId: r.test_id, hostId: r.host_id, hostName: r.host_name || '',
    status: r.status, durationSeconds: r.duration_seconds, startsAt: r.starts_at, scheduledAt: r.scheduled_at || null, createdAt: r.created_at,
    mode: r.mode || 'free', perQuestionSeconds: r.per_question_seconds || 30, phase: r.phase || 'lobby',
    currentIndex: r.current_index || 0, phaseStartedAt: r.phase_started_at, questionOrder,
    // Old rooms have no shuffle columns; their stored sequence is already the
    // shared room order and their options keep the historical order.
    shuffleQuestions: r.shuffle_questions ?? Boolean(questionOrder),
    shuffleOptions: r.shuffle_options ?? false,
  };
};
export const liveParticipantFromRow = (r) => ({ id: r.id, roomId: r.room_id, name: r.name, deviceKey: r.device_key, score: r.score, total: r.total, submittedAt: r.submitted_at, joinedAt: r.joined_at, answers: r.answers || {} });
export async function sbFindRoomByCode(code) {
  const rows = await sbRequest(`live_rooms?select=*&code=eq.${encodeURIComponent(code)}`);
  return rows.length ? liveRoomFromRow(rows[0]) : null;
}
export async function sbGetRoom(id) {
  const rows = await sbRequest(`live_rooms?select=*&id=eq.${encodeURIComponent(id)}`);
  return rows.length ? liveRoomFromRow(rows[0]) : null;
}
export async function startScheduledLiveRoom(room) {
  if (!room?.scheduledAt || room.status !== 'waiting' || new Date(room.scheduledAt).getTime() > Date.now()) return null;
  const now = new Date().toISOString();
  const filter = `id=eq.${encodeURIComponent(room.id)}&status=eq.waiting&scheduled_at=lte.${encodeURIComponent(now)}`;
  const patch = {
    status: 'active', starts_at: now, scheduled_at: null,
    ...(room.mode === 'sync' ? { phase: 'question', current_index: 0, phase_started_at: now } : {}),
  };
  const rows = await sbRequest(`live_rooms?${filter}`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch),
  });
  return rows?.[0] ? liveRoomFromRow(rows[0]) : null;
}
export async function sbSelectParticipants(roomId) {
  const rows = await sbRequest(`live_participants?select=*&room_id=eq.${encodeURIComponent(roomId)}&order=joined_at.asc`);
  return rows.map(liveParticipantFromRow);
}
/* Sahifa yangilanganda (refresh) xonaga "o'sha ishtirokchi" sifatida
   qaytib qo'shilish uchun — qurilma kaliti (device_key) bo'yicha
   avvalgi ishtirokchi qatorini qidiradi. Topilsa, yangi qator
   yaratilmaydi, xuddi shu qatordan davom etiladi. */
export async function sbFindParticipantByDevice(roomId, deviceKey) {
  const rows = await sbRequest(`live_participants?select=*&room_id=eq.${encodeURIComponent(roomId)}&device_key=eq.${encodeURIComponent(deviceKey)}`);
  return rows.length ? liveParticipantFromRow(rows[0]) : null;
}
/* Jonli test xonasini kuzatish — WebSocket (Realtime) orqali.
   Oldin: har bir qurilma xona holatini "so'rab turardi" (REST so'rov,
   har 1.5-3 soniyada). Endi: server o'zgarishni o'zi "itarib" yuboradi,
   brauzer so'ramaydi. 50-200+ kishi bir xonada bo'lganda ham server
   ortiqcha yuklanmaydi.
   Xavfsizlik/pastga moslik: agar WebSocket biror sababdan ishlamasa
   (masalan tarmoq uni bloklasa) — avtomatik ravishda eski "so'rab
   turish" usuliga qaytadi, shu bilan ekran hech qachon "qotib"
   qolmaydi. Ulanish tiklansa, zaxira rejim o'zi o'chadi.
   FAQAT shu xonaga ('id=eq.<roomId>' / 'room_id=eq.<roomId>' filtri
   bilan) tegishli o'zgarishlarni oladi — boshqa xonalarning trafigini
   olmaydi. Qaytaradi: tozalash (unsubscribe) funksiyasi — komponent
   yopilganda albatta shuni chaqirish kerak. */
export function subscribeToLiveRoom(roomId, { onRoom, onParticipants, onSubscribed, pollFallbackMs = 2000 } = {}) {
  let closed = false;
  let fallbackTimer = null;
  let fallbackActive = false;

  function startFallbackPolling() {
    if (fallbackActive || closed) return;
    fallbackActive = true;
    async function poll() {
      if (closed) return;
      try {
        const [freshRoom, list] = await Promise.all([sbGetRoom(roomId), sbSelectParticipants(roomId)]);
        if (closed) return;
        if (freshRoom && onRoom) onRoom(freshRoom);
        if (onParticipants) onParticipants(() => list);
      } catch (e) { /* keyingi urinishda qayta tekshiriladi */ }
    }
    poll();
    fallbackTimer = setInterval(poll, pollFallbackMs);
  }
  function stopFallbackPolling() {
    fallbackActive = false;
    if (fallbackTimer) { clearInterval(fallbackTimer); fallbackTimer = null; }
  }

  const channel = supabase
    .channel(`live-room-${roomId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'live_rooms', filter: `id=eq.${roomId}` },
      (payload) => {
        stopFallbackPolling();
        if (onRoom && payload.new) onRoom(liveRoomFromRow(payload.new));
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'live_participants', filter: `room_id=eq.${roomId}` },
      (payload) => {
        stopFallbackPolling();
        if (!onParticipants) return;
        if (payload.eventType === 'DELETE') {
          const deletedId = payload.old?.id;
          onParticipants((prev) => prev.filter((p) => p.id !== deletedId));
          return;
        }
        const row = liveParticipantFromRow(payload.new);
        onParticipants((prev) => {
          const exists = prev.some((p) => p.id === row.id);
          return exists ? prev.map((p) => (p.id === row.id ? row : p)) : [...prev, row];
        });
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        stopFallbackPolling();
        if (onSubscribed) onSubscribed();
      }
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') startFallbackPolling();
    });

  /* Bir necha soniya ichida ulanish tasdiqlanmasa (masalan sekin
     tarmoq) — ehtiyot uchun zaxira rejimni yoqamiz. Ulanish keyin
     tiklansa, u avtomatik o'chadi (yuqoridagi 'SUBSCRIBED' shoxobchasi). */
  const safetyTimer = setTimeout(() => { if (!closed) startFallbackPolling(); }, 4000);

  return function unsubscribe() {
    closed = true;
    clearTimeout(safetyTimer);
    stopFallbackPolling();
    try { supabase.removeChannel(channel); } catch (e) { /* allaqachon yopilgan bo'lishi mumkin */ }
  };
}

/* "Barchaga bir xil" (Kahoot) rejimida bosqichni (savol -> natija -> keyingi
   savol) oldinga suradi. Bu funksiyani tuzuvchi HAM, istalgan ishtirokchi
   HAM chaqira oladi — kimning brauzeri shu payt faol boʻlsa, oʻsha ishni
   bajaradi, shu bilan "faqat tuzuvchi tabini yopib qoʻysa hamma qotib
   qoladi" degan muammo yoʻqoladi.
   Xavfsizlik: PATCH soʻrovi "hozir ham aynan shu bosqich va shu savolda
   turibdimi" degan shartni oʻz ichiga oladi (phase=eq...&current_index=eq...).
   Agar boshqa qurilma allaqachon oldinga surib ulgurgan boʻlsa, bu soʻrov
   hech qanday qatorga tegmaydi va xatosiz, shunchaki boʻsh natija bilan
   qaytadi — ikki marta oldinga surilib ketish (savol talvasa oʻtkazib
   yuborish) imkonsiz boʻladi. */
export async function advanceSyncPhase(room, totalQuestions, { skipIntermission = false } = {}) {
  try {
    if (room.phase === 'question') {
      if (skipIntermission) {
        const nextIndex = Math.min(room.currentIndex + 1, totalQuestions);
        const isLast = room.currentIndex >= totalQuestions - 1 || nextIndex >= totalQuestions;
        const patch = isLast
          ? { phase: 'finished', status: 'finished' }
          : { phase: 'question', current_index: nextIndex, phase_started_at: new Date().toISOString() };
        const filter = `id=eq.${encodeURIComponent(room.id)}&phase=eq.question&current_index=eq.${room.currentIndex}`;
        const rows = await sbRequest(`live_rooms?${filter}`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(patch),
        });
        return rows && rows[0] ? liveRoomFromRow(rows[0]) : null;
      }
      const filter = `id=eq.${encodeURIComponent(room.id)}&phase=eq.question&current_index=eq.${room.currentIndex}`;
      const rows = await sbRequest(`live_rooms?${filter}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ phase: 'intermission', phase_started_at: new Date().toISOString() }),
      });
      return rows && rows[0] ? liveRoomFromRow(rows[0]) : null;
    }
    if (room.phase === 'intermission') {
      const nextIndex = Math.min(room.currentIndex + 1, totalQuestions);
      const isLast = room.currentIndex >= totalQuestions - 1 || nextIndex >= totalQuestions;
      const now = new Date().toISOString();
      const patch = isLast ? { phase: 'finished', status: 'finished' } : { phase: 'question', current_index: nextIndex, phase_started_at: now };
      const filter = `id=eq.${encodeURIComponent(room.id)}&phase=eq.intermission&current_index=eq.${room.currentIndex}`;
      const rows = await sbRequest(`live_rooms?${filter}`, {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: JSON.stringify(patch),
      });
      return rows && rows[0] ? liveRoomFromRow(rows[0]) : null;
    }
    return null;
  } catch (e) {
    return null;
  }
}


/* Row (snake_case, matches SQL columns) <-> app object (camelCase) */
const categoryToRow = (c) => ({ id: c.id, name: c.name, author: c.author || '', author_id: c.authorId || null, status: c.status || 'approved' });
const categoryFromRow = (r) => ({ id: r.id, name: r.name, author: r.author || '', authorId: r.author_id || null, status: r.status || 'approved' });
const courseToRow = (c) => ({ id: c.id, category_id: c.categoryId || null, title: c.title, summary: c.summary || '', content: c.content, video_url: c.videoUrl || null, author: c.author || '', author_id: c.authorId || null, status: c.status || 'approved' });
const courseFromRow = (r) => ({ id: r.id, categoryId: r.category_id, title: r.title, summary: r.summary || '', content: r.content, videoUrl: r.video_url || '', author: r.author || '', authorId: r.author_id || null, status: r.status || 'approved' });
const testToRow = (t) => ({ id: t.id, category_id: t.categoryId || null, title: t.title, description: t.description || '', questions: t.questions, author: t.author || '', author_id: t.authorId || null, status: t.status || 'approved' });
const testFromRow = (r) => ({ id: r.id, categoryId: r.category_id, title: r.title, description: r.description || '', questions: r.questions, author: r.author || '', authorId: r.author_id || null, status: r.status || 'approved', questionCount: Array.isArray(r.questions) ? getQuestionCount(r.questions) : (r.question_count ?? undefined) });
const PUBLIC_CATALOG_CACHE_KEY = 'upcourse-public-catalog-v1';
const PUBLIC_CATALOG_CACHE_MAX_AGE = 6 * 60 * 60 * 1000;
function readPublicCatalogCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(PUBLIC_CATALOG_CACHE_KEY) || 'null');
    if (!cached || !Number.isFinite(cached.savedAt) || Date.now() - cached.savedAt > PUBLIC_CATALOG_CACHE_MAX_AGE ||
        !Array.isArray(cached.categoryRows) || !Array.isArray(cached.courseRows)) return null;
    return cached;
  } catch { return null; }
}
function writePublicCatalogCache(categoryRows, courseRows) {
  try {
    localStorage.setItem(PUBLIC_CATALOG_CACHE_KEY, JSON.stringify({
      savedAt: Date.now(),
      categoryRows: categoryRows.filter((row) => row.status === 'approved'),
      courseRows: courseRows.filter((row) => row.status === 'approved'),
    }));
  } catch { /* Private mode or full storage: network loading still works. */ }
}
const newsToRow = (n) => ({ id: n.id, title: n.title, content: n.content, date: n.date });
const newsFromRow = (r) => ({ id: r.id, title: r.title, content: r.content, date: r.date });
/* Test boshlash sozlamalarining andoza (default) qiymati — akkaunti yo'q
   foydalanuvchilar va hali hech qanday sozlama saqlamagan akkauntlar
   uchun ishlatiladi. */
export const DEFAULT_TEST_PREFS = { version: 8, immediate: true, autoScroll: true, autoAdvanceCorrectSeconds: 2, autoAdvanceWrongSeconds: 3, correctAnimation: 'pop', wrongAnimation: 'shake', celebrationStyle: 'mixed', correctTransition: 'shatter', wrongTransition: 'fade', adaptiveFeedback: false, viewMode: 'list', fontScale: 0.85, shuffle: false, mode: 'all', count: 5, partsTotal: 2, partIndex: 1 };

export const profileFromRow = (r) => {
  const testPrefs = r.test_prefs && typeof r.test_prefs === 'object' ? { ...r.test_prefs } : null;
  // Older saved values were the previous defaults. Migrate just those
  // untouched defaults so returning accounts receive the improved setup.
  if (testPrefs && Number(testPrefs.version || 0) < 3) {
    if (testPrefs.immediate === false) testPrefs.immediate = true;
    if (Number(testPrefs.autoAdvanceSeconds) === 6) testPrefs.autoAdvanceSeconds = 2;
    if (testPrefs.viewMode === 'reels') testPrefs.viewMode = 'list';
    if (testPrefs.autoScroll === false) testPrefs.autoScroll = true;
    if (typeof testPrefs.adaptiveFeedback !== 'boolean') testPrefs.adaptiveFeedback = false;
    testPrefs.version = 3;
  }
  if (testPrefs && Number(testPrefs.version || 0) < 4) {
    const fontScale = Number(testPrefs.fontScale);
    testPrefs.fontScale = Number.isFinite(fontScale) ? Math.max(0.7, Math.min(1.3, fontScale)) : 0.85;
    testPrefs.version = 4;
  }
  if (testPrefs && Number(testPrefs.version || 0) < 5) {
    const legacyDelay = Number(testPrefs.autoAdvanceSeconds);
    const validDelays = [1, 1.5, 2, 3, 4, 5, 6, 8, 10];
    const legacyCustomDelay = validDelays.includes(legacyDelay) && legacyDelay !== 2 ? legacyDelay : null;
    testPrefs.autoAdvanceCorrectSeconds = validDelays.includes(Number(testPrefs.autoAdvanceCorrectSeconds)) ? Number(testPrefs.autoAdvanceCorrectSeconds) : (legacyCustomDelay ?? 1.5);
    testPrefs.autoAdvanceWrongSeconds = validDelays.includes(Number(testPrefs.autoAdvanceWrongSeconds)) ? Number(testPrefs.autoAdvanceWrongSeconds) : (legacyCustomDelay ?? 2);
    if (!['none', 'pop', 'glow', 'slide'].includes(testPrefs.correctAnimation)) testPrefs.correctAnimation = 'pop';
    if (!['none', 'shake', 'nudge', 'flash'].includes(testPrefs.wrongAnimation)) testPrefs.wrongAnimation = 'shake';
    testPrefs.mode = 'all';
    testPrefs.count = 5;
    testPrefs.partsTotal = 2;
    testPrefs.partIndex = 1;
    delete testPrefs.autoAdvanceSeconds;
    testPrefs.version = 5;
  }
  if (testPrefs && Number(testPrefs.version || 0) < 6) {
    if (!['mixed', 'confetti', 'stars', 'badges', 'none'].includes(testPrefs.celebrationStyle)) testPrefs.celebrationStyle = 'mixed';
    if (!['shatter', 'dissolve', 'fly', 'fade', 'none'].includes(testPrefs.correctTransition)) testPrefs.correctTransition = 'shatter';
    if (!['fade', 'slide', 'shatter', 'none'].includes(testPrefs.wrongTransition)) testPrefs.wrongTransition = 'fade';
    testPrefs.version = 6;
  }
  if (testPrefs && Number(testPrefs.version || 0) < 7) {
    const fontScale = Number(testPrefs.fontScale);
    testPrefs.fontScale = Number.isFinite(fontScale) ? Math.max(0.7, Math.min(1.3, fontScale)) : 0.85;
    testPrefs.version = 7;
  }
  if (testPrefs && Number(testPrefs.version || 0) < 8) {
    // Previous defaults were 1.5s for correct and 2s for incorrect answers.
    // Carry those old defaults forward while retaining custom delays.
    if (Number(testPrefs.autoAdvanceCorrectSeconds) === 1.5) testPrefs.autoAdvanceCorrectSeconds = 2;
    if (Number(testPrefs.autoAdvanceWrongSeconds) === 2) testPrefs.autoAdvanceWrongSeconds = 3;
    testPrefs.version = 8;
  }
  return { id: r.id, firstName: r.first_name || '', lastName: r.last_name || '', email: r.email || '', isAdmin: !!r.is_admin, username: r.username || '', bio: r.bio || '', bannerKey: r.banner_key || 'green', usernameChangedAt: r.username_changed_at || null, testPrefs };
};

/* Instagram uslubidagi profil banneri uchun tayyor rang to'plami —
   hozircha rasm yuklash tizimi yo'q, shuning uchun foydalanuvchi
   shu tayyor ranglardan birini tanlaydi. */
export const BANNER_PRESETS = {
  green: { from: '#1F3D2B', to: '#3C6B4A', label: 'Yashil' },
  gold: { from: '#8A611E', to: '#D4AC6E', label: 'Oltin' },
  maroon: { from: '#5A2320', to: '#A8433A', label: 'Malla-qizil' },
  navy: { from: '#16283D', to: '#2E4E73', label: 'Ko\u2018k' },
};
export function bannerGradient(key) {
  const b = BANNER_PRESETS[key] || BANNER_PRESETS.green;
  return `linear-gradient(120deg, ${b.from}, ${b.to})`;
}

/* username: kichik lotin harflari, raqam, pastik chiziq, 5-20 belgi */
export function normalizeUsername(v) {
  return (v || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
}
export function isValidUsername(v) {
  return /^[a-z0-9_]{5,20}$/.test(v || '');
}
/* Rasmiy/chalkashlik tug'diradigan nomlar — oddiy foydalanuvchi ololmaydi. */
const RESERVED_USERNAMES = new Set([
  'admin', 'administrator', 'upcourse', 'upcourseuz', 'support', 'help',
  'root', 'moderator', 'moder', 'official', 'system', 'staff', 'team',
  'test', 'null', 'undefined', 'settings', 'profile', 'user', 'users',
]);
export function isReservedUsername(v) {
  return RESERVED_USERNAMES.has((v || '').toLowerCase());
}
/* Username band emasligini tekshiradi (o'zining joriy username'idan tashqari),
   rasmiy nomlarni ham "band" deb hisoblaydi. */
export async function checkUsernameAvailable(username, currentUserId) {
  if (isReservedUsername(username)) return false;
  const rows = await sbSelect('profiles', `username=eq.${encodeURIComponent(username)}`);
  return !rows.some((r) => r.id !== currentUserId);
}

/* Username o'zgartirish oralig'i — Instagram uslubida, boshqa birovning
   bo'shab qolgan nomini "o'g'irlab" olish yoki tez-tez almashtirib
   chalkashlik tug'dirishning oldini olish uchun. */
const USERNAME_CHANGE_COOLDOWN_DAYS = 14;
export function usernameChangeDaysLeft(usernameChangedAt) {
  if (!usernameChangedAt) return 0;
  const elapsedDays = (Date.now() - new Date(usernameChangedAt).getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.ceil(USERNAME_CHANGE_COOLDOWN_DAYS - elapsedDays));
}

/* Ism (va bor bo'lsa familiya) asosida Instagram uslubida username taklif
   qiladi — band bo'lsa, tasodifiy raqamlar bilan bo'sh variant topguncha
   qidiradi. */
export async function suggestAvailableUsername(firstName, lastName, currentUserId) {
  const base = normalizeUsername(`${firstName || ''}${lastName ? `_${lastName}` : ''}`) || 'talaba';
  const root = base.length >= 5 ? base : `${base}user`.slice(0, 20);
  const candidates = [root];
  for (let i = 0; i < 4; i++) {
    const suffix = String(Math.floor(10 + Math.random() * 90));
    candidates.push(normalizeUsername(root.slice(0, 20 - suffix.length) + suffix));
  }
  for (const candidate of candidates) {
    if (!isValidUsername(candidate)) continue;
    try {
      const available = await checkUsernameAvailable(candidate, currentUserId);
      if (available) return candidate;
    } catch (e) {
      return candidate; // internet uzilsa ham foydalanuvchi bloklanib qolmasin
    }
  }
  return normalizeUsername(root.slice(0, 15) + Math.floor(1000 + Math.random() * 9000));
}

/* Mualliflarning username'ini authorId bo'yicha keshlab oladi — bir xil
   muallifning kartochkasi ko'p marta chiqsa ham, faqat bir marta so'raladi. */
/* Mualliflarning username va nishonini ko'p marta, alohida-alohida
   so'rash o'rniga — bir nechta kartochka bir vaqtda ekranga chiqqanda
   (masalan "Kurslar" ro'yxati), ularning barcha authorId'larini bitta
   qisqa lahzada yig'ib, BITTA so'rov bilan (id=in.(...)) olib kelamiz.
   Bu ayniqsa yangi kiruvchi uchun muhim — har bir qo'shimcha so'rov
   tarmoq kechikishi tufayli sezilarli vaqt yeydi (hatto ma'lumotning
   o'zi kichik bo'lsa ham). */
function makeBatchedLookup(table, idColumn, extraFilter, pickValue, orderColumn, options = {}) {
  const cache = {};
  if (options.storageKey) {
    try {
      const saved = JSON.parse(localStorage.getItem(options.storageKey) || 'null');
      if (saved && typeof saved === 'object') {
        Object.entries(saved).forEach(([id, entry]) => {
          if (entry && entry.value && Date.now() - entry.savedAt <= options.maxAge) cache[id] = entry.value;
        });
      }
    } catch { /* Persistent cache is optional. */ }
  }
  const listeners = {};
  let pending = new Set();
  let scheduled = false;

  function notify(id, value) {
    cache[id] = value;
    if (options.storageKey && value) {
      try {
        const saved = JSON.parse(localStorage.getItem(options.storageKey) || '{}');
        Object.entries(saved).forEach(([savedId, entry]) => {
          if (!entry || Date.now() - entry.savedAt > options.maxAge) delete saved[savedId];
        });
        saved[id] = { value, savedAt: Date.now() };
        localStorage.setItem(options.storageKey, JSON.stringify(saved));
      } catch { /* In-memory cache still works. */ }
    }
    (listeners[id] || new Set()).forEach((fn) => fn(value));
  }

  async function flush() {
    scheduled = false;
    const ids = Array.from(pending);
    pending = new Set();
    if (ids.length === 0) return;
    try {
      const filter = `${idColumn}=in.(${ids.join(',')})${extraFilter ? `&${extraFilter}` : ''}`;
      const rows = await sbSelect(table, filter, orderColumn);
      const byId = {};
      rows.forEach((r) => {
        const id = r[idColumn];
        if (byId[id] === undefined) byId[id] = pickValue(r);
      });
      ids.forEach((id) => notify(id, byId[id] !== undefined ? byId[id] : null));
    } catch (e) {
      ids.forEach((id) => notify(id, null));
    }
  }

  function request(id) {
    if (cache[id] !== undefined) return;
    pending.add(id);
    if (!scheduled) {
      scheduled = true;
      queueMicrotask(flush);
    }
  }

  function useLookup(id) {
    const [val, setVal] = useState(() => (id ? cache[id] : undefined));
    useEffect(() => {
      if (!id) { setVal(undefined); return; }
      if (!listeners[id]) listeners[id] = new Set();
      listeners[id].add(setVal);
      if (cache[id] !== undefined) setVal(cache[id]);
      else request(id);
      return () => { listeners[id]?.delete(setVal); };
    }, [id]);
    return val;
  }

  return { useLookup, notify, cache };
}

const _usernameLookup = makeBatchedLookup('profiles', 'id', null, (r) => r.username || null, undefined, {
  storageKey: 'upcourse-author-usernames-v1',
  maxAge: 15 * 60 * 1000,
});
function useAuthorUsername(authorId) {
  return _usernameLookup.useLookup(authorId);
}
function setAuthorUsernameCache(authorId, username) {
  if (authorId && username) _usernameLookup.notify(authorId, username);
}

/* Mualliflarning "ishlatilayotgan" bayram nishonini ham xuddi shu tarzda
   — bir nechta authorId'ni birlashtirib, bitta so'rov bilan olib
   kelamiz. Nishon o'zgartirilganda (GiftModal orqali) setAuthorBadgeCache
   chaqirilib, ochiq turgan barcha shu foydalanuvchiga tegishli
   ko'rinishlar darhol yangilanadi. */
const _badgeLookup = makeBatchedLookup('user_collectibles', 'user_id', 'equipped=eq.true', (r) => r.collectible_id || null, 'collected_at');
export function setAuthorBadgeCache(authorId, collectibleId) {
  if (!authorId) return;
  _badgeLookup.notify(authorId, collectibleId || null);
}
export function useAuthorBadge(authorId) {
  return _badgeLookup.useLookup(authorId);
}

/* Boshqa foydalanuvchining ommaviy profiliga o'tish — komponentlar
   orasida prop uzatib yurmaslik uchun App darajasida ro'yxatdan
   o'tkaziladigan yagona "ko'prik". */
let _goToPublicProfile = null;

/* Kurs/test kartochkalarida "Tuzuvchi: ..." qatori. Agar muallifning
   username'i topilsa, ko'k rangdagi bosiladigan @username sifatida,
   aks holda oddiy matn sifatida ko'rsatadi. */
export function AuthorLine({ authorId, className, style }) {
  const username = useAuthorUsername(authorId);
  const badge = useAuthorBadge(authorId);
  // The saved author string is a historical full name and can be stale.
  // Show a creator line only when we have the current profile username.
  if (!username) return null;
  return (
    <div className={className || 'text-xs mt-1.5'} style={{ ...fontBody, color: C.inkSoft, ...style }}>
      Tuzuvchi:{' '}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); if (_goToPublicProfile) _goToPublicProfile(username); }}
        className="hover:underline focus-visible:outline focus-visible:outline-2"
        style={{ ...fontBody, color: C.math, outlineColor: C.mathSoft }}
      >
        @{username}
      </button>
      {badge && <CollectibleThumb collectibleId={badge} size={14} inline />}
    </div>
  );
}

/* Boshqa foydalanuvchining ommaviy profili — ismi, @username'i, bio'si
   va tasdiqlangan mavzu/testlari ko'rsatiladi (tahrirlash imkonisiz). */
export function LinkedUsernameText({ text, className, style }) {
  const value = String(text || '');
  const pattern = /(^|[\s(])@([a-zA-Z0-9_]{5,20})(?=$|[\s.,!?;:)])/g;
  const nodes = [];
  let cursor = 0;
  let match;
  while ((match = pattern.exec(value))) {
    if (match.index > cursor) nodes.push(value.slice(cursor, match.index));
    nodes.push(match[1]);
    const username = match[2];
    nodes.push(
      <a key={match.index} href={buildShareUrl({ u: username })}
        onClick={(event) => {
          if (!_goToPublicProfile) return;
          event.preventDefault();
          _goToPublicProfile(username);
        }}
        className="hover:underline focus-visible:outline focus-visible:outline-2 rounded-sm"
        style={{ color: C.math, outlineColor: C.mathSoft }}
      >@{username}</a>
    );
    cursor = pattern.lastIndex;
  }
  if (cursor < value.length) nodes.push(value.slice(cursor));
  return <p className={className} style={style}>{nodes}</p>;
}




/* ------------------------------------------------------------------ */
/*  Small shared UI bits                                              */
/* ------------------------------------------------------------------ */

export function getBrowseTone(kind = 'area', theme = 'light') {
  const tones = {
    area: { light: { color: '#476554', soft: '#E8EFE9', line: '#CAD8CE' }, dark: { color: '#A9C4AF', soft: '#303D34', line: '#4E6655' } },
    course: { light: { color: '#42627A', soft: '#E9EFF3', line: '#CDD9E1' }, dark: { color: '#A8C0D0', soft: '#303B43', line: '#506473' } },
    test: { light: { color: '#8A553F', soft: '#F3ECE6', line: '#DDCFC2' }, dark: { color: '#D2AA8C', soft: '#42372F', line: '#6D5949' } },
  };
  return tones[tones[kind] ? kind : 'area'][theme === 'dark' ? 'dark' : 'light'];
}
export function getBrowseCardStyle(theme = 'light', kind = 'area') {
  const backgrounds = {
    area: ['#FBFAF6', '#2A302B'],
    course: ['#F7FAFB', '#293139'],
    test: ['#FBF8F5', '#332E29'],
  };
  const dark = theme === 'dark';
  const palette = backgrounds[kind] || backgrounds.area;
  const tone = getBrowseTone(kind, theme);
  return { background: palette[dark ? 1 : 0], border: `1px solid ${tone.line}`, borderRadius: '18px', boxShadow: dark ? '0 5px 16px rgba(0,0,0,.14)' : '0 4px 14px rgba(39,54,45,.055)' };
}
export function EntryNumber({ icon: Icon = Tag, kind }) {
  const { theme } = useContext(ThemeContext);
  const resolvedKind = kind || (Icon === BookOpen ? 'course' : Icon === ListChecks ? 'test' : 'area');
  const baseTone = getBrowseTone(resolvedKind, theme);
  const tone = Icon === BookOpen ? (theme === 'dark' ? { color: '#E3A18B', soft: '#49332F', line: '#765347' } : { color: '#A9533D', soft: '#F5E8E1', line: '#DFC2B5' }) : baseTone;
  return <span aria-hidden="true" className="mr-3 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ color: tone.color, background: tone.soft, border: `1px solid ${tone.line}` }}><Icon size={19} strokeWidth={1.9} /></span>;
}

export function InfoHint({ text }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handler(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <span className="relative inline-flex" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full flex-shrink-0 focus-visible:outline focus-visible:outline-2"
        style={{ background: C.mathTint, color: C.math, outlineColor: C.mathSoft }}
        aria-label="Qoʻshimcha maʼlumot"
      >
        <Info size={11} />
      </button>
      {open && (
        <div
          className="absolute left-0 top-full mt-1.5 z-30 text-xs p-2.5 rounded-lg"
          style={{ ...fontBody, color: C.math, background: C.mathTint, width: '230px', boxShadow: '0 6px 16px rgba(0,0,0,0.18)' }}
        >
          {text}
        </div>
      )}
    </span>
  );
}

export function ItemMenu({ actions }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handler(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="relative flex-shrink-0" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="p-2 rounded-full transition-colors"
        style={{ color: C.inkSoft }}
        title="Amallar"
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full mt-1 z-20 rounded-sm overflow-hidden"
          style={{ background: C.surface, border: `1px solid ${C.rule}`, boxShadow: '0 8px 20px rgba(0,0,0,0.18)', minWidth: '150px' }}
        >
          {actions.map((a, i) => (
            <button
              key={i}
              onClick={() => { setOpen(false); a.onClick(); }}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-[15px] text-left transition-colors"
              style={{ ...fontBody, color: a.danger ? C.red : C.ink, background: 'transparent' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = C.paperSoft)}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <a.icon size={14} /> {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function IconButtonDelete({ onClick, label }) {
  return (
    <button
      onClick={onClick}
      title={label || 'Oʻchirish'}
      className="flex-shrink-0 p-2 rounded-full transition-colors"
      style={{ color: C.inkSoft }}
      onMouseEnter={(e) => (e.currentTarget.style.color = C.red)}
      onMouseLeave={(e) => (e.currentTarget.style.color = C.inkSoft)}
    >
      <Trash2 size={16} />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Nishonlar (kolleksiya) tizimi                                      */
/*  — 1-bosqich: banner + qabul qilish + saqlash.                      */
/*  Bu tizim kelajakdagi har bir bayram uchun qayta ishlatiladi:       */
/*  collectibles jadvaliga yangi qator qo'shilsa, yangi sovg'a paydo   */
/*  bo'ladi. Hech narsa sahifa ochilganda avtomatik so'ralmaydi —      */
/*  faqat banner bosilgandagina bitta yengil so'rov ketadi.            */
/* ------------------------------------------------------------------ */

export const collectibleFromRow = (r) => ({ id: r.id, title: r.title, subtitle: r.subtitle || '' });
export const userCollectibleFromRow = (r) => ({ id: r.id, userId: r.user_id, collectibleId: r.collectible_id, equipped: !!r.equipped, collectedAt: r.collected_at });

/* Foydalanuvchi biror nishonni "ishlatish"ga qo'yganda, uning boshqa
   barcha nishonlarini "ishlatilmayapti" holatiga o'tkazadi — bir vaqtda
   faqat bitta nishon ishlatilishi uchun. Jim tarzda ishlaydi (xatolik
   bo'lsa ham asosiy oqimni to'xtatmaydi, faqat konsolga yozadi). */
export async function unequipOtherCollectibles(userId, exceptCollectibleId) {
  try {
    await sbRequest(`user_collectibles?user_id=eq.${userId}&collectible_id=neq.${exceptCollectibleId}&equipped=eq.true`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ equipped: false }),
    });
  } catch (e) {
    console.error('Boshqa nishonlarni o\'chirishda xatolik:', e);
  }
}

/* Davlat bayrog'ining rasmiy ko'rinishiga mos: ko'k-oq-yashil teng
   chiziqlar, orasida ingichka qizil chiziqlar, ko'k qismda yarim oy va
   o'ng tomoni tekis, 3-4-5 tartibida zinapoya shaklida joylashgan
   (jami 12 ta) yulduz — nisbat va joylashuv aniq. */
function UzbekFlagRibbon({ width = 92 }) {
  const h = Math.round((width / 2) * 1); // ixcham lenta uchun balandligi
  return (
    <svg width={width} height={h} viewBox="0 0 184 92" xmlns="http://www.w3.org/2000/svg">
      <rect width="184" height="92" fill="#0099B5" />
      <rect y="30.6" width="184" height="30.8" fill="#FFFFFF" />
      <rect y="61.4" width="184" height="30.6" fill="#1EB53A" />
      <rect y="29" width="184" height="3.6" fill="#CE1126" />
      <rect y="59.4" width="184" height="3.6" fill="#CE1126" />
      <circle cx="30" cy="16" r="9" fill="#FFFFFF" />
      <circle cx="34" cy="16" r="7.4" fill="#0099B5" />
      {[
        { y: 9, xs: [70, 81, 92] },
        { y: 19, xs: [59, 70, 81, 92] },
        { y: 29, xs: [48, 59, 70, 81, 92] },
      ].map((row, ri) =>
        row.xs.map((x, ci) => (
          <text
            key={`${ri}-${ci}`}
            x={x}
            y={row.y}
            fontSize="6"
            fill="#FFFFFF"
            textAnchor="middle"
          >
            ★
          </text>
        ))
      )}
    </svg>
  );
}

/* Bayram nishoni — oltin medal uslubida, pastida bayroq lentasi bilan.
   Sof SVG/CSS, tashqi rasm yuklanmaydi — yuklanish tezligiga ta'sir yo'q. */
function IndependenceBadge({ size = 168 }) {
  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="badgeGold" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#F3D999" />
            <stop offset="55%" stopColor="#D4AC6E" />
            <stop offset="100%" stopColor="#9C7530" />
          </radialGradient>
          <radialGradient id="badgeCenter" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#245A38" />
            <stop offset="100%" stopColor="#143621" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="96" fill="url(#badgeGold)" />
        <circle cx="100" cy="100" r="82" fill="url(#badgeCenter)" stroke="#F3D999" strokeWidth="2" />
        <circle cx="100" cy="100" r="74" fill="none" stroke="#D4AC6E" strokeWidth="1" opacity="0.6" />
        <text x="100" y="62" textAnchor="middle" fontSize="12" letterSpacing="2" fill="#D4AC6E" fontFamily="'IBM Plex Mono', monospace">MUSTAQILLIK</text>
        <text x="100" y="118" textAnchor="middle" fontSize="52" fontWeight="700" fill="#FBFAF3" fontFamily="'Fraunces', serif">35</text>
        <text x="100" y="140" textAnchor="middle" fontSize="12" letterSpacing="3" fill="#D4AC6E" fontFamily="'IBM Plex Mono', monospace">YIL</text>
      </svg>
      <div className="-mt-1 rounded-sm overflow-hidden" style={{ boxShadow: '0 3px 10px rgba(0,0,0,0.25)' }}>
        <UzbekFlagRibbon width={Math.round(size * 0.42)} />
      </div>
    </div>
  );
}

/* Ixcham versiya — profilda ism yonida, "@username" yonida ko'rinadigan
   kichik nishon (rozetka). */
function MiniIndependenceBadge({ size = 18, title }) {
  return (
    <span title={title || "Mustaqillik bayrami — 35 yil"} className="inline-flex flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="19" fill="#D4AC6E" />
        <circle cx="20" cy="20" r="15.5" fill="#1F3D2B" />
        <text x="20" y="25" textAnchor="middle" fontSize="14" fontWeight="700" fill="#FBFAF3" fontFamily="'Fraunces', serif">35</text>
      </svg>
    </span>
  );
}

/* "Kashfiyotchi" nishoni — bayramga bog'liq bo'lmagan, doimiy nishon.
   Intiluvchan, izlanuvchan foydalanuvchilar uchun. Xuddi Mustaqillik
   nishoni kabi sof SVG + lucide Compass ikonkasi, tashqi rasm yo'q. */
function ExplorerBadge({ size = 168 }) {
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="explorerGold" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#F3D999" />
            <stop offset="55%" stopColor="#D4AC6E" />
            <stop offset="100%" stopColor="#9C7530" />
          </radialGradient>
          <radialGradient id="explorerCenter" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#245A38" />
            <stop offset="100%" stopColor="#143621" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="96" fill="url(#explorerGold)" />
        <circle cx="100" cy="100" r="82" fill="url(#explorerCenter)" stroke="#F3D999" strokeWidth="2" />
        <circle cx="100" cy="100" r="74" fill="none" stroke="#D4AC6E" strokeWidth="1" opacity="0.6" />
        <text x="100" y="62" textAnchor="middle" fontSize="12" letterSpacing="2" fill="#D4AC6E" fontFamily="'IBM Plex Mono', monospace">KASHFIYOTCHI</text>
        <text x="100" y="152" textAnchor="middle" fontSize="12" letterSpacing="3" fill="#D4AC6E" fontFamily="'IBM Plex Mono', monospace">NISHONI</text>
      </svg>
      <Compass size={Math.round(size * 0.34)} strokeWidth={1.5} style={{ position: 'absolute', top: '54%', left: '50%', transform: 'translate(-50%, -50%) rotate(15deg)', color: '#FBFAF3' }} />
    </div>
  );
}

/* Ixcham versiya — profilda ism yonida ko'rinadigan kichik nishon. */
function MiniExplorerBadge({ size = 18, title }) {
  return (
    <span title={title || "Kashfiyotchi nishoni"} className="relative inline-flex items-center justify-center flex-shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="20" r="19" fill="#D4AC6E" />
        <circle cx="20" cy="20" r="15.5" fill="#1F3D2B" />
      </svg>
      <Compass size={Math.round(size * 0.52)} strokeWidth={2} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%) rotate(15deg)', color: '#FBFAF3' }} />
    </span>
  );
}

/* Yangi yutuq nishoni: binafsha-kumush rangli kitob belgisi.
   Sof SVG bo'lgani uchun tashqi rasm yoki qo'shimcha yuklanish yo'q. */
function LearningStepBadge({ size = 168 }) {
  return (
    <div className="inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="Bilimga qadam nishoni" xmlns="http://www.w3.org/2000/svg">
        <circle cx="100" cy="100" r="94" fill="#E7E0FA" />
        <circle cx="100" cy="100" r="80" fill="#F8F6FF" stroke="#9A86D4" strokeWidth="3" />
        <circle cx="100" cy="100" r="70" fill="none" stroke="#C7BCE7" strokeWidth="1.5" />
        <path d="M100 77c-14-9-29-10-43-5v44c14-5 29-4 43 5m0-44c14-9 29-10 43-5v44c-14-5-29-4-43 5m0-44v44" fill="none" stroke="#65539A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m100 46 4 8 9 1-6.5 6 1.7 9-8.2-4.5-8.2 4.5 1.7-9-6.5-6 9-1z" fill="#B8863B" />
        <text x="100" y="148" textAnchor="middle" fontSize="12" letterSpacing="2" fill="#65539A" fontFamily="'IBM Plex Mono', monospace">BILIMGA QADAM</text>
      </svg>
    </div>
  );
}

export function MiniLearningBadge({ size = 18 }) {
  return (
    <span className="inline-flex flex-shrink-0 items-center justify-center rounded-full" title="Bilimga qadam nishoni" style={{ width: size, height: size, background: '#E7E0FA', border: '1px solid #9A86D4', color: '#65539A' }}>
      <BookOpen size={Math.round(size * 0.56)} strokeWidth={2.2} />
    </span>
  );
}

/* Faol nishon — vaqti-vaqti bilan almashishi mumkin. Eski nishonlar
   (masalan Mustaqillik-35) shu ro'yxatdan olib tashlanmaydi — faqat
   yangisi ustiga qo'shiladi, shu tufayli avval olganlar hech narsa
   yo'qotmaydi. GIFT_ID — topshiriq orqali olinadigan nishon. */
const INDEPENDENCE_ID = 'mustaqillik-35';
const LEGACY_EXPLORER_ID = 'kashfiyotchi-1';
export const GIFT_ID = 'bilimga-qadam-1';
const LEARNING_BADGE_ELIGIBLE_KEY = 'upcourse_bilimga-qadam-eligible';
const learningBadgeOwnedKey = (userId) => `upcourse_bilimga-qadam-owned:${userId}`;

/* Har bir nishon turi uchun katta (modal ichidagi) ko'rinish + matnlar. */
export const GIFT_CONTENT = {
  [INDEPENDENCE_ID]: {
    Badge: IndependenceBadge,
    title: "Mustaqillik bayrami — 35 yil!",
    subtitle: "Sizga ushbu esdalik nishonini sovg'a qilamiz",
    offer: "Mustaqil O'zbekistonimizning 35 yilligi sharafiga — barcha foydalanuvchilarimizga chin qalbdan tabriklar va shu esdalik nishoni!",
  },
  [GIFT_ID]: {
    Badge: LearningStepBadge,
    title: "Bilimga qadam",
    subtitle: "Testdagi natijangiz bilan qo‘lga kiriting",
    offer: "Istalgan testni kamida 70% natija bilan yakunlang. Nishon profilingiz kolleksiyasiga qo‘shiladi.",
  },
  [LEGACY_EXPLORER_ID]: {
    Badge: ExplorerBadge,
    title: "Kashfiyotchi nishoni",
    subtitle: "Avvalgi nishon — kolleksiyada saqlanadi",
    offer: "Bu nishon endi bosh sahifada taklif qilinmaydi. Avval olgan foydalanuvchilarning kolleksiyasida va coin do‘konida saqlanadi.",
  },
};



/* Ixcham nishon — collectibleId bo'yicha mos vizualni tanlaydi. Yangi
   nishon turi qo'shilganda, shu yerga yangi "else if" qatori qo'shiladi
   — eskilari hech qachon o'chirilmaydi, shuning uchun avval olingan
   nishonlar doim to'g'ri ko'rinishda qoladi. */
export function CollectibleThumb({ collectibleId, size = 40, inline }) {
  let content;
  if (collectibleId === INDEPENDENCE_ID) content = <MiniIndependenceBadge size={size} />;
  else if (collectibleId === LEGACY_EXPLORER_ID) content = <MiniExplorerBadge size={size} />;
  else if (collectibleId === GIFT_ID) content = <MiniLearningBadge size={size} />;
  else {
    content = (
      <span className="inline-flex items-center justify-center rounded-full flex-shrink-0" style={{ width: size, height: size, background: C.goldSoft }}>
        <Award size={Math.round(size * 0.5)} style={{ color: C.gold }} />
      </span>
    );
  }
  if (inline) return <span className="inline-flex align-middle ml-1.5" style={{ verticalAlign: 'middle' }}>{content}</span>;
  return content;
}

/* Profildagi "Kolleksiyalar" bo'limi — foydalanuvchi to'plagan barcha
   nishonlarni ko'rsatadi. Faqat shu bo'lim ochilganda (Profil
   ichidan qo'lda bosilganda) ikkita yengil so'rov ketadi — sahifa
   yuklanganda yoki Profilga kirilganda avtomatik ishlamaydi. */


const RATING_BADGE_STYLE = {
  debut: { title: 'Birinchi qadam', color: '#9A6642', Icon: Award },
  bronze: { title: 'Bronza', color: '#9A6642', Icon: Medal },
  silver: { title: 'Kumush', color: '#718096', Icon: Medal },
  gold: { title: 'Oltin', color: '#B8863B', Icon: Trophy },
  platinum: { title: 'Platina', color: '#477C8A', Icon: Star },
  diamond: { title: 'Olmos', color: '#4776B5', Icon: Gem },
  legend: { title: 'Afsona', color: '#8D5CBD', Icon: Crown },
};

export function RatingBadgeCollection({ badges = [] }) {
  const uniqueBadges = Array.from(new Map(badges.map((badge) => [`${badge.season}-${badge.badge}`, badge])).values());
  if (!uniqueBadges.length) return <EmptyState text="Hozircha reyting nishonlari yoʻq. Kunlik Arenada qatnashib, birinchisini qoʻlga kiriting!" />;
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {uniqueBadges.map((badge) => {
      const meta = RATING_BADGE_STYLE[badge.badge] || RATING_BADGE_STYLE.bronze;
      const Icon = meta.Icon;
      const month = badge.season ? new Intl.DateTimeFormat('uz-UZ', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${String(badge.season).slice(0, 10)}T00:00:00Z`)) : '';
      return <article key={`${badge.season}-${badge.badge}`} className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg p-4 text-center" style={{ background: C.surface, border: `1px solid ${meta.color}55` }}>
        <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ color: meta.color, background: `${meta.color}18`, border: `1px solid ${meta.color}66` }}><Icon size={25} strokeWidth={1.8} /></span>
        <div className="text-[13px] font-medium" style={{ ...fontBody, color: C.ink }}>{meta.title} ligasi</div>
        {month && <div className="text-[11px] capitalize" style={{ ...fontMono, color: C.inkSoft }}>{month}</div>}
      </article>;
    })}
  </div>;
}

function PaperPanel({ children, className }) {
  return (
    <div className={className}>{children}</div>
  );
}

class RouteErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Bo‘limni ko‘rsatishda xatolik:', error, info);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section role="alert" className="mx-auto my-6 max-w-xl rounded-2xl border p-5 text-center" style={{ background: C.surface, borderColor: C.rule, color: C.ink }}>
        <h2 className="text-lg font-semibold" style={{ ...fontDisplay, color: C.ink }}>Bu bo‘lim ochilmadi</h2>
        <p className="mt-1 text-sm" style={{ ...fontBody, color: C.inkSoft }}>Boshqa bo‘limlarga o‘tishingiz mumkin. Qayta urinish xatoni tuzatmasa, sahifani yangilang.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => window.location.reload()} className="rounded-xl px-4 py-2 text-sm font-semibold" style={{ ...fontBody, background: C.cover, color: C.white }}>Qayta urinish</button>
          <button type="button" onClick={this.props.onHome} className="rounded-xl border px-4 py-2 text-sm font-semibold" style={{ ...fontBody, background: C.paper, borderColor: C.rule, color: C.ink }}>Bosh sahifa</button>
        </div>
      </section>
    );
  }
}

export function SearchBox({ value, onChange, placeholder, className = '' }) {
  const { theme } = useContext(ThemeContext);
  const dark = theme === 'dark';
  return (
    <div className={`relative mb-5 min-w-0 ${className}`}>
      <Search size={28} className="absolute top-1/2 -translate-y-1/2 left-2.5 rounded-full p-1.5" style={{ color: dark ? '#A9C4AF' : '#476554', background: dark ? '#303D34' : '#E8EFE9' }} />
      <input
        id="upcourse-search"
        name="search"
        type="search"
        aria-label="Qidirish"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-12 pr-4 py-3 rounded-2xl text-base outline-none transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ ...fontBody, color: C.ink, background: C.surface, border: `1px solid ${dark ? '#536D7E' : '#829AAA'}`, boxShadow: dark ? '0 4px 14px rgba(0,0,0,.14)' : '0 4px 14px rgba(31,57,76,.06)', outlineColor: dark ? '#A8CBE0' : '#286B9C' }}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute top-1/2 -translate-y-1/2 right-3.5 p-1 rounded-full"
          style={{ color: C.inkSoft }}
          aria-label="Tozalash"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

function CourseRecommendationCarousel({ items, categories, onOpen, session, onRequireAccount }) {
  const { theme } = useContext(ThemeContext);
  const dark = theme === 'dark';
  const [index, setIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [preferredId, setPreferredId] = useState(null);
  const touchStartX = useRef(null);
  const userId = session?.user?.id || null;
  const availableCategories = useMemo(() => categories.filter((entry) => items.some((item) => item.categoryId === entry.id)), [categories, items]);
  const defaultCategoryId = items.find((entry) => entry.categoryId)?.categoryId || null;
  useEffect(() => {
    try { setPreferredId(window.localStorage.getItem(`upcourse_recommendation:${userId || 'guest'}`)); }
    catch { setPreferredId(null); }
  }, [userId]);
  useEffect(() => {
    setIndex(0);
  }, [userId]);
  const savedTopic = items.find((entry) => entry.id === preferredId);
  const preferredCategoryId = items.some((entry) => entry.categoryId === preferredId) ? preferredId : savedTopic?.categoryId;
  const activeCategoryId = preferredCategoryId || defaultCategoryId || availableCategories[0]?.id;
  const categoryItems = activeCategoryId
    ? items.filter((entry) => entry.categoryId === activeCategoryId).slice(0, 6)
    : items.filter((entry) => !entry.categoryId).slice(0, 1);
  const count = categoryItems.length;
  useEffect(() => {
    if (count < 2 || menuOpen) return undefined;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), 6500);
    return () => window.clearInterval(timer);
  }, [count, activeCategoryId, menuOpen]);
  if (!count) return null;
  const item = categoryItems[index % count];
  const category = categories.find((entry) => entry.id === activeCategoryId)?.name || item.category || 'Tavsiya etilgan kurs';
  const move = (direction) => setIndex((current) => (current + direction + count) % count);
  return (
    <section aria-label="Tavsiya etilgan kurslar" className={`relative mb-4 rounded-[28px] ${menuOpen ? "z-40 overflow-visible" : "overflow-hidden"}`} style={{ background: dark ? '#29232F' : '#F1ECF3', border: `1px solid ${dark ? '#66566E' : '#CDBFD5'}`, boxShadow: dark ? '0 8px 22px rgba(0,0,0,.20)' : '0 7px 20px rgba(65,44,73,.10)' }}
      onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        if (touchStartX.current == null) return;
        const delta = event.changedTouches[0]?.clientX - touchStartX.current;
        if (delta > 42) move(-1); else if (delta < -42) move(1);
        touchStartX.current = null;
      }}
      onKeyDown={(event) => { if (event.key === 'ArrowLeft') move(-1); if (event.key === 'ArrowRight') move(1); }}
    >
      <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-label="Tavsiya kursini almashtirish" aria-expanded={menuOpen} aria-controls="recommendation-picker" className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2" style={{ color: dark ? '#C4A6D3' : '#765185', background: dark ? '#3A3040' : '#E6DAEB', border: `1px solid ${dark ? '#685574' : '#CDBFD5'}`, outlineColor: '#9B78AA' }} title="Tavsiya kursini almashtirish"><Repeat2 size={13} /></button>
      {menuOpen && <div id="recommendation-picker" className="absolute right-2 top-11 z-30 w-[min(310px,calc(100%-16px))] rounded-lg p-3 shadow-xl" style={{ background: C.surface, border: `1px solid ${C.rule}` }}>
        <>
          <div className="mb-2 text-[10px] uppercase tracking-wider" style={{ ...fontMono, color: C.gold }}>Kursni tanlang</div>
          <div className="max-h-56 space-y-1 overflow-y-auto">
            {availableCategories.map((entry) => <button key={entry.id} type="button" onClick={() => {
              setIndex(0);
              setPreferredId(entry.id);
              try { window.localStorage.setItem(`upcourse_recommendation:${userId || 'guest'}`, entry.id); } catch { /* local storage ixtiyoriy */ }
              setMenuOpen(false);
            }} className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs" style={{ ...fontBody, color: entry.id === activeCategoryId ? (dark ? '#D1B9DC' : '#684579') : C.ink, background: entry.id === activeCategoryId ? (dark ? '#3A3040' : '#E6DAEB') : 'transparent' }}>
              <span className="min-w-0 truncate">{entry.name}</span>{entry.id === activeCategoryId && <Check size={14} className="shrink-0" />}
            </button>)}
          </div>
        </>
      </div>}
      <div className="flex min-h-[126px] items-stretch gap-3 p-3 sm:gap-4 sm:p-4">
        <div className="relative flex w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-xl sm:w-[96px]" aria-hidden="true" style={{ background: dark ? '#3A3040' : '#E6DAEB' }}>
          <span className="absolute -right-5 -top-6 h-16 w-16 rounded-full" style={{ background: dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.28)' }} />
          <BookOpen size={34} strokeWidth={1.8} style={{ color: dark ? '#C4A6D3' : '#765185' }} />
          <span className="absolute bottom-2 left-2 right-2 h-1 rounded-full" style={{ background: dark ? '#A98BB8' : '#AA8BB6' }} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <div className="mb-1 flex items-center gap-2"><span className="text-[9px] font-semibold uppercase tracking-[.17em]" style={{ ...fontMono, color: dark ? '#D1B9DC' : '#684579' }}>Siz uchun tavsiya</span>{count > 1 && <span className="text-[10px]" style={{ ...fontMono, color: C.inkSoft }}>{index + 1}/{count}</span>}</div>
          <div className="truncate text-[11px]" style={{ ...fontBody, color: C.inkSoft }}>{category}</div>
          <div className="mt-0.5 line-clamp-2 text-[14px] font-semibold leading-snug sm:text-[15px]" style={{ ...fontBody, color: C.ink }}>{item.title}</div>
          <button type="button" onClick={() => onOpen(item.id)} className="mt-2 inline-flex w-fit items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2" style={{ ...fontBody, color: dark ? '#F2EAF5' : '#FFFFFF', background: dark ? '#765F80' : '#765185', outlineColor: '#9B78AA' }}>Mavzuni ochish <ChevronRight size={13} /></button>
        </div>
        {count > 1 && <div className="flex shrink-0 flex-col items-center justify-center gap-2"><button type="button" onClick={() => move(-1)} aria-label="Oldingi tavsiya" className="flex h-8 w-8 items-center justify-center rounded-full" style={{ color: dark ? '#D1B9DC' : '#765185', border: `1px solid ${dark ? '#685574' : '#CDBFD5'}`, background: dark ? '#3A3040' : '#E6DAEB' }}><ChevronRight size={16} className="rotate-180" /></button><button type="button" onClick={() => move(1)} aria-label="Keyingi tavsiya" className="flex h-8 w-8 items-center justify-center rounded-full" style={{ color: dark ? '#F2EAF5' : '#684579', border: `1px solid ${dark ? '#685574' : '#CDBFD5'}`, background: dark ? '#55425E' : '#E6DAEB' }}><ChevronRight size={16} /></button></div>}
      </div>
      {count > 1 && <div className="flex justify-center gap-1.5 pb-2.5" aria-hidden="true">{categoryItems.map((entry, dot) => <span key={entry.id} className="h-1 rounded-full transition-all" style={{ width: dot === index ? 18 : 5, background: dot === index ? (dark ? '#A9C4AF' : '#789481') : (dark ? '#58665B' : '#CCD7CC') }} />)}</div>}
    </section>
  );
}

export function SectionHeading({ eyebrow, title }) {
  return (
    <div className="mb-6">
      <div className="text-xs tracking-[0.2em] uppercase mb-1" style={{ ...fontMono, color: C.gold }}>{eyebrow}</div>
      <h2 className="text-2xl sm:text-3xl" style={{ ...fontDisplay, color: C.ink, fontWeight: 600 }}>{title}</h2>
    </div>
  );
}

export function BrowseHeading({ eyebrow, title, icon: Icon = BookOpen, kind = 'course' }) {
  const { theme } = useContext(ThemeContext);
  const tone = getBrowseTone(kind, theme);
  return <div className="mb-3 flex min-w-0 items-center gap-3" aria-label={`${eyebrow} · ${title}`}>
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl" style={{ color: tone.color, background: tone.soft, border: `1px solid ${tone.line}` }}><Icon size={17} /></span>
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"><span className="inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ ...fontMono, color: tone.color, background: tone.soft, border: `1px solid ${tone.line}` }}>{eyebrow}</span><h2 className="text-lg font-semibold leading-none" style={{ ...fontBody, color: C.ink }}>{title}</h2></div>
  </div>;
}

/* Kurs/test/profil/jonli xona uchun universal "Ulashish" tugmasi.
   Qurilmada Web Share qo'llab-quvvatlansa (mobil brauzerlarning
   aksariyati) — tizim ulashish oynasini ochadi (Telegram, WhatsApp va h.k.
   to'g'ridan-to'g'ri chiqadi). Aks holda havola clipboard'ga nusxalanadi. */
export function ShareButton({ url, title, small, onShareToFollowers }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  async function shareExternal() {
    setOpen(false);
    if (!url) return;
    if (canUseNativeShare()) {
      try {
        await navigator.share({ url, title: title || 'UpCourse Uz' });
        return;
      } catch (e) { /* foydalanuvchi ulashish oynasini bekor qilgan bo'lishi mumkin */ }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) { /* clipboard mavjud bo'lmasa e'tiborsiz qoldiriladi */ }
  }

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        onClick={onShareToFollowers ? () => setOpen((value) => !value) : shareExternal}
        aria-label="Havolani ulashish"
        aria-expanded={onShareToFollowers ? open : undefined}
        className={`inline-flex items-center gap-1.5 rounded-full focus-visible:outline focus-visible:outline-2 ${small ? 'text-xs px-2.5 py-1.5' : 'text-[13px] px-3 py-1.5'}`}
        style={{ ...fontBody, color: C.inkSoft, border: `1px solid ${C.rule}`, outlineColor: C.gold }}
      >
        <Share2 size={small ? 12 : 13} />
        {copied ? 'Nusxalandi ✓' : 'Ulashish'}
      </button>
      {open && onShareToFollowers && (
        <div className="absolute right-0 top-full z-30 mt-2 min-w-48 overflow-hidden rounded-xl border p-1.5 shadow-xl" style={{ background: C.surface, borderColor: C.rule }}>
          <button type="button" onClick={shareExternal} className="block w-full rounded-lg px-3 py-2.5 text-left text-sm" style={{ ...fontBody, color: C.ink }}>Havolani ulashish</button>
          <button type="button" onClick={() => { setOpen(false); onShareToFollowers(); }} className="block w-full rounded-lg px-3 py-2.5 text-left text-sm" style={{ ...fontBody, color: C.ink }}>Kuzatuvchilarga yuborish</button>
        </div>
      )}
    </div>
  );
}

// Windows desktop browsers can expose Web Share while delegating to the
// operating-system share sheet. That sheet can hang indefinitely when its
// contacts/apps are still loading, so keep desktop sharing inside the page.
export function canUseNativeShare() {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/* ShareButton bilan bir xil mantiq, lekin ⋮ menyu ichidan (alohida
   ko'rinadigan tugmasiz) chaqirish uchun — masalan kartochka menyusidagi
   "Ulashish" bandi. */
export async function shareItem(url, title, text) {
  if (!url) return;
  if (canUseNativeShare()) {
    try {
      await navigator.share({ url, title: title || 'UpCourse Uz', ...(text ? { text } : {}) });
      return;
    } catch (e) { /* foydalanuvchi ulashish oynasini bekor qilgan bo'lishi mumkin */ }
  }
  try {
    await navigator.clipboard.writeText(text ? `${text}\n${url}` : url);
    window.alert(text ? 'Natija va havola nusxalandi!' : 'Havola nusxalandi!');
  } catch (e) { /* clipboard mavjud bo'lmasa e'tiborsiz qoldiriladi */ }
}


export function EmptyState({ text, cta }) {
  return (
    <div className="py-10 text-center border border-dashed rounded-sm" style={{ borderColor: C.rule, color: C.inkSoft }}>
      <p style={{ ...fontBody }} className="mb-1">{text}</p>
      {cta && <p className="text-[15px]" style={{ ...fontBody }}>{cta}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  YouTube video — embedded only after the user clicks play, so it    */
/*  never affects page-load speed. Uses YouTube's own embedded player, */
/*  which already has fullscreen, a scrub bar, and play/pause built in. */
/* ------------------------------------------------------------------ */







/* Renders course text line-by-line: a blank line starts a new paragraph,
   consecutive lines within a paragraph keep their line breaks (so numbered
   lists like "1." / "2." stay on separate lines), and a line that's just
   "{{video}}" is replaced with the video player exactly where it was typed —
   whether it's separated by one Enter or a blank line. */


export function TextField({ label, value, onChange, placeholder, textarea, rows }) {
  const common = {
    value,
    onChange: (e) => onChange(e.target.value),
    placeholder,
    className: 'w-full bg-transparent outline-none py-2 text-base',
    style: { ...fontBody, color: C.ink, borderBottom: `1px solid ${C.rule}` },
  };
  return (
    <label className="block mb-4">
      <span className="block text-xs mb-1 tracking-wide uppercase" style={{ ...fontMono, color: C.inkSoft }}>{label}</span>
      {textarea ? <textarea rows={rows || 4} {...common} /> : <input type="text" {...common} />}
    </label>
  );
}

export function GhostButton({ children, onClick, icon: Icon, type, disabled }) {
  return (
    <button
      type={type || 'button'}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-sm text-[15px] transition-colors focus-visible:outline focus-visible:outline-2 disabled:opacity-50 disabled:cursor-not-allowed"
      style={{ ...fontBody, color: C.accent, border: `1px solid ${C.accent}`, outlineColor: C.gold }}
    >
      {Icon && <Icon size={15} />}
      {children}
    </button>
  );
}

export function SolidButton({ children, onClick, icon: Icon, type, disabled }) {
  return (
    <button
      type={type || 'button'}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-sm text-[15px] font-medium transition-opacity focus-visible:outline focus-visible:outline-2 disabled:opacity-40"
      style={{ ...fontBody, color: C.white, background: C.cover, outlineColor: C.gold }}
    >
      {Icon && <Icon size={15} />}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Sohalar (Categories) — shared between Kurslar and Testlar          */
/* ------------------------------------------------------------------ */

function AddCategoryForm({ onAdd, onDone }) {
  const [name, setName] = useState('');

  async function submit() {
    if (!name.trim()) return;
    const ok = await onAdd({ name: name.trim() });
    if (ok) onDone();
  }

  return (
    <div className="mt-6 p-5 rounded-sm" style={{ background: C.surface, border: `1px solid ${C.rule}` }}>
      <TextField label="Soha nomi" value={name} onChange={setName} placeholder="Masalan: Marketing, Huquqshunoslik, Dasturlash" />
      <div className="flex gap-3 mt-2">
        <SolidButton onClick={submit} icon={Check}>Sohani saqlash</SolidButton>
        <GhostButton onClick={onDone} icon={X}>Bekor qilish</GhostButton>
      </div>
    </div>
  );
}

export function RenameCategoryModal({ category, onSave, onCancel }) {
  const [name, setName] = useState(category.name);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(20,30,20,0.55)' }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm p-6 rounded-sm"
        style={{ background: C.surface, border: `1px solid ${C.rule}`, boxShadow: '0 12px 32px rgba(0,0,0,0.25)' }}
      >
        <div className="text-xs uppercase tracking-wide mb-2" style={{ ...fontMono, color: C.gold }}>Sohani tahrirlash</div>
        <TextField label="Soha nomi" value={name} onChange={setName} />
        <div className="flex gap-3 mt-2">
          <SolidButton onClick={() => onSave(name)} icon={Check}>Saqlash</SolidButton>
          <GhostButton onClick={onCancel} icon={X}>Bekor qilish</GhostButton>
        </div>
      </div>
    </div>
  );
}

export function CategoryGrid({ categories, itemsByCategory, itemLabel, onSelect, renameCategory, deleteCategory, isAdmin, userId, featuredCategoryId, shareParam, onShareCategory }) {
  const { theme } = useContext(ThemeContext);
  const [renaming, setRenaming] = useState(null);

  return (
    <div>
      {categories.length === 0 ? (
        <EmptyState text="Hozircha soha qoʻshilmagan." />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
          {categories.map((cat, i) => {
            const count = itemsByCategory[cat.id] || 0;
            const cardKind = itemLabel === 'mavzu' ? 'area' : ['area', 'test', 'course'][i % 3];
            return (
              <div
                key={cat.id}
                className="relative min-w-0 group flex items-start justify-between gap-2 p-3.5 sm:p-4 rounded-3xl cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md"
                style={getBrowseCardStyle(theme, cardKind)}
                onClick={() => onSelect(cat.id)}
              >
                <div className="flex items-start min-w-0">
                  <EntryNumber icon={itemLabel === 'mavzu' ? BookOpen : ListChecks} kind={cardKind} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="font-medium text-base truncate" style={{ ...fontBody, color: C.ink }}>{cat.name}</div>
                      {cat.id === featuredCategoryId && <span className="flex-shrink-0 rounded-full px-2 py-0.5 text-[9px] uppercase tracking-wide" style={{ ...fontMono, color: C.cover, background: C.goldSoft }}>Tavsiya</span>}
                    </div>
                    <div className="mt-1 text-xs" style={{ ...fontBody, color: C.inkSoft }}>{count} ta {itemLabel}</div>
                    <AuthorLine authorId={cat.authorId} authorName={cat.author} className={shareParam ? "text-xs mt-1 pr-8" : "text-xs mt-1"} />
                  </div>
                </div>
                <div className="flex items-center flex-shrink-0 gap-1">
                  {(isAdmin || cat.authorId === userId) && (
                    <ItemMenu actions={[
                      { label: 'Nomini oʻzgartirish', icon: Pencil, onClick: () => setRenaming(cat) },
                      ...(isAdmin ? [{ label: 'Oʻchirish', icon: Trash2, danger: true, onClick: () => deleteCategory(cat.id, cat.name) }] : []),
                    ]} />
                  )}
                  <ChevronRight size={16} style={{ color: C.gold }} />
                </div>
                {shareParam && (
                  <button type="button" aria-label={`${cat.name} sohasini ulashish`} title="Sohani ulashish" onClick={(event) => { event.stopPropagation(); if (onShareCategory) onShareCategory(cat); else shareItem(buildShareUrl({ [shareParam]: cat.id }), cat.name); }} className="absolute bottom-2 right-2 inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-black/5 focus-visible:outline focus-visible:outline-2" style={{ color: C.inkSoft, outlineColor: C.gold }}><Share2 size={12} /></button>
                )}
              </div>
            );
          })}
        </div>
      )}


      {renaming && (
        <RenameCategoryModal
          category={renaming}
          onCancel={() => setRenaming(null)}
          onSave={async (newName) => {
            const ok = await renameCategory(renaming.id, renaming.name, newName);
            if (ok) setRenaming(null);
            return ok;
          }}
        />
      )}
    </div>
  );
}
export function AddCourseForm({ categories, lockedCategoryId, initialCategoryName, onSubmit, onDone, onView }) {
  const [categoryName, setCategoryName] = useState(initialCategoryName || '');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [newId, setNewId] = useState(null);

  if (newId) {
    return (
      <div className="mt-6 p-6 rounded-sm text-center" style={{ background: C.surface, border: `1px solid ${C.accent}` }}>
        <Check size={22} style={{ color: C.accent }} className="mx-auto mb-2" />
        <div className="text-base mb-1" style={{ ...fontBody, color: C.ink }}>Mavzungiz yuborildi!</div>
        <div className="text-[15px] mb-4" style={{ ...fontBody, color: C.inkSoft }}>
          {visibility === 'private'
            ? 'Maxfiy saqlandi. Siz va havola orqali taklif qilgan doʻstlaringiz koʻra oladi.'
            : 'Hozircha faqat sizga koʻrinadi. Administrator tekshirib tasdiqlagach, u hammaga ochiq boʻladi.'}
        </div>
        <div className="flex gap-3 justify-center">
          <SolidButton onClick={() => onView(newId)} icon={ChevronRight}>Koʻrish</SolidButton>
          <GhostButton onClick={onDone} icon={X}>Yopish</GhostButton>
        </div>
      </div>
    );
  }

  async function submit() {
    if (!title.trim() || !content.trim()) return;
    if (!lockedCategoryId && !categoryName.trim()) return;
    const payload = lockedCategoryId
      ? { categoryId: lockedCategoryId, title: title.trim(), summary: '', content: content.trim(), videoUrl: videoUrl.trim(), visibility }
      : { categoryName: categoryName.trim(), title: title.trim(), summary: '', content: content.trim(), videoUrl: videoUrl.trim(), visibility };
    const id = await onSubmit(payload);
    if (id) setNewId(id);
  }

  return (
    <div className="mt-6 p-5 rounded-sm" style={{ background: C.surface, border: `1px solid ${C.rule}` }}>
      {!lockedCategoryId && (
        <TextField label="Soha nomi" value={categoryName} onChange={setCategoryName} placeholder="Sohaga nom bering" />
      )}
      <TextField label="Mavzu nomi" value={title} onChange={setTitle} placeholder="Mavzuga nom bering" />
      <TextField label="Dars matni" value={content} onChange={setContent} placeholder="Matn kiriting" textarea rows={7} />
      <TextField label="YouTube video havolasi (ixtiyoriy)" value={videoUrl} onChange={setVideoUrl} placeholder="https://www.youtube.com/watch?v=..." />
      <VisibilityToggle value={visibility} onChange={setVisibility} />
      <div className="flex gap-3 mt-2">
        <SolidButton onClick={submit} icon={Check}>Yuborish</SolidButton>
        <GhostButton onClick={onDone} icon={X}>Bekor qilish</GhostButton>
      </div>
    </div>
  );
}

export function VisibilityToggle({ value, onChange, accent = C.cover, accentSoft = C.surface }) {
  return (
    <div className="mb-3">
      <div className="text-xs mb-1.5 uppercase tracking-wide" style={{ ...fontMono, color: C.inkSoft }}>Koʻrinishi</div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onChange('private')}
          className="flex-1 flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-[14px] transition-colors focus-visible:outline focus-visible:outline-2"
          style={{
            ...fontBody,
            color: value === 'private' ? C.white : C.ink,
            background: value === 'private' ? accent : accentSoft,
            border: `1px solid ${value === 'private' ? accent : C.rule}`,
            outlineColor: C.gold,
            fontWeight: value === 'private' ? 600 : 400,
          }}
        >
          <Lock size={15} /> Maxfiy
        </button>
        <button
          type="button"
          onClick={() => onChange('public')}
          className="flex-1 flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-[14px] transition-colors focus-visible:outline focus-visible:outline-2"
          style={{
            ...fontBody,
            color: value === 'public' ? C.white : C.ink,
            background: value === 'public' ? accent : accentSoft,
            border: `1px solid ${value === 'public' ? accent : C.rule}`,
            outlineColor: C.gold,
            fontWeight: value === 'public' ? 600 : 400,
          }}
        >
          <Users size={15} /> Ommaviy
        </button>
      </div>
      <div className="text-xs mt-1.5" style={{ ...fontBody, color: C.inkSoft }}>
        {value === 'private'
          ? 'Faqat siz va havola orqali taklif qilgan doʻstlaringiz koʻra oladi.'
          : 'Ommaviy qilish uchun administrator tasdiqlashi kerak.'}
      </div>
    </div>
  );
}

export function EditCourseForm({ course, onSave, onDone }) {
  const [title, setTitle] = useState(course.title);
  const [content, setContent] = useState(course.content);
  const [videoUrl, setVideoUrl] = useState(course.videoUrl || '');

  async function submit() {
    if (!title.trim() || !content.trim()) return;
    const ok = await onSave({ categoryId: course.categoryId, title: title.trim(), summary: course.summary || '', content: content.trim(), videoUrl: videoUrl.trim() });
    if (ok) onDone();
  }

  return (
    <div className="mt-6 p-5 rounded-sm" style={{ background: C.surface, border: `1px solid ${C.rule}` }}>
      <TextField label="Mavzu nomi" value={title} onChange={setTitle} />
      <TextField label="Dars matni" value={content} onChange={setContent} placeholder="Matn kiriting" textarea rows={7} />
      <TextField label="YouTube video havolasi (ixtiyoriy)" value={videoUrl} onChange={setVideoUrl} placeholder="https://www.youtube.com/watch?v=..." />
      <div className="flex gap-3 mt-2">
        <SolidButton onClick={submit} icon={Check}>Saqlash</SolidButton>
        <GhostButton onClick={onDone} icon={X}>Bekor qilish</GhostButton>
      </div>
    </div>
  );
}

export function PinnedAddButton({ icon: Icon, label, onClick }) {
  const { theme } = useContext(ThemeContext);
  const kind = Icon === BookOpen ? 'course' : 'test';
  const tone = getBrowseTone(kind, theme);
  return (
    <div className="pointer-events-none fixed right-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 md:bottom-5">
      <button type="button" onClick={onClick} aria-label={label} title={label} className="pointer-events-auto inline-flex h-12 items-center gap-2.5 rounded-xl border px-4 text-xs font-semibold transition-colors hover:brightness-105 focus-visible:outline focus-visible:outline-2" style={{ ...fontBody, color: tone.color, background: tone.soft, borderColor: tone.line, outlineColor: C.gold, boxShadow: theme === 'dark' ? '0 5px 14px rgba(0,0,0,.18)' : '0 4px 12px rgba(31,61,43,.10)' }}>
        <span className="relative inline-flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: theme === 'dark' ? '#25352B' : '#FBFAF3', color: tone.color }}><Icon size={15} /><Plus size={9} className="absolute -right-0.5 -top-0.5 rounded-full" style={{ background: tone.soft, color: tone.color }} /></span>
        {label}
      </button>
    </div>
  );
}

function CoursesView({ profile, courses, categories, updateCourse, deleteCourse, renameCategory, deleteCategory, onGoToCommunity, onOpenTasks, onOpenTest, onReadingChange, isAdmin, session, onRequireAccount, initialOpenId, initialCategoryId, ensureCourseContent, isLoading, learningTaskComplete, pausedTests, onResumePausedTest, onPausedTestVisibilityChange, onShareToFollowers }) {
  const { theme } = useContext(ThemeContext);
  const [categoryId, setCategoryId] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [loadingCourseId, setLoadingCourseId] = useState(null);
  const [courseLoadErrorId, setCourseLoadErrorId] = useState(null);
  const [query, setQuery] = useState('');
  const [cpMode, setCpMode] = useState('home');
  const { pushNav, back } = useContext(NavContext);
  const goCategory = (id) => { setCategoryId(id); pushNav(() => setCategoryId(null)); };
  const loadCourseContent = (id) => {
    setCourseLoadErrorId(null);
    if (!ensureCourseContent || courses.find((course) => course.id === id)?.content !== undefined) {
      setLoadingCourseId(null);
      return;
    }
    setLoadingCourseId(id);
    Promise.resolve(ensureCourseContent(id)).then((loaded) => {
      setLoadingCourseId((current) => current === id ? null : current);
      if (!loaded) setCourseLoadErrorId(id);
    }).catch(() => {
      setLoadingCourseId((current) => current === id ? null : current);
      setCourseLoadErrorId(id);
    });
  };
  const goCourse = (id) => { setOpenId(id); loadCourseContent(id); pushNav(() => setOpenId(null)); };
  const goEdit = (id) => { setEditId(id); loadCourseContent(id); pushNav(() => setEditId(null)); };

  const myId = session?.user?.id;
  const approved = courses.filter((c) => c.status === 'approved');
  const approvedCategories = categories.filter((c) => c.status !== 'pending' || approved.some((course) => course.categoryId === c.id));
  const fallbackCourse = approved.find((course) => course.id === FEATURED_COURSE_FALLBACK.id);
  const fallbackCategoryId = approvedCategories.find((category) => category.name === FEATURED_COURSE_FALLBACK.category)?.id || null;
  const recommendationItems = fallbackCourse
    ? [fallbackCourse, ...approved.filter((course) => course.id !== fallbackCourse.id)]
    : approved.length
      ? approved
      : [{ ...FEATURED_COURSE_FALLBACK, categoryId: fallbackCategoryId }];
  const viewable = isAdmin ? courses : courses.filter((c) => c.status === 'approved' || c.authorId === myId);
  /* To'liq courses ro'yxatidan qidiramiz — shu tufayli ulashilgan havola
     orqali kirilgan tekshirilmoqda/xususiy kurs ham (muallifi/admin
     bo'lmasa ham) ochiladi (ensureCourseContent ID bo'yicha to'g'ridan-
     to'g'ri yuklab, courses ro'yxatiga qo'shib qo'yadi). */
  const active = courses.find((c) => c.id === openId);
  const isMine = active?.authorId === myId;
  const editing = approved.find((c) => c.id === editId);
  const activeCategory = categories.find((c) => c.id === categoryId);
  const inCategory = approved.filter((c) => c.categoryId === categoryId);
  const q = query.trim().toLowerCase();

  /* Ulashilgan havola orqali kirilgan bo'lsa (?course=ID), shu kursni
     avtomatik ochamiz — faqat ilk yuklanganda, bitta marta. Statusidan
     qat'i nazar ochishga urinib ko'ramiz. Havola bo'lmasa, oxirgi
     saqlangan pozitsiyani (ochiq kurs yoki kirilgan soha) tiklaymiz —
     refresh qilinganda shu yerda qolish uchun. */
  useEffect(() => {
    if (initialOpenId) goCourse(initialOpenId);
    else if (initialCategoryId) goCategory(initialCategoryId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Joriy holatni (qaysi kurs yoki soha ochiq) sessionStorage'ga yozib
     boramiz. Agar keyinchalik shu kurs/soha o'chirilgan bo'lsa, "active"/
     "activeCategory" topilmay qoladi va sahifa shunchaki oddiy ro'yxatga
     qaytadi — xatolik chiqmaydi (yuqorida ham xuddi shunday ishlaydi). */
  useEffect(() => {
    writePosition({ kurslar: { openId, categoryId } });
  }, [openId, categoryId]);

  const matchedCategories = q ? approvedCategories.filter((cat) => cat.name.toLowerCase().includes(q) && approved.some((c) => c.categoryId === cat.id)) : [];
  const matchedCourses = q ? approved.filter((c) => c.title.toLowerCase().includes(q) || (c.summary || '').toLowerCase().includes(q)) : [];
  const isSearching = q.length > 0;
  const noSearchResults = isSearching && matchedCategories.length === 0 && matchedCourses.length === 0;

  useEffect(() => {
    if (onReadingChange) onReadingChange(!!active || cpMode === 'player');
    return () => { if (onReadingChange) onReadingChange(false); };
  }, [active, cpMode, onReadingChange]);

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
        {editing.content === undefined ? (
          courseLoadErrorId === editing.id
            ? <CourseContentLoadError onRetry={() => loadCourseContent(editing.id)} />
            : <SectionLoading label="Mavzu yuklanmoqda…" compact />
        ) : (
          <EditCourseForm course={editing?.pendingEdit ? { ...editing, ...editing.pendingEdit } : editing} onSave={(data) => updateCourse(editing.id, data, editing.title, editing)} onDone={back} />
        )}
      </div>
    );
  }

  if (active) {
    return (
      <div className="px-1 sm:px-0">
        <button
          onClick={back}
          className="inline-flex items-center gap-1 text-[15px] mb-5 focus-visible:outline focus-visible:outline-2"
          style={{ ...fontBody, color: C.inkSoft, outlineColor: C.gold }}
        >
          <ArrowLeft size={15} /> {activeCategory ? activeCategory.name : 'Barcha mavzular'}
        </button>
        {active.status === 'pending' && (
          <div className="flex items-center gap-2 text-xs mb-3 px-3 py-2 rounded-sm" style={{ ...fontMono, color: C.gold, background: C.cover, width: 'fit-content' }}>
            <Clock3 size={13} /> Tekshirilmoqda — hozircha faqat sizga koʻrinadi
          </div>
        )}
        {isAdmin && active.pendingRevision && (
          <div className="flex items-center gap-2 text-xs mb-3 px-3 py-2 rounded-sm" style={{ ...fontMono, color: C.gold, background: C.cover, width: 'fit-content' }}>
            <Clock3 size={13} /> Muallif tahriri — tasdiqlansa saytdagi amaldagi nusxa yangilanadi
          </div>
        )}
        {isMine && active.pendingEdit && (
          <div className="flex items-center gap-2 text-xs mb-3 px-3 py-2 rounded-sm" style={{ ...fontMono, color: C.gold, background: C.cover, width: 'fit-content' }}>
            <Clock3 size={13} /> Tahrir tasdiq kutilmoqda — ommaviy nusxa hozircha o‘zgarishsiz
          </div>
        )}
        {active.status === 'private' && (
          <div className="flex items-center gap-2 text-xs mb-3 px-3 py-2 rounded-sm" style={{ ...fontMono, color: C.gold, background: C.cover, width: 'fit-content' }}>
            <Lock size={13} /> Maxfiy — faqat siz va havola orqali taklif qilgan doʻstlaringiz koʻradi
          </div>
        )}
        <div className="flex items-start justify-between gap-3 mb-4">
          <h3 className="text-2xl sm:text-3xl min-w-0" style={{ ...fontDisplay, color: C.ink, fontWeight: 600 }}>{active.title}</h3>
          <div className="flex-shrink-0 mt-1">
            <ShareButton url={buildShareUrl({ course: active.id })} title={active.title} onShareToFollowers={isMine && onShareToFollowers ? () => onShareToFollowers('course', active) : undefined} />
          </div>
        </div>
        {active.content === undefined ? (
          courseLoadErrorId === active.id
            ? <CourseContentLoadError onRetry={() => loadCourseContent(active.id)} />
            : <SectionLoading label="Mavzu yuklanmoqda…" compact />
        ) : (
          <Suspense fallback={<SectionLoading label="Mavzu yuklanmoqda…" compact />}>
            <DeferredCourseBody content={active.content} videoUrl={active.videoUrl} />
          </Suspense>
        )}
        <Suspense fallback={<SectionLoading label="Mavzuga tegishli testlar yuklanmoqda…" compact />}>
          <CourseLinkedTestsView
            courseId={active.id}
            categoryId={active.categoryId}
            courseAuthorId={active.authorId}
            userId={session?.user?.id}
            isAdmin={isAdmin}
            onOpenTest={onOpenTest}
          />
        </Suspense>
      </div>
    );
  }

  if (openId && loadingCourseId === openId) {
    return <SectionLoading label="Mavzu yuklanmoqda…" compact />;
  }

  if (openId && courseLoadErrorId === openId) {
    return <CourseContentLoadError onRetry={() => loadCourseContent(openId)} />;
  }

  if (!categoryId) {
    return (
      <div>
        <Suspense fallback={<SectionLoading label="Kurslar yuklanmoqda…" compact />}>
          <CoursePlatform session={session} profile={profile} categories={approvedCategories} isAdmin={isAdmin} onModeChange={setCpMode} onRequireAccount={onRequireAccount} />
        </Suspense>
        {cpMode === 'home' && (
        <div className="mt-12">
        <PinnedAddButton icon={BookOpen} label="Mavzu qoʻshish" onClick={() => onGoToCommunity('kurslar')} />
        {!!pausedTests?.length && <Suspense fallback={null}><PausedTestsPanel attempts={pausedTests} onResume={onResumePausedTest} onVisibilityChange={onPausedTestVisibilityChange} /></Suspense>}
        <div className="flex items-stretch gap-2 mb-5">
          <SearchBox className="flex-1 !mb-0" value={query} onChange={setQuery} placeholder="Mavzu yoki soha nomi boʻyicha qidirish..." />
          <button
            type="button"
            onClick={onOpenTasks}
            aria-label={`Topshiriqlar va sovg‘a. ${learningTaskComplete ? '1/1 bajarildi' : '0/1 bajarildi'}`}
            title="Topshiriqlar va sovg‘a"
            className="relative flex h-[50px] w-[54px] flex-shrink-0 items-center justify-center rounded-2xl focus-visible:outline focus-visible:outline-2"
            style={{ background: 'linear-gradient(145deg,#FFF3D5,#FFE5EE)', color: '#BE7850', border: '1px solid #F0D8CA', outlineColor: '#E6B7A5', boxShadow: '0 5px 13px rgba(174,121,101,.12)' }}
          >
            <ListChecks size={23} strokeWidth={2.2} />
            <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full px-1 text-[8px] font-bold" style={{ ...fontMono, background: C.cover, color: C.goldSoft, border: `1px solid ${C.surface}` }}>{learningTaskComplete ? '1/1' : '0/1'}</span>
            <Gift size={12} strokeWidth={2.4} className="absolute bottom-[5px] right-[5px] rounded-sm" style={{ color: C.cover, background: C.goldSoft }} />
          </button>
        </div>
        {isLoading ? (
          <div aria-busy="true" aria-label="Mavzular yuklanmoqda" className="grid sm:grid-cols-2 gap-3 sm:gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="p-3 sm:p-4 rounded-sm" style={{ background: C.surface, border: `1px solid ${C.rule}` }}>
                <div className="h-4 rounded-sm" style={{ background: C.rule, width: `${58 + (i % 3) * 12}%`, opacity: 0.6 }} />
                <div className="h-3 rounded-sm mt-2.5" style={{ background: C.rule, width: '42%', opacity: 0.45 }} />
                <div className="h-3 rounded-sm mt-1.5" style={{ background: C.rule, width: '60%', opacity: 0.35 }} />
              </div>
            ))}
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
                      const count = approved.filter((c) => c.categoryId === cat.id).length;
                      return (
                        <div
                          key={cat.id}
                          className="min-w-0 flex items-start justify-between gap-2 p-4 rounded-sm cursor-pointer transition-transform hover:-translate-y-0.5"
                          style={{ background: C.surface, border: `1px solid ${C.rule}` }}
                          onClick={() => goCategory(cat.id)}
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-base truncate" style={{ ...fontBody, color: C.ink }}>{cat.name}</div>
                            <div className="text-xs mt-1" style={{ ...fontMono, color: C.gold }}>{count} ta mavzu</div>
                            <AuthorLine authorId={cat.authorId} authorName={cat.author} className="text-xs mt-1" />
                          </div>
                          <ChevronRight size={16} style={{ color: C.gold, flexShrink: 0 }} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {matchedCourses.length > 0 && (
                <div>
                  <div className="text-xs uppercase tracking-wide mb-2" style={{ ...fontMono, color: C.inkSoft }}>Mavzular</div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {matchedCourses.map((c) => (
                      <div
                        key={c.id}
                        className="min-w-0 group flex items-start justify-between gap-2 p-4 rounded-sm cursor-pointer transition-transform hover:-translate-y-0.5"
                        style={{ background: C.surface, border: `1px solid ${C.rule}` }}
                        onClick={() => goCourse(c.id)}
                      >
                        <div className="min-w-0">
                          <div className="text-xs uppercase tracking-wide mb-0.5 truncate" style={{ ...fontMono, color: C.gold }}>
                            {categories.find((cat) => cat.id === c.categoryId)?.name || ''}
                          </div>
                          <div className="font-medium text-base truncate" style={{ ...fontBody, color: C.ink }}>{c.title}</div>
                          {c.summary && <div className="text-[15px] mt-1 line-clamp-2" style={{ ...fontBody, color: C.inkSoft }}>{c.summary}</div>}
                        </div>
                        <ChevronRight size={16} style={{ color: C.gold, flexShrink: 0 }} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          <>
          <BrowseHeading icon={BookOpen} kind="course" eyebrow={`${approvedCategories.filter((cat) => approved.some((c) => c.categoryId === cat.id)).length} ta soha`} title="Mavzular kutubxonasi" />
          <CategoryGrid
            categories={approvedCategories.filter((cat) => approved.some((c) => c.categoryId === cat.id))}
            itemsByCategory={approved.reduce((acc, c) => { acc[c.categoryId] = (acc[c.categoryId] || 0) + 1; return acc; }, {})}
            itemLabel="mavzu"
            onSelect={goCategory}
            renameCategory={renameCategory}
            deleteCategory={deleteCategory}
            isAdmin={isAdmin}
            userId={session?.user?.id}
            featuredCategoryId={null}
            shareParam="courseCategory"
            onShareCategory={onShareToFollowers ? (cat) => onShareToFollowers('course_category', cat) : undefined}
          />
          </>
        )}
        </div>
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
      <SectionHeading eyebrow={`${inCategory.length} ta mavzu`} title={activeCategory ? activeCategory.name : 'Kurslar'} />
      <PinnedAddButton icon={BookOpen} label="Mavzu qoʻshish" onClick={() => onGoToCommunity('kurslar', activeCategory ? activeCategory.name : '')} />
      {inCategory.length === 0 ? (
        <EmptyState text="Bu sohada hozircha mavzu qoʻshilmagan." cta="Quyidagi tugma orqali birinchi mavzuni qoʻshing." />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {inCategory.map((c, i) => (
            <div
              key={c.id}
              className="min-w-0 group flex items-start justify-between p-4 rounded-3xl cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md"
              style={getBrowseCardStyle(theme, 'course')}
              onClick={() => goCourse(c.id)}
            >
              <div className="flex items-start min-w-0">
                <EntryNumber icon={BookOpen} kind="course" />
                <div className="min-w-0">
                  <div className="font-medium text-base truncate" style={{ ...fontBody, color: C.ink }}>{c.title}</div>
                  {c.summary && <div className="text-[15px] mt-1 line-clamp-2" style={{ ...fontBody, color: C.inkSoft }}>{c.summary}</div>}
                </div>
              </div>
              <div className="flex items-center flex-shrink-0 gap-1">
                <ItemMenu actions={[
                  { label: 'Ulashish', icon: Share2, onClick: () => shareItem(buildShareUrl({ course: c.id }), c.title) },
                  ...(isAdmin ? [
                    { label: 'Tahrirlash', icon: Pencil, onClick: () => goEdit(c.id) },
                    { label: 'Oʻchirish', icon: Trash2, danger: true, onClick: () => deleteCourse(c.id, c.title) },
                  ] : []),
                ]} />
                <ChevronRight size={16} style={{ color: C.gold }} />
              </div>
            </div>
          ))}
        </div>
      )}

      
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Testlar (Tests / Quizzes)                                          */
/* ------------------------------------------------------------------ */

/* Yozma javobni raqam sifatida o'qishga urinadi (kasr "1/2" yoki
   o'nlik "0.5"/"0,5" — hammasini bir xil songa aylantiradi). Raqam
   bo'lmasa null qaytaradi (harf/so'z javoblari uchun). */
function parseMathAnswer(str) {
  if (typeof str !== 'string') return null;
  const s = str.trim().replace(/\s+/g, '').replace(',', '.')
    .replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/√\s*\(/g, 'sqrt(')
    .replace(/π/g, 'pi');
  if (!s) return null;
  const tokens = s.match(/(?:\d+(?:\.\d*)?|\.\d+)|[a-z]+|[()+\-*/^°]/g);
  if (!tokens || tokens.join('') !== s) return null;
  let cursor = 0;
  const peek = () => tokens[cursor];
  const take = () => tokens[cursor++];
  function primary() {
    const token = take();
    let value;
    if (token === '(') {
      value = expression();
      if (take() !== ')') throw new Error('parenthesis');
    } else if (/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) value = Number(token);
    else if (token === 'pi') value = Math.PI;
    else if (token === 'e') value = Math.E;
    else if (['sqrt', 'sin', 'cos', 'tan', 'ln', 'log'].includes(token)) {
      if (take() !== '(') throw new Error('function');
      const argument = expression();
      if (take() !== ')') throw new Error('parenthesis');
      if (token === 'sqrt') value = Math.sqrt(argument);
      else if (token === 'sin') value = Math.sin(argument);
      else if (token === 'cos') value = Math.cos(argument);
      else if (token === 'tan') value = Math.tan(argument);
      else if (token === 'ln') value = Math.log(argument);
      else value = Math.log10(argument);
    } else throw new Error('value');
    while (peek() === '°') { take(); value *= Math.PI / 180; }
    return value;
  }
  function power() {
    const left = primary();
    return peek() === '^' ? (take(), left ** unary()) : left;
  }
  function unary() {
    if (peek() === '+') { take(); return unary(); }
    if (peek() === '-') { take(); return -unary(); }
    return power();
  }
  function term() {
    let value = unary();
    const beginsFactor = (token) => token === '(' || /^(?:\d|\.)/.test(token || '') || ['pi', 'e', 'sqrt', 'sin', 'cos', 'tan', 'ln', 'log'].includes(token);
    while (peek() === '*' || peek() === '/' || beginsFactor(peek())) {
      const explicit = peek() === '*' || peek() === '/';
      const op = explicit ? take() : '*';
      const right = unary();
      value = op === '*' ? value * right : value / right;
    }
    return value;
  }
  function expression() {
    let value = term();
    while (peek() === '+' || peek() === '-') {
      const op = take();
      const right = term();
      value = op === '+' ? value + right : value - right;
    }
    return value;
  }
  try {
    const result = expression();
    return cursor === tokens.length && Number.isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

/* Yozma javobni to'g'ri javoblar ro'yxati bilan solishtiradi.
   Kasr va o'nli kasr avtomatik songa aylantirilib solishtiriladi
   (1/2 va 0,5 — ikkalasi ham to'g'ri deb topiladi). Raqam bo'lmasa
   (masalan so'z yoki "2√3" kabi), harf-baharf (katta-kichik harfga
   sezgir emas) solishtiriladi. */
function isOpenAnswerCorrect(question, userAnswer) {
  if (!userAnswer || !userAnswer.trim()) return false;
  const accepted = question.answers || [];
  const userNum = parseMathAnswer(userAnswer);
  const normalize = (value) => String(value).trim().toLowerCase().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/√\s*\(/g, 'sqrt(').replace(/π/g, 'pi');
  const userText = normalize(userAnswer);
  for (const acc of accepted) {
    const accNum = parseMathAnswer(acc);
    if (userNum !== null && accNum !== null) {
      if (Math.abs(userNum - accNum) <= 1e-9 * Math.max(1, Math.abs(userNum), Math.abs(accNum))) return true;
    }
    if (normalize(acc) === userText) return true;
  }
  return false;
}


/* Har ikki savol turi (variantli / yozma) uchun umumiy tekshiruv */
export function isQuestionCorrect(q, userAnswer) {
  if (q.type === 'open') return isOpenAnswerCorrect(q, userAnswer);
  if (q.type === 'matching') {
    if (!Array.isArray(q.pairs)) return userAnswer === q.correct || userAnswer?.[q.id] === q.correct;
    return q.pairs.length > 0 && q.pairs.every((pair) => userAnswer?.[pair.id] === pair.correct);
  }
  return userAnswer === q.correct;
}

export function getQuestionCount(questions = []) {
  return questions.reduce((sum, q) => sum + (q.type === 'matching' ? (Array.isArray(q.pairs) ? q.pairs.length : 1) : 1), 0);
}

export function getQuestionScore(q, userAnswer) {
  if (q.type === 'matching') {
    if (!Array.isArray(q.pairs)) return isQuestionCorrect(q, userAnswer) ? 1 : 0;
    return q.pairs.reduce((sum, pair) => sum + (userAnswer?.[pair.id] === pair.correct ? 1 : 0), 0);
  }
  return isQuestionCorrect(q, userAnswer) ? 1 : 0;
}

export function MatchingTestQuestion(props) {
  return (
    <Suspense fallback={<div role="status" className="py-8 text-center text-sm" style={{ ...fontBody, color: C.inkSoft }}>Mosliklar…</div>}>
      <MatchingTestInteraction {...props} colors={C} fonts={{ fontBody, fontMono }} />
    </Suspense>
  );
}

/* "Barchaga bir xil" (Kahoot) rejimida vaqtga proporsional ball:
   to'g'ri javob kamida 50, zudlik bilan javob bersa 100 gacha boradi. */
export function computeSyncScore(correct, timeTakenMs, limitMs) {
  const accuracy = Math.max(0, Math.min(1, Number(correct) || 0));
  if (accuracy === 0) return 0;
  const frac = Math.max(0, Math.min(1, 1 - timeTakenMs / Math.max(1, limitMs)));
  return Math.round((50 + 50 * frac) * accuracy);
}

/* TXT fayldan variantli savollarni o'qish. Kutilgan format:
   Savol matni? (raqami bo'lsa ham, bo'lmasa ham farqi yo'q)
   A) variant
   B) variant
   C) variant
   D) variant
   ANSWER: A
   Har bir savol "ANSWER:" qatoridan keyin tugagan deb hisoblanadi —
   shu sababli keyingi savol qatori raqamlangan ("1.") yoki
   raqamsiz ("Savol matni?") bo'lishidan qat'iy nazar to'g'ri
   aniqlanadi. */
export function parseTxtQuestions(rawText) {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const questions = [];
  let cur = null;

  function pushCurrent() {
    if (cur && cur.text && cur.options.length >= 2 && cur.correct !== null) {
      questions.push({ id: uid(), type: 'mcq', text: cur.text, options: cur.options, correct: cur.correct });
    }
    cur = null;
  }

  for (let raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    const optMatch = line.match(/^([A-DА-Г])[).]\s*(.+)$/i);
    const ansMatch = line.match(/^ANSWER[:\s]+([A-DА-Г])/i);

    if (ansMatch && cur) {
      const letter = ansMatch[1].toUpperCase();
      const idx = 'ABCD'.indexOf(letter);
      if (idx !== -1) cur.correct = idx;
      // Savol "ANSWER:" bilan tugadi — uni saqlab, keyingi qatorni
      // (raqamli yoki raqamsiz) yangi savol boshlanishi deb qabul qilamiz.
      pushCurrent();
      continue;
    }
    if (optMatch && cur && cur.correct === null) {
      cur.options.push(optMatch[2].trim());
      continue;
    }
    // Variant yoki ANSWER qatori emas — demak bu savol matni.
    // Boshida "1." yoki "12)" kabi raqam bo'lsa, shunchaki matn deb
    // qabul qilib, raqamni olib tashlaymiz (bor-yo'qligi farq qilmaydi).
    const stripped = line.replace(/^\d+[.)]\s*/, '');
    if (!cur) {
      cur = { text: stripped, options: [], correct: null };
    } else if (cur.options.length === 0) {
      // Savol matni bir necha qatorga bo'lingan bo'lishi mumkin.
      cur.text += ' ' + stripped;
    } else {
      // Variantlar allaqachon boshlangan, lekin ANSWER qatori kelmasdan
      // yangi savol matni chiqdi — demak oldingi savol "ANSWER:"siz
      // qolib ketgan. Uni tashlab, yangi savolni shu yerdan boshlaymiz.
      pushCurrent();
      cur = { text: stripped, options: [], correct: null };
    }
  }
  pushCurrent();
  return questions;
}







function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function shuffleQuestionOptions(question, targetCorrectIndex) {
  if (!Array.isArray(question.options) || question.options.length < 2) return question;
  const optionIndexes = question.options.map((_, index) => index);
  const hasCorrectIndex = Number.isInteger(question.correct) && question.correct >= 0 && question.correct < optionIndexes.length;
  let order;
  if (hasCorrectIndex) {
    const correctIndex = question.correct;
    const target = Number.isInteger(targetCorrectIndex) && targetCorrectIndex >= 0 && targetCorrectIndex < optionIndexes.length
      ? targetCorrectIndex
      : Math.floor(Math.random() * optionIndexes.length);
    const otherIndexes = shuffleArray(optionIndexes.filter((index) => index !== correctIndex));
    let otherIndex = 0;
    order = optionIndexes.map((_, newIndex) => newIndex === target ? correctIndex : otherIndexes[otherIndex++]);
  } else {
    order = shuffleArray(optionIndexes);
  }
  const newIndexByOldIndex = new Map(order.map((oldIndex, newIndex) => [oldIndex, newIndex]));
  const remap = (index) => newIndexByOldIndex.has(index) ? newIndexByOldIndex.get(index) : index;
  return {
    ...question,
    options: order.map((index) => question.options[index]),
    optionOrder: order,
    ...(hasCorrectIndex ? { correct: remap(question.correct) } : {}),
    ...(Array.isArray(question.pairs) ? {
      pairs: question.pairs.map((pair) => Number.isInteger(pair.correct) ? { ...pair, correct: remap(pair.correct) } : pair),
    } : {}),
  };
}

/* To‘g‘ri javobning A/B/C/D joyini bitta urinishdagi savollar bo‘ylab
   imkon qadar teng taqsimlaydi. Qaysi savol qaysi joyni olishi ham tasodifiy. */
function balanceCorrectAnswerPositions(questions) {
  const groups = new Map();
  questions.forEach((question, questionIndex) => {
    const optionCount = question.options?.length;
    if (!Number.isInteger(question.correct) || !Number.isInteger(optionCount) || optionCount < 2 || question.correct < 0 || question.correct >= optionCount) return;
    if (!groups.has(optionCount)) groups.set(optionCount, []);
    groups.get(optionCount).push(questionIndex);
  });

  const positionsByQuestion = new Map();
  for (const [optionCount, questionIndexes] of groups) {
    const perPosition = Math.floor(questionIndexes.length / optionCount);
    const targetPositions = [];
    for (let position = 0; position < optionCount; position++) {
      for (let count = 0; count < perPosition; count++) targetPositions.push(position);
    }
    const remainder = questionIndexes.length - targetPositions.length;
    targetPositions.push(...shuffleArray(Array.from({ length: optionCount }, (_, index) => index)).slice(0, remainder));
    const shuffledQuestions = shuffleArray(questionIndexes);
    const shuffledPositions = shuffleArray(targetPositions);
    shuffledQuestions.forEach((questionIndex, index) => positionsByQuestion.set(questionIndex, shuffledPositions[index]));
  }
  return positionsByQuestion;
}

export function formatDuration(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* ------------------------------------------------------------------ */
/*  Testni boshlashdan oldingi ixcham sozlamalar paneli                */
/* ------------------------------------------------------------------ */

export function SettingChip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] transition-colors flex-shrink-0"
      style={{
        ...fontBody,
        color: active ? C.white : C.ink,
        background: active ? C.accent : C.surface,
        border: `1px solid ${active ? C.accent : C.rule}`,
        fontWeight: active ? 600 : 400,
      }}
    >
      <span
        className="inline-block rounded-full flex-shrink-0"
        style={{ width: 7, height: 7, background: active ? C.white : C.rule }}
      />
      {children}
    </button>
  );
}

/* Sozlamalar (mode/count/partsTotal/partIndex/shuffle) asosida savollar
   ro'yxatini hisoblaydi. QuizSetupPanel ichida ham, sozlamalar ekranini
   ko'rsatmasdan to'g'ridan-to'g'ri boshlashda ham ishlatiladi. */
export function computeQuizQuestions(test, cfg) {
  const total = test.questions.length;
  const mode = cfg.mode || 'all';
  const count = cfg.count ?? Math.min(5, total);
  let base = test.questions;
  if (mode === 'random') {
    base = shuffleArray(test.questions).slice(0, Math.max(1, Math.min(count, total)));
  } else if (mode === 'first') {
    base = test.questions.slice(0, Math.max(1, Math.min(count, total)));
  } else if (mode === 'split') {
    const partsTotal = cfg.partsTotal ?? 2;
    const partIndex = cfg.partIndex ?? 1;
    const parts = Math.max(2, Math.min(partsTotal, total));
    const size = Math.ceil(total / parts);
    const start = (Math.max(1, Math.min(partIndex, parts)) - 1) * size;
    base = test.questions.slice(start, start + size);
    if (base.length === 0) base = test.questions.slice(0, size);
  }
  if (cfg.shuffle) base = shuffleArray(base);
  const correctPositions = balanceCorrectAnswerPositions(base);
  return base.map((question, index) => shuffleQuestionOptions(question, correctPositions.get(index)));
}





/* effectivePrefs — joriy (saqlangan yoki andoza) sozlamalar. forceSetup
   true bo'lsa (⋮ menyudagi "Sozlamalar" orqali ochilganda), avval
   sozlamalar ekrani ko'rsatiladi; aks holda (oddiy "Boshlash" tugmasi)
   test darhol shu sozlamalar bilan boshlanadi — sozlamalar ekrani
   umuman ko'rsatilmaydi. onSavePrefs berilgan bo'lsa (foydalanuvchi
   tizimga kirgan bo'lsa) — sozlamalar o'zgartirilganda akkauntga
   saqlanadi; berilmasa (akkaunti yo'q), hech qayerga saqlanmaydi. */


/* ------------------------------------------------------------------ */
/*  Jonli test rejimi — endi ./LiveQuiz.jsx faylida (lazy-load)        */
/* ------------------------------------------------------------------ */



/* ------------------------------------------------------------------ */
/*  Hamjamiyat (Community) — user-submitted courses & tests, pending    */
/*  admin approval before they appear in the main Kurslar/Testlar       */
/* ------------------------------------------------------------------ */

export function PreviousItemsDisclosure({ label, count, children }) {
  return (
    <details className="mt-5 rounded-xl" style={{ background: C.paperSoft, border: `1px solid ${C.rule}` }}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 text-sm font-semibold" style={{ ...fontBody, color: C.ink }}>{label}</span>
        <span className="shrink-0 rounded-full px-2.5 py-1 text-xs font-medium" style={{ ...fontMono, color: C.cover, background: C.goldSoft }}>{count} ta · ko‘rsatish</span>
      </summary>
      <div className="border-t p-3 sm:p-4" style={{ borderColor: C.rule }}>{children}</div>
    </details>
  );
}






/* ------------------------------------------------------------------ */
/*  Profil — login (Google), roʻyxatdan oʻtish, "Mening kurslarim"      */
/* ------------------------------------------------------------------ */














/* ------------------------------------------------------------------ */
/*  Yangiliklar (News)                                                  */
/* ------------------------------------------------------------------ */

export function AddNewsForm({ onAdd, onDone }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  async function submit() {
    if (!title.trim() || !content.trim()) return;
    const ok = await onAdd({ title: title.trim(), content: content.trim(), date: new Date().toISOString().slice(0, 10) });
    if (ok) onDone();
  }

  return (
    <div className="mb-6 p-5 rounded-sm" style={{ background: C.surface, border: `1px solid ${C.rule}` }}>
      <TextField label="Sarlavha" value={title} onChange={setTitle} placeholder="Yangilik sarlavhasi" />
      <TextField label="Matn" value={content} onChange={setContent} placeholder="Yangilik matni..." textarea rows={5} />
      <div className="flex gap-3">
        <SolidButton onClick={submit} icon={Check}>Yangilikni eʼlon qilish</SolidButton>
        <GhostButton onClick={onDone} icon={X}>Bekor qilish</GhostButton>
      </div>
    </div>
  );
}

function NewsView({ news, isLoading, session, onOpenSharedResource, onOpenArena, onOpenBattle }) {
  const sorted = [...news].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return (
    <div>
      <SectionHeading eyebrow="Resurslar · Arena · jamoa" title="Hamjamiyat" />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <a href="https://t.me/upcourseuz" target="_blank" rel="noreferrer" className="rounded-xl border p-4 transition-transform hover:-translate-y-0.5" style={{ background: C.surface, borderColor: C.rule }}>
          <Users size={19} style={{ color: C.gold }} /><strong className="mt-2 block text-sm" style={{ ...fontBody, color: C.ink }}>Hamjamiyatga qo‘shiling</strong><span className="mt-1 block text-xs" style={{ ...fontBody, color: C.inkSoft }}>Savol va takliflarni Telegram’da ulashing.</span>
        </a>
        <button type="button" onClick={onOpenBattle} className="rounded-xl border p-4 text-left transition-transform hover:-translate-y-0.5" style={{ background: C.surface, borderColor: C.rule }}>
          <Trophy size={19} style={{ color: C.gold }} /><strong className="mt-2 block text-sm" style={{ ...fontBody, color: C.ink }}>Jamoaviy jang</strong><span className="mt-1 block text-xs" style={{ ...fontBody, color: C.inkSoft }}>Testlardan savol tanlang yoki saqlangan to‘plamni o‘ynang.</span>
        </button>
        <button type="button" onClick={onOpenArena} className="rounded-xl border p-4 text-left transition-transform hover:-translate-y-0.5" style={{ background: C.surface, borderColor: C.rule }}>
          <Zap size={19} style={{ color: C.gold }} /><strong className="mt-2 block text-sm" style={{ ...fontBody, color: C.ink }}>Arena rejimlari</strong><span className="mt-1 block text-xs" style={{ ...fontBody, color: C.inkSoft }}>Bugungi topshiriq va bellashuvlarni oching.</span>
        </button>
        <button type="button" onClick={() => shareItem(`${window.location.origin}${window.location.pathname}?section=yangiliklar`, 'UpCourse Uz hamjamiyati')} className="rounded-xl border p-4 text-left transition-transform hover:-translate-y-0.5" style={{ background: C.surface, borderColor: C.rule }}>
          <Share2 size={19} style={{ color: C.gold }} /><strong className="mt-2 block text-sm" style={{ ...fontBody, color: C.ink }}>Hamjamiyatni ulashing</strong><span className="mt-1 block text-xs" style={{ ...fontBody, color: C.inkSoft }}>Do‘stlaringizga sahifa havolasini yuboring.</span>
        </button>
      </div>

      {session?.user?.id && <Suspense fallback={<SectionLoading label="Jamoadan ulashilganlar yuklanmoqda…" compact />}><DeferredSharedResourcesPanel session={session} scope="news" onOpenResource={onOpenSharedResource} /></Suspense>}

      <div className="mb-3 mt-8 flex items-end justify-between gap-3"><div><div className="text-[10px] uppercase tracking-[.16em]" style={{ ...fontMono, color: C.gold }}>Platforma e’lonlari</div><h2 className="mt-1 text-xl font-semibold" style={{ ...fontDisplay, color: C.ink }}>Yangiliklar</h2></div><span className="text-xs" style={{ ...fontMono, color: C.inkSoft }}>{news.length} ta</span></div>
      {isLoading && sorted.length === 0 ? (
        <SectionLoading label="Hamjamiyat yangiliklari yuklanmoqda…" />
      ) : sorted.length === 0 ? (
        <EmptyState text="Hozircha yangi e’lon yo‘q." />
      ) : (
        <div className="space-y-4 max-w-2xl">
          {sorted.map((n) => (
            <article key={n.id} className="rounded-xl p-4 sm:p-5" style={{ background: C.surface, border: `1px solid ${C.rule}` }}>
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2 text-xs" style={{ ...fontMono, color: C.gold }}><MessageCircle size={14} /> {formatDate(n.date)}</div>
                <h2 className="mb-1 text-base font-semibold" style={{ ...fontBody, color: C.ink }}>{n.title}</h2>
                <p className="whitespace-pre-wrap text-sm leading-6" style={{ ...fontBody, color: C.inkSoft }}>{n.content}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Biz haqimizda (About)                                               */
/* ------------------------------------------------------------------ */

function AboutView() {
  return (
    <div>
      <SectionHeading eyebrow="Platforma haqida" title="Biz haqimizda" />
      <div className="space-y-4 max-w-2xl text-base leading-7" style={{ ...fontBody, color: C.ink }}>
        <p><strong>UpCourse Uz</strong> — o‘z ustida ishlash va rivojlanishni istaganlar uchun yaratilgan ochiq ta’lim platformasi. Maqsadimiz — bilimlarni sodda, tizimli va hammabop shaklda taqdim etish hamda jamiyat va ilm-fan rivojiga hissa qo‘shish.</p>
        <p>Platformadagi kurslar, testlar va yangiliklardan foydalanish uchun ro‘yxatdan o‘tish yoki profil yaratish shart emas.</p>
        <p>Platforma muntazam yangilanib boradi: unga yangi mavzular, testlar va e’lonlar qo‘shiladi.</p>

        <section className="space-y-3 rounded-xl border p-4 sm:p-5" style={{ background: C.surface, borderColor: C.rule }}>
          <h2 className="text-base font-semibold" style={{ ...fontBody, color: C.ink }}>Telefoningizga qo‘shish</h2>
          <details className="rounded-lg border p-3" style={{ borderColor: C.rule, background: C.paper }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ ...fontBody, color: C.ink }}>iPhone va iPad (Safari)</summary>
            <ol className="ml-5 mt-2 list-decimal space-y-1 text-sm" style={{ ...fontBody, color: C.inkSoft }}>
              <li>UpCourse Uz saytini Safari’da oching.</li>
              <li>Pastdagi yoki yuqoridagi Ulashish belgisini bosing.</li>
              <li>“Bosh ekranga qo‘shish”ni tanlab, “Qo‘shish”ni bosing.</li>
            </ol>
          </details>
          <details className="rounded-lg border p-3" style={{ borderColor: C.rule, background: C.paper }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ ...fontBody, color: C.ink }}>Android (Chrome)</summary>
            <ol className="ml-5 mt-2 list-decimal space-y-1 text-sm" style={{ ...fontBody, color: C.inkSoft }}>
              <li>Saytni Chrome’da oching.</li>
              <li>Uch nuqtali menyudan “Ilovani o‘rnatish” yoki “Bosh ekranga qo‘shish”ni tanlang.</li>
              <li>Ko‘rsatmani tasdiqlang. UpCourse Uz ikonasi bosh ekranda paydo bo‘ladi.</li>
            </ol>
          </details>
        </section>
        
        <p>Savol, taklif yoki hamkorlik bo‘yicha <a href="https://t.me/upcourseuz" target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb', textDecoration: 'underline' }}><strong>UpCourse Uz jamoasi bilan bog‘laning</strong></a>.</p>
        <div className="pt-2 text-[11px]" style={{ ...fontBody, color: C.inkSoft }}>
          <a href="/jasurbek-rustamov.html" className="underline underline-offset-2" style={{ color: C.inkSoft }}>
            Loyiha muallifi: Jasurbek Rustamov
          </a>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  App shell                                                          */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Telefon/brauzerning "orqaga" tugmasi saytning ichki "Ortga"          */
/*  tugmalari bilan bir xil ishlashi uchun: har safar chuqurroq          */
/*  bo'limga o'tilganda (mavzu ochilganda, kategoriya tanlanganda va     */
/*  hokazo) tarixga bitta "belgi" qo'shiladi. Qurilma orqaga tugmasi     */
/*  bosilganda o'sha belgi "yechiladi" va aynan shu joyning ichki        */
/*  "ortga" funksiyasi chaqiriladi — sahifadan yoki hisobdan chiqib      */
/*  ketish o'rniga.                                                      */
export const NavContext = React.createContext({ pushNav: () => {}, back: () => {}, registerOverlayBackHandler: () => () => {} });
export const ThemeContext = React.createContext({ theme: 'light', toggleTheme: () => {} });

function useNavStack() {
  const stackRef = useRef([]);
  const backGuardRef = useRef(null);
  const overlayBackHandlersRef = useRef([]);
  const ignoredPopstateRef = useRef(0);

  useEffect(() => {
    function onPopState() {
      if (ignoredPopstateRef.current > 0) {
        ignoredPopstateRef.current -= 1;
        return;
      }
      const overlayHandler = overlayBackHandlersRef.current.pop();
      if (overlayHandler) {
        overlayHandler();
        return;
      }
      const guard = backGuardRef.current;
      if (guard && stackRef.current.length <= guard.depth) {
        // Keep the current route alive while the test asks how to leave.
        try { window.history.pushState({ upcourseNav: true }, ''); } catch {}
        guard.handler();
        return;
      }
      const undo = stackRef.current.pop();
      if (undo) undo();
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushNav = useCallback((undoFn) => {
    stackRef.current.push(undoFn);
    try { window.history.pushState({ upcourseNav: true }, ''); } catch {}
  }, []);

  const back = useCallback(() => {
    if (stackRef.current.length > 0) {
      window.history.back();
    }
  }, []);

  const registerBackGuard = useCallback((handler) => {
    const guard = { handler, depth: stackRef.current.length };
    backGuardRef.current = guard;
    return () => { if (backGuardRef.current === guard) backGuardRef.current = null; };
  }, []);

  const registerOverlayBackHandler = useCallback((handler) => {
    overlayBackHandlersRef.current.push(handler);
    try { window.history.pushState({ upcourseNav: true, upcourseOverlay: true }, ''); } catch {}
    return () => {
      const index = overlayBackHandlersRef.current.lastIndexOf(handler);
      if (index >= 0) {
        overlayBackHandlersRef.current.splice(index, 1);
        ignoredPopstateRef.current += 1;
        try { window.history.back(); } catch { ignoredPopstateRef.current -= 1; }
      }
    };
  }, []);

  return { pushNav, back, registerBackGuard, registerOverlayBackHandler };
}

/* ------------------------------------------------------------------ */

/* Asosiy navigatsiya — mobil pastki panel va desktop yon panelda ishlatiladi.
   Mobil panelda beshta asosiy bo‘lim teng joy egallaydi; yaratish menyusi
   faqat desktop yon panelda qoladi. "Biz haqimizda" va "Admin panel"
   footer/yon panel orqali ochiladi. */
const TABS = [
  { id: 'kurslar', label: 'Bosh sahifa', icon: Home },
  { id: 'testlar', label: 'Testlar', icon: ListChecks },
  { id: 'arena', label: 'Kunlik Arena', icon: Zap },
  { id: 'yangiliklar', label: 'Hamjamiyat', icon: MessageCircle },
  { id: 'profil', label: 'Profil', icon: UserCircle2 },
];
const ABOUT_TAB = { id: 'about', label: 'Biz haqimizda', icon: Info };
const ADMIN_TAB = { id: 'admin', label: 'Admin panel', icon: ShieldCheck };
const ALL_TABS_META = [...TABS, ABOUT_TAB, ADMIN_TAB];
function getTabMeta(id) {
  return ALL_TABS_META.find((t) => t.id === id) || TABS[0];
}

export default function App() {
  /* Havola orqali kirilgan bo'lsa (?course=/?test=/?live=/?u=), qaysi
     bo'limdan boshlash kerakligini shu yerda hal qilamiz — faqat
     sahifa birinchi ochilgan paytdagi URL'ga qarab, bitta marta.
     Agar aniq havola bo'lmasa — oxirgi saqlangan pozitsiyaga qaraymiz
     (refresh qilinganda o'sha joyda qolish uchun). Aniq havola doim
     ustunlik qiladi — kimdir ulashgan havolani ochsa, u avvalgi
     saqlangan holatdan muhimroq. */
  const initialDeepLinkRef = useRef(parseDeepLink());
  const initialDeepLink = initialDeepLinkRef.current;
  const pendingTestAuthAtBootRef = useRef(readPendingTestAuthIntent());
  const initialPositionRef = useRef(initialDeepLink ? {} : readPosition());
  const initialPosition = initialPositionRef.current;
  /* Havola o'qilgach, URL'dagi ?course=/?test=/?live=/?u= manzil
     qatorida QOLIB KETMASLIGI kerak — aks holda har safar sahifa
     yangilanganda (refresh) xuddi shu havola qayta-qayta o'qilib,
     foydalanuvchi doim o'sha "qo'shilish" ekraniga qaytarib
     yuboraveradi (masalan jonli xonaga qo'shilgandan keyin refresh
     qilinsa, ism qayta-qayta so'ralib turadi). Bir marta o'qib
     olingach, manzilni tozalaymiz — shundan keyingi refresh'lar
     yuqoridagi "saqlangan pozitsiya" orqali to'g'ri joyga qaytaradi. */
  useEffect(() => {
    if (initialDeepLink) {
      try { window.history.replaceState({}, '', window.location.pathname); } catch (e) { /* e'tiborsiz qoldiriladi */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const VALID_TABS = ['kurslar', 'testlar', 'arena', 'yangiliklar', 'profil', 'admin'];
  /* Jonli test havolasi (masalan /live/ABC123) orqali kirilganda —
     qo'shilish ekrani (LiveJoinForm/LiveQuizHub) kurslar, testlar
     ro'yxati yoki yangiliklarga UMUMAN muhtoj emas (faqat xona kodi +
     ism kifoya). Shuning uchun bu holatda asosiy "Yuklanmoqda..."
     pardasini (va fon rejimidagi xatolik ekranini) chetlab o'tamiz —
     foydalanuvchi darhol qo'shilish ekranini ko'radi, kurslar/testlar
     ma'lumoti esa fonda, sekin-asta yuklanaveradi (kerak bo'lsa). */
  const [liveEntryActive, setLiveEntryActive] = useState(initialDeepLink?.type === 'live');
  const [sharedTestEntryActive, setSharedTestEntryActive] = useState(initialDeepLink?.type === 'test');
  const skipMainLoadingGate = liveEntryActive || sharedTestEntryActive || initialDeepLink?.type === 'battle' || initialDeepLink?.type === 'teamBattle';
  const initialTab = (() => {
    if (initialDeepLink) {
      if (initialDeepLink.type === 'course' || initialDeepLink.type === 'courseCategory') return 'kurslar';
      if (initialDeepLink.type === 'test' || initialDeepLink.type === 'testCategory' || initialDeepLink.type === 'live' || initialDeepLink.type === 'battle' || initialDeepLink.type === 'teamBattle' || initialDeepLink.type === 'certificate') return 'testlar';
      if (initialDeepLink.type === 'profile') return 'profil';
      if (initialDeepLink.type === 'chatInvite') return 'yangiliklar';
      return 'kurslar';
    }
    if (pendingTestAuthAtBootRef.current) return 'testlar';
    try {
      const requestedSection = new URLSearchParams(window.location.search).get('section');
      if (requestedSection && VALID_TABS.includes(requestedSection)) return requestedSection;
    } catch (e) { /* oddiy boshlang‘ich sahifaga qaytamiz */ }
    if (initialPosition.tab && VALID_TABS.includes(initialPosition.tab)) return initialPosition.tab;
    return 'kurslar';
  })();

  const [tab, setTab] = useState(initialTab);
  const [teamBattleRequest, setTeamBattleRequest] = useState(initialDeepLink?.type === 'teamBattle');
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [tests, setTests] = useState([]);
  const [testsLoading, setTestsLoading] = useState(false);
  const [testsLoadError, setTestsLoadError] = useState(null);
  const testsLoadRef = useRef({ generation: 0, loadedKey: null, requestKey: null, promise: null });
  const [news, setNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [pendingChatShare, setPendingChatShare] = useState(null);
  const [communityDirectRequest, setCommunityDirectRequest] = useState(null);
  const [communityChatRequest, setCommunityChatRequest] = useState(null);
  const newsLoadRef = useRef({ loaded: false, promise: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [communityTarget, setCommunityTarget] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('upcourse-theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; }
  });
  const [readingActive, setReadingActive] = useState(initialDeepLink?.type === 'live' || initialDeepLink?.type === 'test');
  const [viewingUsername, setViewingUsername] = useState(null);
  const activeViewKey = viewingUsername ? 'profile:' + viewingUsername : 'section:' + tab;
  const activeViewKeyRef = useRef(null);
  const sectionScrollPositionsRef = useRef({});
  useLayoutEffect(() => {
    const previousKey = activeViewKeyRef.current;
    if (previousKey === null) {
      activeViewKeyRef.current = activeViewKey;
      return undefined;
    }
    sectionScrollPositionsRef.current[previousKey] = window.scrollY;
    activeViewKeyRef.current = activeViewKey;
    const savedTop = sectionScrollPositionsRef.current[activeViewKey] || 0;
    const frame = window.requestAnimationFrame(() => window.scrollTo({ top: savedTop, behavior: 'auto' }));
    return () => window.cancelAnimationFrame(frame);
  }, [activeViewKey]);
  /* Profil ichidan ochilgan kursga bir martalik mount so‘rovi. Testlar
     alohida so‘rovda saqlanadi, chunki ularning bo‘limi lazy-load bo‘ladi. */
  const [openRequest, setOpenRequest] = useState(null); // {type:'course', id}
  useEffect(() => {
    // Kurslar bo‘limi initialOpenId orqali mount vaqtida so‘rovni qabul qiladi.
    // Test so‘rovi esa DeferredTestsView yuklanib, uni ochguncha saqlanishi kerak.
    if (openRequest?.type === 'course' || openRequest?.type === 'courseCategory') setOpenRequest(null);
  }, [openRequest]);
  const [testOpenRequest, setTestOpenRequest] = useState(null);
  const [testCategoryOpenRequest, setTestCategoryOpenRequest] = useState(null);
  useEffect(() => {
    if (tab === 'testlar' && testCategoryOpenRequest) setTestCategoryOpenRequest(null);
  }, [tab, testCategoryOpenRequest]);
  const testOpenRequestSeq = useRef(0);
  const [testAuthIntent, setTestAuthIntent] = useState(() => pendingTestAuthAtBootRef.current);
  const [testAuthBusy, setTestAuthBusy] = useState(false);
  const [testAuthError, setTestAuthError] = useState('');
  const openFromProfile = (kind, id) => {
    if (kind === 'kurslar') setOpenRequest({ type: 'course', id });
    else setTestOpenRequest({ id, requestId: ++testOpenRequestSeq.current });
    setTab(kind === 'kurslar' ? 'kurslar' : 'testlar');
    setViewingUsername(null);
  };
  const [giftOpen, setGiftOpen] = useState(false);
  const [learningTasksOpen, setLearningTasksOpen] = useState(false);
  useEffect(() => {
    const openProgram = () => setTab('kurslar');
    window.addEventListener('upcourse:open-program', openProgram);
    return () => window.removeEventListener('upcourse:open-program', openProgram);
  }, []);
  const [learningBadgeEligible, setLearningBadgeEligible] = useState(() => {
    try { return localStorage.getItem(LEARNING_BADGE_ELIGIBLE_KEY) === 'true'; } catch { return false; }
  });
  const [learningTaskComplete, setLearningTaskComplete] = useState(() => {
    try { return localStorage.getItem(LEARNING_BADGE_ELIGIBLE_KEY) === 'true'; } catch { return false; }
  });
  useEffect(() => {
    let owned = false;
    try { owned = !!session?.user?.id && localStorage.getItem(learningBadgeOwnedKey(session.user.id)) === 'true'; } catch {}
    setLearningTaskComplete(learningBadgeEligible || owned);
  }, [session?.user?.id, learningBadgeEligible]);
  const [learningBadgeBusy, setLearningBadgeBusy] = useState(false);
  const [learningBadgeError, setLearningBadgeError] = useState('');
  /* Bosh sahifa kontenti kirish holatini kutmasdan yuklanadi. */
  const initialFetchRef = useRef(false);
  const ownContentLoadRef = useRef({ loadedFor: null, promise: null, generation: 0 });
  const adminContentLoadedRef = useRef(false);
  const contentOwnerRef = useRef(null);
  const activeUserIdRef = useRef(null);
  const testPrefsStoreRef = useRef({ userId: null, prefs: null, queue: Promise.resolve(), hydrated: false });
  const testSubmitInFlightRef = useRef(false);

  const isAdmin = !!profile?.isAdmin;
  const nav = useNavStack();
  const markLearningTaskComplete = useCallback((userId) => {
    setLearningTaskComplete(true);
    if (userId) { try { localStorage.setItem(learningBadgeOwnedKey(userId), 'true'); } catch {} }
  }, []);
  const checkLearningBadgeOwned = useCallback(async (userId) => {
    const rows = await sbSelect('user_collectibles', `user_id=eq.${userId}&collectible_id=eq.${GIFT_ID}`, 'collected_at');
    return rows.length > 0;
  }, []);

  async function handleTestCompletion(percent) {
    if (percent < 70) return false;
    if (session?.user?.id) {
      try {
        const existing = await sbSelect('user_collectibles', `user_id=eq.${session.user.id}&collectible_id=eq.${GIFT_ID}`, 'collected_at');
        if (existing.length) {
          try { localStorage.removeItem(LEARNING_BADGE_ELIGIBLE_KEY); } catch {}
          try { localStorage.setItem(learningBadgeOwnedKey(session.user.id), 'true'); } catch {}
          setLearningBadgeEligible(false);
          setLearningTaskComplete(true);
          return false;
        }
      } catch { /* Nishon tekshiruvi xatosi test natijasini to‘xtatmaydi. */ }
    }
    try { localStorage.setItem(LEARNING_BADGE_ELIGIBLE_KEY, 'true'); } catch {}
    setLearningBadgeEligible(true);
    setLearningTaskComplete(true);
    return true;
  }

  async function claimLearningBadge() {
    if (!session?.user?.id) {
      setGiftOpen(false);
      setTab('profil');
      return null;
    }
    setLearningBadgeBusy(true);
    setLearningBadgeError('');
    try {
      const existing = await sbSelect('user_collectibles', `user_id=eq.${session.user.id}&collectible_id=eq.${GIFT_ID}`, 'collected_at');
      const created = existing[0] || (await sbInsert('user_collectibles', { user_id: session.user.id, collectible_id: GIFT_ID, equipped: true }))[0];
      if (!created) throw new Error('Nishon saqlanmadi');
      if (!existing.length) {
        setAuthorBadgeCache(session.user.id, GIFT_ID);
        unequipOtherCollectibles(session.user.id, GIFT_ID);
      }
      try { localStorage.removeItem(LEARNING_BADGE_ELIGIBLE_KEY); } catch {}
      try { localStorage.setItem(learningBadgeOwnedKey(session.user.id), 'true'); } catch {}
      setLearningBadgeEligible(false);
      setLearningTaskComplete(true);
      return created;
    } catch (error) {
      setLearningBadgeError('Nishonni saqlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.');
      throw error;
    } finally {
      setLearningBadgeBusy(false);
    }
  }

  function openPublicProfile(username, returnTab = tab) {
    if (!username) return;
    const previousUsername = viewingUsername;
    setTab('kurslar');
    setViewingUsername(username);
    nav.pushNav(() => {
      setViewingUsername(previousUsername);
      setTab(returnTab);
    });
  }

  useEffect(() => {
    _goToPublicProfile = (username) => openPublicProfile(username, 'kurslar');
    return () => { _goToPublicProfile = null; };
  }, [nav]);

  /* Saqlangan pozitsiya "admin panel" bo'lib, lekin profil yuklangach
     bu foydalanuvchi admin emasligi ma'lum bo'lsa — bo'sh ekranda
     qolib ketmasligi uchun Bosh sahifaga qaytaramiz. */
  useEffect(() => {
    if (!authLoading && tab === 'admin' && !isAdmin) setTab('kurslar');
  }, [authLoading, isAdmin, tab]);

  /* Joriy bo'limni (tab) sessionStorage'ga yozib boramiz — sahifa
     yangilanganda (refresh) shu yerdan qayta o'qib, o'sha bo'limdan
     boshlash uchun. Tarmoqqa hech qanday so'rov ketmaydi. */
  useEffect(() => {
    writePosition({ tab });
  }, [tab]);

  Object.assign(C, theme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? DARK_PALETTE.paper : LIGHT_PALETTE.paper);
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem('upcourse-theme', theme); } catch {}
  }, [theme]);

  useEffect(() => {
    if (profile?.id !== session?.user?.id) return;
    if (profile?.testPrefs?.theme === 'dark' || profile?.testPrefs?.theme === 'light') {
      setTheme(profile.testPrefs.theme);
    }
  }, [profile?.id, profile?.testPrefs?.theme, session?.user?.id]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (session?.user?.id && profile?.id === session.user.id) saveTestPrefs({ theme: next });
  }

  /* Google orqali kirish holatini kuzatish va profil qatorini yuklash.
     Ommaviy bosh sahifa so‘rovlari auth holatidan mustaqil; auth kelganda
     katta kurs/test ro‘yxatlarini qayta so‘ramaymiz. */
  useEffect(() => {
    let cancelled = false;
    let lastLoadedUid = null;
    async function loadProfile(uid, authUser = null) {
      if (uid === lastLoadedUid) return;
      lastLoadedUid = uid;
      try {
        const rows = await sbSelect('profiles', `id=eq.${uid}`);
        if (!cancelled && activeUserIdRef.current === uid) {
          let profileRow = rows[0] || null;
          // Google sign-in completes the auth account before the user reaches
          // profile setup. Create a minimal searchable row at that point so
          // the account is discoverable even if they leave setup unfinished.
          if (!profileRow && authUser?.id === uid) {
            const metadata = authUser.user_metadata || {};
            const fullName = String(metadata.full_name || metadata.name || '').trim();
            const userIdSuffix = String(uid).replace(/[^a-f0-9]/gi, '').toLowerCase().slice(0, 16);
            const firstName = String(metadata.given_name || fullName.split(/\s+/)[0] || '').trim();
            const lastName = String(metadata.family_name || fullName.split(/\s+/).slice(1).join(' ') || '').trim();
            const seed = {
              id: uid,
              first_name: firstName,
              last_name: lastName,
              email: authUser.email || '',
              username: `upc_${userIdSuffix}`,
              bio: '',
              banner_key: 'green',
            };
            try {
              const created = await sbUpsert('profiles', seed);
              profileRow = Array.isArray(created) ? created[0] || seed : seed;
            } catch (error) {
              // Keep profile setup available if profile creation is blocked;
              // don't fail the entire authentication flow.
              console.warn('Boshlang‘ich profil qatorini yaratib bo‘lmadi:', error);
            }
          }
          const nextProfile = profileRow ? profileFromRow(profileRow) : null;
          if (testPrefsStoreRef.current.userId !== uid || !testPrefsStoreRef.current.hydrated) {
            const sameUser = testPrefsStoreRef.current.userId === uid;
            testPrefsStoreRef.current = {
              userId: uid,
              prefs: { ...DEFAULT_TEST_PREFS, ...(nextProfile?.testPrefs || {}) },
              queue: sameUser ? testPrefsStoreRef.current.queue : Promise.resolve(),
              hydrated: true,
            };
          }
          if (nextProfile?.username) setAuthorUsernameCache(uid, nextProfile.username);
          setProfile(nextProfile);
        }
      } catch (e) {
        if (!cancelled && activeUserIdRef.current === uid) {
          setProfile(null);
          testPrefsStoreRef.current = { userId: uid, prefs: null, queue: Promise.resolve(), hydrated: false };
        }
        lastLoadedUid = null; // xatolik bo'lsa keyinroq qayta urinib ko'rish imkoni qolsin
      }
    }
    async function applySession(newSession) {
      if (cancelled) return;
      const nextUserId = newSession?.user?.id || null;
      if (contentOwnerRef.current !== nextUserId) {
        contentOwnerRef.current = nextUserId;
        ownContentLoadRef.current = { loadedFor: null, promise: null, generation: ownContentLoadRef.current.generation + 1 };
        adminContentLoadedRef.current = false;
        setCategories((previous) => previous.filter((item) => item.status === 'approved'));
        setCourses((previous) => previous.filter((item) => item.status === 'approved'));
        setTests((previous) => previous.filter((item) => item.status === 'approved'));
      }
      activeUserIdRef.current = nextUserId;
      setSession(newSession || null);
      if (newSession) {
        await loadProfile(newSession.user.id, newSession.user);
      } else {
        setProfile(null);
        testPrefsStoreRef.current = { userId: null, prefs: null, queue: Promise.resolve(), hydrated: false };
        lastLoadedUid = null;
      }
      if (!cancelled) setAuthLoading(false);
    }
    // Google orqali kirishdan qaytgach, URL'dagi token qoldig'ini tozalab,
    // tarixni "toza" holatga keltiramiz — orqaga tugmasi Google sahifasiga
    // emas, saytning o'zida ishlashi uchun.
    if (window.location.hash.includes('access_token') || window.location.search.includes('code=')) {
      try { window.history.replaceState({}, '', window.location.pathname); } catch {}
    }
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setCachedAccessToken(newSession?.access_token);
      applySession(newSession);
    });
    // Telefon brauzerlari sahifani "bfcache"dan tiklaganda (masalan orqaga
    // tugmasi bosilganda) React holati eskirgan bo'lishi mumkin — shu payt
    // login holatini qayta tekshiramiz.
    function onPageShow(e) {
      if (e.persisted) supabase.auth.getSession().then(({ data }) => {
        setCachedAccessToken(data.session?.access_token);
        applySession(data.session || null);
      });
    }
    window.addEventListener('pageshow', onPageShow);
    return () => { cancelled = true; sub?.subscription?.unsubscribe?.(); window.removeEventListener('pageshow', onPageShow); };
  }, []);

  async function saveProfile(firstName, lastName, username, bio, bannerKey) {
    if (!session) return { ok: false, error: 'Sessiya topilmadi.' };
    if (!isValidUsername(username)) {
      return { ok: false, error: 'Username 5-20 belgidan iborat bo\u2018lishi, faqat kichik lotin harflari, raqam va pastki chiziqdan tashkil topishi kerak.' };
    }
    const usernameChanged = !profile || profile.username !== username;
    if (usernameChanged && profile) {
      const daysLeft = usernameChangeDaysLeft(profile.usernameChangedAt);
      if (daysLeft > 0) {
        return { ok: false, error: `Username'ni ${daysLeft} kundan keyin qayta o'zgartira olasiz.` };
      }
    }
    if (usernameChanged) {
      try {
        const available = await checkUsernameAvailable(username, session.user.id);
        if (!available) return { ok: false, error: 'Bu username band. Boshqasini tanlang.' };
      } catch (e) {
        return { ok: false, error: 'Username tekshirishda xatolik yuz berdi. Internetni tekshiring.' };
      }
    }
    const row = {
      id: session.user.id,
      first_name: firstName,
      last_name: lastName || '',
      email: session.user.email || '',
      username,
      bio: bio || '',
      banner_key: bannerKey || 'green',
      ...(usernameChanged ? { username_changed_at: new Date().toISOString() } : {}),
    };
    try {
      await sbUpsert('profiles', row);
      setAuthorUsernameCache(session.user.id, username);
      setProfile((prev) => ({ ...profileFromRow({ ...(prev ? { username_changed_at: prev.usernameChangedAt, test_prefs: prev.testPrefs } : {}), ...row }), testPrefs: prev?.testPrefs || null }));
      return { ok: true };
    } catch (e) {
      setActionError('Profilni saqlashda xatolik yuz berdi.');
      return { ok: false, error: 'Profilni saqlashda xatolik yuz berdi.' };
    }
  }

  async function persistTestPrefs(userId, prefs) {
    // Public reads use a cached bearer token for a fast first load. For
    // authenticated writes, ask Supabase for the current (refreshed) session.
    const { data: authData, error: authError } = await supabase.auth.getSession();
    if (authError) throw authError;
    const authSession = authData?.session;
    if (!authSession?.user?.id) throw new Error('Kirish sessiyasi topilmadi. Qayta kirib urinib ko‘ring.');
    if (authSession.user.id !== userId) throw new Error('Hisob o‘zgargan. Sahifani yangilab qayta urinib ko‘ring.');
    if (authSession.access_token) setCachedAccessToken(authSession.access_token);

    const { data, error } = await supabase
      .from('profiles')
      .update({ test_prefs: prefs })
      .eq('id', userId)
      .select('id');
    if (error) throw error;
    // RLS may return HTTP 200 but filter out the UPDATE; do not call that saved.
    if (!Array.isArray(data) || !data.some((row) => row.id === userId)) {
      throw new Error('Profil sozlamalari yangilanmadi. Hisob profilingizni qayta yuklab urinib ko‘ring.');
    }
    return true;
  }

  /* Test boshlash sozlamalarini akkauntga saqlaydi. Profildagi boshqa
     ustunlarga tegmaydi. Xatolik bo‘lsa, test davom etadi; sozlamani
     keyingi tanlovda qayta saqlash mumkin. */
  async function saveTestPrefs(patch) {
    const userId = session?.user?.id;
    if (!userId || !patch || typeof patch !== 'object') return false;

    let store = testPrefsStoreRef.current;
    if (store.userId !== userId) {
      if (profile?.id !== userId) return false;
      store = {
        userId,
        prefs: { ...DEFAULT_TEST_PREFS, ...(profile?.testPrefs || {}) },
        queue: Promise.resolve(),
        hydrated: true,
      };
      testPrefsStoreRef.current = store;
    }
    if (!store.hydrated) return false;

    const basePrefs = store.prefs || profile?.testPrefs || DEFAULT_TEST_PREFS;
    const { mode: _mode, count: _count, partsTotal: _partsTotal, partIndex: _partIndex, autoAdvanceSeconds: _legacyDelay, ...persistentPatch } = patch;
    const nextPrefs = {
      ...DEFAULT_TEST_PREFS,
      ...basePrefs,
      ...persistentPatch,
      mode: 'all', count: DEFAULT_TEST_PREFS.count, partsTotal: DEFAULT_TEST_PREFS.partsTotal, partIndex: DEFAULT_TEST_PREFS.partIndex,
      version: 8,
      pausedTests: patch.pausedTests ?? basePrefs.pausedTests ?? [],
    };
    store.prefs = nextPrefs;
    setProfile((prev) => prev?.id === userId ? { ...prev, testPrefs: nextPrefs } : prev);

    // Serialize writes so an earlier request cannot overwrite a newer choice.
    const write = store.queue.catch(() => {}).then(async () => {
      if (activeUserIdRef.current !== userId) return false;
      return await persistTestPrefs(userId, nextPrefs);
    });
    store.queue = write;
    try {
      return await write;
    } catch (error) {
      console.error('Test sozlamalarini saqlashda xatolik:', error);
      return false;
    }
  }

  const pausedTests = Array.isArray(profile?.testPrefs?.pausedTests) ? profile.testPrefs.pausedTests : [];
  async function savePausedTest(snapshot) {
    if (!snapshot?.testId) return false;
    const { data: authData, error: authError } = await supabase.auth.getSession();
    if (authError) throw authError;
    const authSession = authData?.session || null;
    const userId = authSession?.user?.id || null;
    if (!userId) throw new Error('Kirish sessiyasi topilmadi. Sahifani yangilang va qayta kiring.');
    if (session?.user?.id && session.user.id !== userId) throw new Error('Hisob o‘zgargan. Sahifani yangilab qayta urinib ko‘ring.');
    if (authSession.access_token) setCachedAccessToken(authSession.access_token);

    let store = testPrefsStoreRef.current;
    let current = store.userId === userId && store.hydrated ? store.prefs : profile?.id === userId ? profile.testPrefs : null;
    if (!current) {
      const { data: row, error } = await supabase.from('profiles').select('test_prefs').eq('id', userId).maybeSingle();
      if (error) throw error;
      current = row?.test_prefs && typeof row.test_prefs === 'object' ? row.test_prefs : DEFAULT_TEST_PREFS;
    }
    const existing = Array.isArray(current?.pausedTests) ? current.pausedTests : [];
    const next = [...existing.filter((attempt) => attempt.testId !== snapshot.testId), snapshot].slice(-10);
    const nextPrefs = { ...DEFAULT_TEST_PREFS, ...current, pausedTests: next, version: 8 };
    if (store.userId !== userId || !store.hydrated) {
      store = { userId, prefs: current, queue: Promise.resolve(), hydrated: true };
      testPrefsStoreRef.current = store;
    }
    const write = store.queue.catch(() => {}).then(() => persistTestPrefs(userId, nextPrefs));
    store.prefs = nextPrefs;
    store.queue = write;
    try {
      await write;
      if (session?.user?.id === userId) setProfile((previous) => previous?.id === userId ? { ...previous, testPrefs: nextPrefs } : previous);
      return true;
    } catch (error) {
      console.error('Test pauzasini saqlashda xatolik:', error);
      throw error;
    }
  }
  async function clearPausedTest(testId) {
    if (!session?.user?.id || !testId) return false;
    const current = testPrefsStoreRef.current.userId === session.user.id ? testPrefsStoreRef.current.prefs : profile?.testPrefs;
    const existing = Array.isArray(current?.pausedTests) ? current.pausedTests : pausedTests;
    const next = existing.filter((attempt) => attempt.testId !== testId);
    return await saveTestPrefs({ pausedTests: next });
  }
  async function setPausedTestHomeVisibility(testId, hiddenOnHome) {
    if (!session?.user?.id || !testId) return false;
    const current = testPrefsStoreRef.current.userId === session.user.id ? testPrefsStoreRef.current.prefs : profile?.testPrefs;
    const existing = Array.isArray(current?.pausedTests) ? current.pausedTests : pausedTests;
    const next = existing.map((attempt) => attempt.testId === testId ? { ...attempt, hiddenOnHome: !!hiddenOnHome } : attempt);
    return await saveTestPrefs({ pausedTests: next });
  }
  function resumePausedTest(attempt, finishOnResume = false) {
    setTestOpenRequest({ id: attempt.testId, resumeState: { ...attempt, finishOnResume }, requestId: ++testOpenRequestSeq.current });
    setViewingUsername(null);
    setTab('testlar');
  }
  async function requireAccountForPausedTest(snapshot) {
    if (!snapshot?.testId) return { error: new Error('Missing paused test snapshot') };
    let userId = session?.user?.id;
    if (!userId) {
      try {
        const { data } = await supabase.auth.getSession();
        userId = data?.session?.user?.id || null;
      } catch {}
    }
    if (userId) {
      const saved = await savePausedTest(snapshot);
      return saved ? { ok: true } : { error: new Error('Could not save paused test') };
    }
    try {
      sessionStorage.setItem('upcourse-pending-test-pause', JSON.stringify(snapshot));
    } catch {
      return { error: new Error('Could not preserve paused test') };
    }
    const { error } = await signInWithGoogle();
    if (error) {
      try { sessionStorage.removeItem('upcourse-pending-test-pause'); } catch {}
      return { error };
    }
    return { ok: true };
  }

  async function requireAccountForTest(intent) {
    const testId = typeof intent?.testId === 'string' ? intent.testId.trim() : '';
    if (!testId) return { authenticated: false };
    if (session?.user?.id) return { authenticated: true };
    try {
      const { data } = await supabase.auth.getSession();
      const currentSession = data?.session;
      if (currentSession?.user?.id) {
        setCachedAccessToken(currentSession.access_token);
        setSession(currentSession);
        return { authenticated: true };
      }
    } catch { /* Guest holatida kirish kartasini ko‘rsatamiz. */ }
    const safeIntent = {
      testId,
      action: intent.action === 'start' ? 'start' : 'open',
      ...(intent.action === 'start' && intent.startConfig && typeof intent.startConfig === 'object' ? { startConfig: intent.startConfig } : {}),
    };
    setTestAuthError('');
    setTestAuthIntent(safeIntent);
    return { authenticated: false, signInRequired: true };
  }

  async function beginTestAccountSignIn(intentOverride = null) {
    const intent = intentOverride || testAuthIntent;
    if (!intent?.testId || testAuthBusy) return;
    setTestAuthBusy(true);
    setTestAuthError('');
    try {
      sessionStorage.setItem(PENDING_TEST_AUTH_KEY, JSON.stringify(intent));
      const { error: signInError } = await signInWithGoogle();
      if (signInError) throw signInError;
    } catch (error) {
      try { sessionStorage.removeItem(PENDING_TEST_AUTH_KEY); } catch {}
      console.error('Test uchun Google kirishini ochib bo‘lmadi:', error);
      setTestAuthError('Google orqali kirish oynasini ochib bo‘lmadi. Qayta urinib ko‘ring.');
      setTestAuthBusy(false);
    }
  }

  useEffect(() => {
    if (authLoading || !session?.user?.id) return;
    const intent = readPendingTestAuthIntent();
    if (!intent) return;
    try { sessionStorage.removeItem(PENDING_TEST_AUTH_KEY); } catch {}
    setTestAuthIntent(null);
    setTestAuthError('');
    setTestAuthBusy(false);
    setViewingUsername(null);
    setTab('testlar');
    setTestOpenRequest({
      id: intent.testId,
      ...(intent.action === 'start' && intent.startConfig ? { startConfig: intent.startConfig } : {}),
      requestId: ++testOpenRequestSeq.current,
    });
  }, [authLoading, session?.user?.id]);

  useEffect(() => {
    if (!authLoading && testAuthIntent && !session?.user?.id) setTab('testlar');
  }, [authLoading, session?.user?.id, testAuthIntent]);

  useEffect(() => {
    if (!session?.user?.id || profile?.id !== session.user.id) return;
    let pending = null;
    try {
      pending = JSON.parse(sessionStorage.getItem('upcourse-pending-test-pause') || 'null');
    } catch {}
    if (!pending?.testId) return;
    const currentPrefs = testPrefsStoreRef.current.userId === session.user.id ? testPrefsStoreRef.current.prefs : profile?.testPrefs;
    const current = Array.isArray(currentPrefs?.pausedTests) ? currentPrefs.pausedTests : [];
    const next = [...current.filter((attempt) => attempt.testId !== pending.testId), pending].slice(-10);
    saveTestPrefs({ pausedTests: next }).then((saved) => {
      if (saved) { try { sessionStorage.removeItem('upcourse-pending-test-pause'); } catch {} }
    });
  }, [session?.user?.id, profile?.id]);

  async function handleSignOut() {
    await sbSignOut();
    setSession(null);
    setProfile(null);
    testPrefsStoreRef.current = { userId: null, prefs: null, queue: Promise.resolve(), hydrated: false };
    setTab('kurslar');
  }

  function goToCommunity(kind, prefillCategory, formMode) { setTab('profil'); setCommunityTarget({ type: kind, action: 'add', prefillCategory: prefillCategory || '', formMode: formMode || null }); }

  const handleReadingChange = useCallback((v) => setReadingActive(v), []);

  /* Mavzu ro'yxati boshida faqat sarlavha/qisqacha ta'rif yuklanadi (tez).
     Dars matni (content) og'ir bo'lgani uchun faqat shu mavzu ochilganda
     yoki tahrirlash uchun kerak bo'lganda alohida so'raladi. */
  const ensureCourseContent = useCallback(async (id) => {
    try {
      const rows = await sbRequest(`courses?select=id,category_id,title,summary,content,video_url,author,author_id,status,created_at&id=eq.${encodeURIComponent(id)}`);
      if (!rows[0]) return false;
      const loadedCourse = courseFromRow(rows[0]);
      setCourses((prev) => prev.some((course) => course.id === id)
        ? prev.map((course) => (course.id === id ? {
          ...loadedCourse,
          ...(course.pendingEdit ? { pendingEdit: course.pendingEdit, pendingEditUpdatedAt: course.pendingEditUpdatedAt } : {}),
        } : course))
        : [...prev, loadedCourse]);
      return true;
    } catch (e) {
      console.warn('Mavzu tarkibini yuklab bo‘lmadi:', e);
      return false;
    }
  }, []);

  /* Testlar ro'yxati boshida faqat sarlavha/soha/muallif kabi yengil
     ma'lumot yuklanadi (tez). Savollar (questions) og'ir bo'lgani uchun
     faqat aynan shu test ochilganda (yechish, tahrirlash, jonli test
     uchun tanlashda) alohida so'raladi — courses uchun ishlatilgan
     naqshning aynan o'zi. */
  const ensureTestContent = useCallback(async (id) => {
    const existing = tests.find((t) => t.id === id);
    if (existing && existing.questions !== undefined) return existing.questions;
    try {
      if (existing) {
        // Test ro'yxatda bor, faqat savollari hali yuklanmagan —
        // faqat shu maydonni so'raymiz (yengil so'rov).
        const rows = await sbRequest(`tests?select=id,questions&id=eq.${encodeURIComponent(id)}`);
        if (rows[0]) {
          setTests((prev) => prev.map((t) => (t.id === id ? { ...t, questions: rows[0].questions, questionCount: getQuestionCount(rows[0].questions || []) } : t)));
          return rows[0].questions;
        }
      } else {
        // Test ro'yxatda UMUMAN yo'q (masalan "Jonli test"ga xona kodi
        // orqali qo'shilgan ishtirokchida hali to'liq ro'yxat ulgurmagan
        // bo'lishi mumkin) — to'liq qatorni so'rab, ro'yxatga YANGI
        // element sifatida qo'shamiz (avvalgi .map() bu holatda hech
        // narsa qilmasdi, chunki mos keladigan element yo'q edi).
        const rows = await sbRequest(`tests?select=*&id=eq.${encodeURIComponent(id)}`);
        if (rows[0]) {
          const full = testFromRow(rows[0]);
          setTests((prev) => (prev.some((t) => t.id === id) ? prev.map((t) => (t.id === id ? full : t)) : [...prev, full]));
          return full.questions;
        }
      }
    } catch (e) {
      // Jim tarzda o'tkazib yuborish — keyingi urinishda qayta so'raladi.
    }
    return existing?.questions;
  }, [tests]);

  // Deep link ID eski yoki o‘chirilgan bo‘lsa, savol yuklanishini kutib
  // cheksiz spinner ko‘rsatmaymiz: testni aniq topib yoki "mavjud emas" deymiz.
  const loadTestForOpening = useCallback(async (id) => {
    const cached = tests.find((test) => test.id === id);
    if (cached && cached.questions !== undefined) return { status: 'ok', test: cached };
    try {
      const rows = await sbRequest(`tests?select=*&id=eq.${encodeURIComponent(id)}`);
      if (!rows?.length) return { status: 'missing' };
      const test = testFromRow(rows[0]);
      setTests((previous) => previous.some((item) => item.id === id)
        ? previous.map((item) => item.id === id ? test : item)
        : [...previous, test]);
      return { status: 'ok', test };
    } catch (error) {
      return { status: 'error', error };
    }
  }, [tests]);

  const loadTests = useCallback(async (force = false) => {
    const userId = session?.user?.id || null;
    const cacheKey = isAdmin ? 'admin' : userId ? 'user:' + userId : 'public';
    const loadState = testsLoadRef.current;
    if (!force && loadState.loadedKey === cacheKey) return;
    if (!force && loadState.requestKey === cacheKey && loadState.promise) return loadState.promise;
    if (!isSupabaseConfigured()) {
      setTestsLoadError('Testlarni yuklash uchun Supabase ulanishi sozlanmagan.');
      return;
    }
    const generation = ++loadState.generation;
    loadState.requestKey = cacheKey;
    setTestsLoading(true);
    setTestsLoadError(null);
    const request = (async () => {
      const controller = new AbortController();
      let timeoutId;
      try {
        const vis = visibilityFilter(userId, isAdmin);
        const visQ = vis ? '&' + vis : '';
        const columns = 'id,category_id,title,description,author,author_id,status,created_at,question_count';
        const [rows, testRevisionRows] = await Promise.race([
          Promise.all([
            (async () => {
              const allRows = [];
              const pageSize = 500;
              for (let offset = 0; ; offset += pageSize) {
                const page = await sbRequest(
                  'tests?select=' + columns + '&order=created_at.asc' + visQ + `&limit=${pageSize}&offset=${offset}`,
                  { signal: controller.signal },
                );
                allRows.push(...page);
                if (page.length < pageSize) break;
              }
              return allRows;
            })(),
            isAdmin ? sbSelectAllContentRevisions('tests', { signal: controller.signal }) : Promise.resolve([]),
          ]),
          new Promise((_, reject) => {
            timeoutId = setTimeout(() => {
              controller.abort();
              reject(new Error('Testlarni yuklash vaqti tugadi.'));
            }, 20000);
          }),
        ]);
        if (loadState.generation !== generation) return;
        const testRevisionsById = new Map(testRevisionRows.map((revision) => [String(revision.test_id), revision]));
        setTests((previous) => {
          const previousById = new Map(previous.map((test) => [test.id, test]));
          return rows.map((row) => {
            const next = testFromRow(row);
            const cached = previousById.get(next.id);
            const revision = testRevisionsById.get(String(next.id));
            const draft = revision?.draft;
            const pendingEdit = revision && next.status === 'approved' ? {
              categoryId: draft?.category_id || next.categoryId,
              title: draft?.title ?? next.title,
              description: draft?.description ?? next.description,
              questions: draft?.questions ?? cached?.questions ?? next.questions ?? [],
            } : undefined;
            const merged = { ...next, ...(pendingEdit ? { pendingEdit, pendingEditUpdatedAt: revision.updated_at } : {}) };
            return cached?.questions !== undefined
              ? { ...merged, questions: cached.questions, questionCount: cached.questionCount ?? merged.questionCount }
              : merged;
          });
        });
        loadState.loadedKey = cacheKey;
        setTestsLoadError(null);
      } catch (e) {
        if (loadState.generation === generation) {
          setTestsLoadError('Testlarni yuklab boʻlmadi. Internetni tekshirib, qayta urinib koʻring.');
          console.error('Testlar roʻyxatini yuklab boʻlmadi:', e);
        }
      } finally {
        clearTimeout(timeoutId);
        if (!controller.signal.aborted) controller.abort();
        if (loadState.generation === generation) {
          loadState.requestKey = null;
          loadState.promise = null;
          setTestsLoading(false);
        }
      }
    })();
    loadState.promise = request;
    return request;
  }, [isAdmin, session?.user?.id]);

  const loadAppData = useCallback(async (silent) => {
    let succeeded = false;
    let hasUsablePublicCache = false;
    const requestUserId = session?.user?.id || null;
    if (!silent) {
      setLoading(true);
      // Repeat visitors see the last public catalog immediately while the
      // edge/API refresh runs in the background. Only approved list metadata
      // is cached; private rows and lesson bodies never enter local storage.
      const cachedCatalog = !isAdmin && typeof window !== 'undefined' && window.location.pathname === '/'
        ? readPublicCatalogCache()
        : null;
      if (cachedCatalog) {
        hasUsablePublicCache = true;
        setCategories(cachedCatalog.categoryRows.map(categoryFromRow));
        setCourses((previous) => {
          const previousById = new Map(previous.map((course) => [course.id, course]));
          return cachedCatalog.courseRows.map((row) => {
            const next = courseFromRow(row);
            const cached = previousById.get(next.id);
            return cached?.content !== undefined
              ? { ...next, content: cached.content, videoUrl: cached.videoUrl || next.videoUrl }
              : next;
          });
        });
        setLoading(false);
      }
    }
    setError(null);
    if (!isSupabaseConfigured()) {
      setError('Supabase ulanish maʼlumotlari hali kiritilmagan. Kod faylining yuqori qismidagi SUPABASE_URL va SUPABASE_ANON_KEY qatorlarini toʻldiring.');
      if (!silent) setLoading(false);
      return;
    }
    try {
      const myId = session?.user?.id;
      const vis = visibilityFilter(myId, isAdmin);
      const visQ = vis ? `&${vis}` : '';
      const courseListCols = 'id,category_id,title,summary,video_url,author,author_id,status,created_at';
      const initialDataController = new AbortController();
      let initialDataTimeoutId;
      let fallbackCatalogTimer;
      let catRows;
      let courseRows;
      let courseRevisionRows = [];
      const requestCatalog = () => Promise.all([
        sbSelect('categories', vis, 'created_at', { signal: initialDataController.signal }),
        sbRequest(`courses?select=${courseListCols}&order=created_at.asc${visQ}`, { signal: initialDataController.signal }),
        isAdmin ? sbSelectAllContentRevisions('courses', { signal: initialDataController.signal }) : Promise.resolve([]),
      ]);
      const earlyCatalogPromise = !myId && !isAdmin && typeof window !== 'undefined'
        ? window.__upcourseInitialCatalogPromise
        : null;
      const initialCatalogPromise = earlyCatalogPromise
        ? Promise.any([
            Promise.resolve(earlyCatalogPromise).then((catalog) => {
              if (catalog && Array.isArray(catalog.categoryRows) && Array.isArray(catalog.courseRows)) {
                return [catalog.categoryRows, catalog.courseRows, []];
              }
              throw new Error('Tezkor katalog mavjud emas.');
            }),
            // Keep the edge request as the first path, but start the direct
            // Supabase fallback after a short grace period instead of waiting
            // for the edge timeout. The first successful response wins.
            new Promise((resolve) => {
              fallbackCatalogTimer = setTimeout(resolve, 1400);
            }).then(requestCatalog),
          ])
        : requestCatalog();
      try {
        [catRows, courseRows, courseRevisionRows] = await Promise.race([
          initialCatalogPromise,
          new Promise((_, reject) => {
            initialDataTimeoutId = setTimeout(() => {
              initialDataController.abort();
              reject(new Error('Bosh sahifa maʼlumotlarini yuklash vaqti tugadi.'));
            }, 12000);
          }),
        ]);
      } finally {
        clearTimeout(initialDataTimeoutId);
        clearTimeout(fallbackCatalogTimer);
        if (!initialDataController.signal.aborted) initialDataController.abort();
      }

      // Admin panel so‘rovi akkaunt almashganidan keyin tugasa, eski
      // akkauntning yopiq materiallarini yangi sessiyaga qo‘shmaymiz.
      if (requestUserId && activeUserIdRef.current !== requestUserId) return false;

      if (typeof window !== 'undefined' && window.location.pathname === '/') {
        writePublicCatalogCache(catRows, courseRows);
      }
      setCategories(catRows.map(categoryFromRow));
      const courseRevisionsById = new Map(courseRevisionRows.map((revision) => [String(revision.course_id), revision]));
      setCourses((previous) => {
        const previousById = new Map(previous.map((course) => [course.id, course]));
        return courseRows.map((row) => {
          const next = courseFromRow(row);
          const cached = previousById.get(next.id);
          const revision = courseRevisionsById.get(String(next.id));
          const draft = revision?.draft;
          const pendingEdit = revision && next.status === 'approved' ? {
            categoryId: draft?.category_id || next.categoryId,
            title: draft?.title ?? next.title,
            summary: draft?.summary ?? next.summary,
            content: draft?.content ?? cached?.content ?? next.content ?? '',
            videoUrl: draft?.video_url ?? next.videoUrl,
          } : undefined;
          const merged = { ...next, ...(pendingEdit ? { pendingEdit, pendingEditUpdatedAt: revision.updated_at } : {}) };
          return cached?.content !== undefined
            ? { ...merged, content: cached.content, videoUrl: cached.videoUrl || merged.videoUrl }
            : merged;
        });
      });
      succeeded = true;
    } catch (e) {
      // Ko'pincha bu vaqtinchalik tarmoq uzilishi bo'ladi (qayta urinilsa
      // odatda ishlab ketadi) — shuning uchun foydalanuvchiga texnik
      // tafsilotlar emas, sodda va tinch xabar ko'rsatamiz.
      // "Jim" (silent) qayta yuklashda esa ekranda allaqachon ma'lumot
      // turibdi — shu xabarni ko'rsatib, uni bekorga "yuklab bo'lmadi"
      // holatiga o'tkazib yubormaymiz, faqat konsolga yozib qo'yamiz.
      if (!silent && !hasUsablePublicCache) setError('Ma\u02bblumotlarni yuklab bo\u02bblmadi. Internetni tekshirib, qayta urinib ko\u02bbring.');
      else console.error('Fon rejimida qayta yuklashda xatolik:', e);
    }
    if (!silent) setLoading(false);
    return succeeded;
  }, [isAdmin, session?.user?.id]);

  const finishLiveEntry = useCallback(() => {
    if (!liveEntryActive) return;
    setLiveEntryActive(false);
    setReadingActive(false);
    if (!initialFetchRef.current) {
      initialFetchRef.current = true;
      void loadAppData();
    }
  }, [liveEntryActive, loadAppData]);

  const finishSharedTestEntry = useCallback(() => {
    if (!sharedTestEntryActive) return;
    setSharedTestEntryActive(false);
    if (!initialFetchRef.current) {
      initialFetchRef.current = true;
      void loadAppData();
    }
  }, [sharedTestEntryActive, loadAppData]);

  // Yangiliklar kurslar sahifasining birinchi chizilishiga kerak emas.
  // So‘rovni faqat Yangiliklar yoki Admin bo‘limi ochilganda yuboramiz.
  const loadNews = useCallback(async () => {
    const state = newsLoadRef.current;
    if (state.loaded) return;
    if (state.promise) return state.promise;
    setNewsLoading(true);
    state.promise = sbSelect('news')
      .then((rows) => {
        setNews(rows.map(newsFromRow));
        state.loaded = true;
      })
      .catch((e) => {
        console.error('Yangiliklarni yuklab bo‘lmadi:', e);
      })
      .finally(() => { state.promise = null; setNewsLoading(false); });
    return state.promise;
  }, []);

  // Oddiy foydalanuvchining tasdiqlanmagan/shaxsiy materiallari kerak
  // bo‘lganda (Profil ochilganda) olinadi. Ommaviy qatorlar qayta
  // yuklanmaydi; shu bilan login ortidan keladigan katta takroriy so‘rov
  // kichik, muallifga tegishli so‘rovlarga aylanadi.
  const loadOwnPrivateContent = useCallback(async (userId) => {
    if (!userId) return;
    const state = ownContentLoadRef.current;
    if (state.loadedFor === userId) return;
    if (state.promise) return state.promise;
    const generation = state.generation;
    state.promise = Promise.all([
      sbSelect('categories', `author_id=eq.${encodeURIComponent(userId)}&status=neq.approved`),
      sbRequest(`courses?select=id,category_id,title,summary,video_url,author,author_id,status,created_at&author_id=eq.${encodeURIComponent(userId)}&status=neq.approved`),
    ]).then(([categoryRows, courseRows]) => {
      if (ownContentLoadRef.current.generation !== generation || activeUserIdRef.current !== userId) return;
      setCategories((previous) => {
        const byId = new Map(previous
          .filter((item) => item.status === 'approved' || item.authorId === userId)
          .map((item) => [item.id, item]));
        categoryRows.map(categoryFromRow).forEach((item) => byId.set(item.id, item));
        return [...byId.values()];
      });
      setCourses((previous) => {
        const byId = new Map(previous
          .filter((item) => item.status === 'approved' || item.authorId === userId)
          .map((item) => [item.id, item]));
        courseRows.map(courseFromRow).forEach((item) => {
          const cached = byId.get(item.id);
          byId.set(item.id, cached?.content !== undefined
            ? { ...item, content: cached.content, videoUrl: cached.videoUrl || item.videoUrl }
            : item);
        });
        return [...byId.values()];
      });
      state.loadedFor = userId;
    }).catch((e) => {
      console.error('Shaxsiy materiallarni yuklab bo‘lmadi:', e);
    }).finally(() => { state.promise = null; });
    return state.promise;
  }, []);

  /* 1) Kontentni (kurslar/testlar/kategoriyalar) DARHOL, kirish holatini
     kutmasdan so'raymiz — sahifa ochilgan zahoti, bir marta. Bu payt
     session/isAdmin hali aniqlanmagan bo'lishi mumkin, lekin bu muammo
     emas: visibilityFilter bo'sh/false qiymatlar bilan chaqirilganda
     avtomatik "faqat ommaviy (approved) kontent" so'raydi — bu
     aksariyat (login qilmagan yoki oddiy) foydalanuvchi uchun to'g'ri
     va yetarli. Shu tufayli LCP (birinchi mazmunli chizilish) endi
     autentifikatsiya zanjirini kutib turmaydi. */
  useEffect(() => {
    if (initialFetchRef.current) return;
    // Shared live/test links need only their room or test data on entry.
    // Defer the unrelated course catalog until the visitor leaves that flow.
    if (initialDeepLink?.type === 'live' || initialDeepLink?.type === 'test') return;
    initialFetchRef.current = true;
    loadAppData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Testlar ro‘yxati faqat uni ishlatadigan bo‘limlar ochilganda olinadi. */
  useEffect(() => {
    const testsNeeded = !liveEntryActive && !sharedTestEntryActive && (tab === 'testlar' || tab === 'profil' || (tab === 'admin' && isAdmin));
    if (!testsNeeded || authLoading) return;
    loadTests();
  }, [tab, viewingUsername, authLoading, isAdmin, loadTests, liveEntryActive, sharedTestEntryActive]);

  useEffect(() => {
    if (authLoading || loading) return;
    if (tab === 'yangiliklar' || (tab === 'admin' && isAdmin)) loadNews();
    if (tab === 'profil' && session?.user?.id) loadOwnPrivateContent(session.user.id);
    // Adminning barcha materiallari faqat Admin paneli ochilganda kerak.
    if (tab === 'admin' && isAdmin && !adminContentLoadedRef.current) {
      adminContentLoadedRef.current = true;
      loadAppData(true).then((loaded) => {
        if (!loaded) adminContentLoadedRef.current = false;
      });
    }
  }, [tab, authLoading, loading, isAdmin, session?.user?.id, loadNews, loadOwnPrivateContent, loadAppData]);

  /* Ulashilgan mavzu havolasi orqali kirilganda (?course=ID), ro'yxatga
     kirmagan mavzuni ID bo'yicha yuklaymiz. Testni DeferredTestsView
     aynan o'z ID'si orqali to'g'ridan-to'g'ri ochadi; kurs katalogini
     kutmaydi. */
  useEffect(() => {
    if (loading || authLoading || !initialDeepLink) return;
    let cancelled = false;
    (async () => {
      try {
        if (initialDeepLink.type === 'course') {
          const rows = await sbSelect('courses', `id=eq.${initialDeepLink.value}`);
          const row = rows[0];
          if (!cancelled && row && (row.status === 'private' || row.status === 'approved')) {
            setCourses((prev) => (prev.some((c) => c.id === row.id) ? prev : [...prev, courseFromRow(row)]));
          }
        }
      } catch (e) {
        // Havola noto'g'ri yoki narsa o'chirilgan bo'lishi mumkin — jim o'tkaziladi.
      }
    })();
    return () => { cancelled = true; };
  }, [loading, authLoading, initialDeepLink]);

  async function addCategory(data) {
    if (!isAdmin) { setActionError('Bu amal faqat administrator uchun.'); return false; }
    const row = { id: uid(), name: data.name, authorId: session?.user?.id };
    try {
      await sbInsert('categories', categoryToRow(row));
      setCategories([...categories, row]);
      setActionError(null);
      return true;
    } catch (e) {
      setActionError('Sohani saqlashda xatolik yuz berdi. Internetni va Supabase sozlamalarini tekshiring.');
      return false;
    }
  }
  async function renameCategory(id, oldName, newName) {
    if (!newName.trim() || newName.trim() === oldName) return false;
    const category = categories.find((item) => item.id === id);
    const mine = category?.authorId === session?.user?.id;
    if (!isAdmin && !mine) { setActionError('Faqat o‘zingiz yaratgan sohani o‘zgartirishingiz mumkin.'); return false; }
    try {
      await sbUpdate('categories', id, { name: newName.trim() });
      setCategories(categories.map((c) => (c.id === id ? { ...c, name: newName.trim() } : c)));
      setActionError(null);
      return true;
    } catch (e) {
      setActionError('Soha nomini oʻzgartirishda xatolik yuz berdi.');
      return false;
    }
  }
  async function deleteCategory(id, name) {
    if (!isAdmin) { setActionError('Bu amal faqat administrator uchun.'); return false; }
    try {
      // Shu sohaga tegishli barcha mavzu va testlarni ham bazadan o'chiramiz —
      // aks holda ular "egasiz" (orphan) qatorlar sifatida bazada qolib,
      // hajmni bekorga band qilib turaveradi.
      const relatedCourses = courses.filter((c) => c.categoryId === id);
      const relatedTestRows = await sbRequest('tests?select=id&category_id=eq.' + encodeURIComponent(id));
      await Promise.all([
        ...relatedCourses.map((c) => sbDelete('courses', c.id)),
        ...relatedTestRows.map((test) => sbDelete('tests', test.id)),
      ]);
      await sbDelete('categories', id);
      setCategories(categories.filter((c) => c.id !== id));
      setCourses(courses.filter((c) => c.categoryId !== id));
      setTests(tests.filter((t) => t.categoryId !== id));
      setActionError(null);
      return true;
    } catch (e) {
      setActionError('Sohani oʻchirishda xatolik yuz berdi.');
      return false;
    }
  }

  /* Kurs/test qoʻshilganda erkin "soha nomi"ni mavjud sohaga bogʻlaydi
     yoki (topilmasa) admin tekshiruvi kutilayotgan yangi soha yaratadi. */
  async function resolveCategoryId(name, authorId, authorName) {
    const trimmed = (name || '').trim();
    if (!trimmed) return null;
    const existing = categories.find((c) => c.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (existing) return existing.id;
    const row = { id: uid(), name: trimmed, author: authorName || '', authorId, status: 'pending' };
    await sbInsert('categories', categoryToRow(row));
    setCategories((prev) => [...prev, row]);
    return row.id;
  }

  async function submitCourse(data) {
    if (!session) { setActionError('Mavzu qoʻshish uchun avval Google orqali kiring.'); return null; }
    const authorName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : '';
    let categoryId = data.categoryId;
    if (!categoryId && data.categoryName) {
      try {
        categoryId = await resolveCategoryId(data.categoryName, session.user.id, authorName);
      } catch (e) {
        setActionError('Sohani yaratishda xatolik yuz berdi.');
        return null;
      }
    }
    const row = { id: uid(), categoryId, title: data.title, summary: data.summary, content: data.content, videoUrl: data.videoUrl || '', author: authorName, authorId: session.user.id, status: data.visibility === 'private' ? 'private' : 'pending' };
    try {
      await sbInsert('courses', courseToRow(row));
      setCourses((previous) => [row, ...previous.filter((item) => item.id !== row.id)]);
      setActionError(null);
      return row.id;
    } catch (e) {
      setActionError('Mavzuni saqlashda xatolik yuz berdi.');
      return null;
    }
  }
  async function approveCourse(id, title) {
    if (!isAdmin) { setActionError('Bu amal faqat administrator uchun.'); return false; }
    try {
      const current = courses.find((item) => item.id === id);
      if (current?.pendingEdit && current.status === 'approved') {
        const draft = current.pendingEdit;
        await sbUpdate('courses', id, {
          category_id: draft.categoryId || null,
          title: draft.title,
          summary: draft.summary || '',
          content: draft.content || '',
          video_url: draft.videoUrl || null,
          status: 'approved',
        });
        await sbDeleteContentRevision('courses', id);
        setCourses((previous) => previous.map((item) => item.id === id
          ? { ...item, ...draft, status: 'approved', pendingEdit: undefined, pendingEditUpdatedAt: undefined }
          : item));
      } else {
        await sbUpdate('courses', id, { status: 'approved' });
        setCourses((previous) => previous.map((item) => (item.id === id ? { ...item, status: 'approved' } : item)));
      }
      const course = courses.find((item) => item.id === id);
      const cat = course && categories.find((item) => item.id === (course.pendingEdit?.categoryId || course.categoryId) && item.status === 'pending');
      if (cat) {
        await sbUpdate('categories', cat.id, { status: 'approved' });
        setCategories((previous) => previous.map((item) => (item.id === cat.id ? { ...item, status: 'approved' } : item)));
      }
      setActionError(null);
      return true;
    } catch (e) {
      setActionError('Tasdiqlashda xatolik yuz berdi.');
      return false;
    }
  }
  async function updateCourse(id, data, title, sourceItem = null) {
    const current = courses.find((item) => item.id === id) || sourceItem;
    const mine = current?.authorId === session?.user?.id;
    if (!isAdmin && !mine) { setActionError('Faqat o‘zingiz yaratgan mavzuni tahrirlashingiz mumkin.'); return false; }
    try {
      if (isAdmin) {
        await sbUpdate('courses', id, courseToRow({ ...current, ...data, id, status: 'approved' }));
        if (current?.pendingEdit) await sbDeleteContentRevision('courses', id);
        setCourses((previous) => previous.map((item) => item.id === id
          ? { ...item, ...data, status: 'approved', pendingEdit: undefined, pendingEditUpdatedAt: undefined }
          : item));
      } else if (current.status === 'approved') {
        await sbUpsertContentRevision('courses', id, session.user.id, data);
        setCourses((previous) => previous.map((item) => item.id === id
          ? { ...item, pendingEdit: data, pendingEditUpdatedAt: new Date().toISOString() }
          : item));
      } else {
        await sbUpdate('courses', id, {
          category_id: data.categoryId || null,
          title: data.title,
          summary: data.summary || '',
          content: data.content || '',
          video_url: data.videoUrl || null,
        });
        setCourses((previous) => previous.map((item) => item.id === id ? { ...item, ...data } : item));
      }
      setActionError(null);
      return true;
    } catch (e) {
      console.error('Mavzuni tahrirlashda xatolik:', e);
      setActionError('Tahrirlashni saqlab bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring.');
      return false;
    }
  }
  async function deleteCourse(id, title) {
    const mine = courses.find((c) => c.id === id)?.authorId === session?.user?.id;
    if (!isAdmin && !mine) { setActionError('Bu amal faqat administrator uchun.'); return false; }
    try {
      await sbDelete('courses', id);
      setCourses(courses.filter((c) => c.id !== id));
      setActionError(null);
      return true;
    } catch (e) {
      setActionError('Mavzuni oʻchirishda xatolik yuz berdi.');
      return false;
    }
  }

  async function submitTest(data) {
    if (!session) { setActionError('Test qoʻshish uchun avval Google orqali kiring.'); return null; }
    // Bir necha marta tez bosish yoki takroriy submit event ikki qator
    // yaratmasin. Forma ichidagi tugma ham alohida qulflanadi.
    if (testSubmitInFlightRef.current) return null;
    testSubmitInFlightRef.current = true;
    try {
      const authorName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : '';
      let categoryId = data.categoryId;
      if (!categoryId && data.categoryName) {
        try {
          categoryId = await resolveCategoryId(data.categoryName, session.user.id, authorName);
        } catch (e) {
          setActionError('Sohani yaratishda xatolik yuz berdi.');
          return null;
        }
      }
      const row = { id: uid(), categoryId, title: data.title, description: data.description, questions: data.questions, questionCount: getQuestionCount(data.questions), author: authorName, authorId: session.user.id, status: data.visibility === 'private' ? 'private' : 'pending' };
      try {
        await sbInsert('tests', testToRow(row));
        setTests((previous) => [row, ...previous.filter((item) => item.id !== row.id)]);
        setActionError(null);
        return row.id;
      } catch (e) {
        setActionError('Testni saqlashda xatolik yuz berdi.');
        return null;
      }
    } finally {
      testSubmitInFlightRef.current = false;
    }
  }
  async function approveTest(id, title) {
    if (!isAdmin) { setActionError('Bu amal faqat administrator uchun.'); return false; }
    try {
      const current = tests.find((item) => item.id === id);
      if (current?.pendingEdit && current.status === 'approved') {
        const draft = current.pendingEdit;
        await sbUpdate('tests', id, {
          category_id: draft.categoryId || null,
          title: draft.title,
          description: draft.description || '',
          questions: draft.questions || [],
          status: 'approved',
        });
        await sbDeleteContentRevision('tests', id);
        setTests((previous) => previous.map((item) => item.id === id
          ? { ...item, ...draft, status: 'approved', questionCount: getQuestionCount(draft.questions), pendingEdit: undefined, pendingEditUpdatedAt: undefined }
          : item));
      } else {
        await sbUpdate('tests', id, { status: 'approved' });
        setTests((previous) => previous.map((item) => (item.id === id ? { ...item, status: 'approved' } : item)));
      }
      const test = tests.find((item) => item.id === id);
      const cat = test && categories.find((item) => item.id === (test.pendingEdit?.categoryId || test.categoryId) && item.status === 'pending');
      if (cat) {
        await sbUpdate('categories', cat.id, { status: 'approved' });
        setCategories((previous) => previous.map((item) => (item.id === cat.id ? { ...item, status: 'approved' } : item)));
      }
      setActionError(null);
      return true;
    } catch (e) {
      setActionError('Tasdiqlashda xatolik yuz berdi.');
      return false;
    }
  }
  async function updateTest(id, data, title, sourceItem = null) {
    const current = tests.find((item) => item.id === id) || sourceItem;
    const mine = current?.authorId === session?.user?.id;
    if (!isAdmin && !mine) { setActionError('Faqat o‘zingiz yaratgan testni tahrirlashingiz mumkin.'); return false; }
    try {
      if (isAdmin) {
        await sbUpdate('tests', id, testToRow({ ...current, ...data, id, status: 'approved' }));
        if (current?.pendingEdit) await sbDeleteContentRevision('tests', id);
        setTests((previous) => previous.map((item) => item.id === id
          ? { ...item, ...data, status: 'approved', pendingEdit: undefined, pendingEditUpdatedAt: undefined }
          : item));
      } else if (current.status === 'approved') {
        await sbUpsertContentRevision('tests', id, session.user.id, data);
        setTests((previous) => previous.map((item) => item.id === id
          ? { ...item, pendingEdit: data, pendingEditUpdatedAt: new Date().toISOString() }
          : item));
      } else {
        await sbUpdate('tests', id, {
          category_id: data.categoryId || null,
          title: data.title,
          description: data.description || '',
          questions: data.questions || [],
        });
        setTests((previous) => previous.map((item) => item.id === id ? { ...item, ...data, questionCount: getQuestionCount(data.questions) } : item));
      }
      setActionError(null);
      return true;
    } catch (e) {
      console.error('Testni tahrirlashda xatolik:', e);
      setActionError('Tahrirlashni saqlab bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring.');
      return false;
    }
  }
  async function deleteTest(id, title) {
    const target = tests.find((t) => t.id === id);
    const mine = target?.authorId === session?.user?.id;
    if (!isAdmin && !mine) { setActionError('Bu amal faqat administrator uchun.'); return false; }
    try {
      await sbDelete('tests', id);
      setTests(tests.filter((t) => t.id !== id));
      setActionError(null);
      // Testga tegishli savol rasmlarini ombordan ham tozalaymiz (fon rejimida,
      // natijasini kutmasdan — foydalanuvchi ekranida darhol o'chgandek ko'rinsin).
      const imageUrls = (target?.questions || []).map((q) => q.imageUrl).filter(Boolean);
      imageUrls.forEach((url) => { sbDeleteImage(url); });
      return true;
    } catch (e) {
      setActionError('Testni oʻchirishda xatolik yuz berdi.');
      return false;
    }
  }

  async function addNews(data) {
    if (!isAdmin) { setActionError('Bu amal faqat administrator uchun.'); return false; }
    const row = { ...data, id: uid() };
    try {
      await sbInsert('news', newsToRow(row));
      setNews([row, ...news]);
      setActionError(null);
      return true;
    } catch (e) {
      setActionError('Yangilikni saqlashda xatolik yuz berdi.');
      return false;
    }
  }
  async function deleteNews(id, title) {
    if (!isAdmin) { setActionError('Bu amal faqat administrator uchun.'); return false; }
    try {
      await sbDelete('news', id);
      setNews(news.filter((n) => n.id !== id));
      setActionError(null);
      return true;
    } catch (e) {
      setActionError('Yangilikni oʻchirishda xatolik yuz berdi.');
      return false;
    }
  }

  function goTo(id) {
    const prevTab = tab;
    setViewingUsername(null);
    setTab(id);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('section')) {
        url.searchParams.set('section', id);
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch (e) { /* URL holatini yangilab bo‘lmasa, oddiy navigatsiya davom etadi */ }
    if (id !== prevTab) nav.pushNav(() => setTab(prevTab));
  }

  async function openArenaProfile(userId) {
    if (!userId) return;
    try {
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', userId)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!data?.username) {
        setActionError('Bu ishtirokchining profili hali toʻliq sozlanmagan.');
        return;
      }
      setActionError(null);
      openPublicProfile(data.username);
    } catch (e) {
      setActionError('Profilni ochib boʻlmadi. Qayta urinib koʻring.');
    }
  }

  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  useEffect(() => {
    function handleSearchShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setGlobalSearchOpen(true);
      }
    }
    document.addEventListener('keydown', handleSearchShortcut);
    return () => document.removeEventListener('keydown', handleSearchShortcut);
  }, []);

  function openSearchItem(kind, id) {
    setGlobalSearchOpen(false);
    if (kind === 'test') {
      setTestOpenRequest({ id, requestId: ++testOpenRequestSeq.current });
    } else if (kind === 'testCategory') {
      setTestCategoryOpenRequest(id);
    } else {
      setOpenRequest({ type: kind, id });
    }
    goTo(kind === 'course' || kind === 'courseCategory' ? 'kurslar' : 'testlar');
  }

  function consumeTestOpenRequest(requestId) {
    setTestOpenRequest((request) => request?.requestId === requestId ? null : request);
  }

  function openSharedResource(type, resource) {
    if (!resource?.id) return;
    if (type === 'course') {
      const item = { id: resource.id, categoryId: resource.category_id || null, title: resource.title || 'Mavzu', summary: resource.summary || '', content: resource.content || '', videoUrl: resource.video_url || '', author: resource.author || '', authorId: resource.author_id || null, status: resource.status || 'private', sharedWithMe: true };
      setCourses((current) => [...current.filter((row) => row.id !== item.id), item]);
      openFromProfile('kurslar', item.id);
    } else {
      const item = { id: resource.id, categoryId: resource.category_id || null, title: resource.title || 'Test', description: resource.description || '', questions: Array.isArray(resource.questions) ? resource.questions : [], author: resource.author || '', authorId: resource.author_id || null, status: resource.status || 'private', sharedWithMe: true, questionCount: Array.isArray(resource.questions) ? resource.questions.length : 0 };
      setTests((current) => [...current.filter((row) => row.id !== item.id), item]);
      openFromProfile('testlar', item.id);
    }
  }

  function openSearchProfile(username) {
    openPublicProfile(username, 'kurslar');
  }

  function shareResourceToChat(type, item) {
    if (!item?.id) return;
    setCommunityDirectRequest(null);
    setPendingChatShare({ kind: type, id: item.id, title: item.title || 'Ulashilgan material', data: item });
    setTab('yangiliklar');
  }

  function openCommunityDirect(userId) {
    if (!userId || (session?.user?.id && userId === session.user.id)) return;
    setPendingChatShare(null);
    if (session?.user?.id) setCommunityDirectRequest({ userId, nonce: Date.now() });
    setViewingUsername(null);
    setTab('yangiliklar');
  }

  function openCommunityChatFromSearch(chat) {
    if (!chat?.id) return;
    setCommunityDirectRequest(null);
    setCommunityChatRequest({ chatId: chat.id, kind: chat.kind, isMember: chat.is_member, nonce: Date.now() });
    setGlobalSearchOpen(false);
    setTab('yangiliklar');
  }

  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const createMenuDeskRef = useRef(null);
  useEffect(() => {
    if (!createMenuOpen) return;
    function handler(e) {
      const insideDesk = createMenuDeskRef.current && createMenuDeskRef.current.contains(e.target);
      if (!insideDesk) setCreateMenuOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [createMenuOpen]);

  function pickCreate(kind) {
    setCreateMenuOpen(false);
    goToCommunity(kind);
  }

  return (
    <SectionLoadingProvider>
    <NavContext.Provider value={nav}>
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
    <div className="min-h-dvh w-full overflow-x-clip md:flex" style={{ background: C.paper }}>
      <style>{`
        * { box-sizing: border-box; }
        button:focus-visible, input:focus-visible, textarea:focus-visible { outline-offset: 2px; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

        /* Bo'lim almashganda yumshoq, sezilar-sezilmas animatsiya (faqat CSS,
           tarmoq so'roviga aloqasi yo'q, tezlikka ta'sir qilmaydi) */
        @keyframes appFadeSlide {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .app-fade-slide { animation: appFadeSlide 220ms ease; }
        @media (prefers-reduced-motion: reduce) {
          .app-fade-slide { animation: none; }
        }

        /* Jonli test — taymer oxirgi soniyalarda sekin "nafas olish" effekti
           (diqqat tortish uchun, konfetti emas) */
        @keyframes livePulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.55; }
        }
        .live-pulse { animation: livePulse 1s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .live-pulse { animation: none; }
        }

        /* Navigatsiya tugmalari — faol holat va bosilish silliq o'tishi */
        .nav-btn {
          transition: background-color 200ms ease, color 200ms ease, transform 150ms ease;
        }
        .nav-btn:active { transform: scale(0.94); }
      `}</style>

      {/* Desktop yon navigatsiya paneli — mobil ekranlarda yashirin */}
      {!readingActive && (
        <aside
          className="hidden md:flex md:w-56 md:shrink-0 md:self-stretch"
          style={{ background: `linear-gradient(180deg, ${C.cover}, ${C.coverDeep})` }}
        >
          <div className="sticky top-0 flex h-screen w-full flex-col px-4 py-6">
          <div className="flex items-center gap-2 px-2 mb-8">
            <BrandMark size={26} />
            <span className="text-[15px]" style={{ ...fontDisplay, color: C.white, fontWeight: 700 }}>UpCourse Uz</span>
          </div>
          <button type="button" onClick={() => setGlobalSearchOpen(true)} className="nav-btn mb-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] focus-visible:outline focus-visible:outline-2" style={{ ...fontBody, color: 'rgba(251,250,243,0.8)', border: `1px solid ${C.coverLine}`, outlineColor: C.gold }}>
            <Search size={16} />
            <span className="flex-1">Qidirish</span>
            <kbd className="text-[10px] opacity-70">Ctrl K</kbd>
          </button>
          <div className="flex flex-col gap-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const activeTab = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => goTo(t.id)}
                  className="nav-btn flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] focus-visible:outline focus-visible:outline-2"
                  style={{
                    ...fontBody,
                    color: activeTab ? C.cover : 'rgba(251,250,243,0.8)',
                    background: activeTab ? C.gold : 'transparent',
                    outlineColor: C.gold,
                    fontWeight: activeTab ? 600 : 400,
                  }}
                >
                  <Icon size={16} />
                  {t.label}
                </button>
              );
            })}
            <div className="relative" ref={createMenuDeskRef}>
              <button
                onClick={() => setCreateMenuOpen((v) => !v)}
                className="nav-btn flex items-center gap-3 px-3 py-2.5 mt-2 rounded-xl text-[14px] focus-visible:outline focus-visible:outline-2 w-full"
                style={{ ...fontBody, color: C.cover, background: C.goldSoft, outlineColor: C.gold, fontWeight: 600 }}
              >
                <Plus size={16} />
                Yaratish
              </button>
              {createMenuOpen && (
                <div
                  className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl overflow-hidden"
                  style={{ background: C.surface, border: `1px solid ${C.rule}`, boxShadow: '0 8px 20px rgba(0,0,0,0.18)' }}
                >
                  <button
                    onClick={() => pickCreate('kurslar')}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[14px] text-left transition-colors"
                    style={{ ...fontBody, color: C.ink }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = C.paperSoft)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <BookOpen size={15} style={{ color: C.gold }} /> Mavzu yaratish
                  </button>
                  <button
                    onClick={() => pickCreate('testlar')}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[14px] text-left transition-colors"
                    style={{ ...fontBody, color: C.ink, borderTop: `1px solid ${C.rule}` }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = C.paperSoft)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <ListChecks size={15} style={{ color: C.gold }} /> Test yaratish
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="flex-1" />
          <div className="flex flex-col gap-1 pt-3" style={{ borderTop: `1px solid ${C.coverLine}` }}>
            {isAdmin && (
              <button
                onClick={() => goTo('admin')}
                className="nav-btn flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px]"
                style={{
                  ...fontBody,
                  color: tab === 'admin' ? C.cover : 'rgba(251,250,243,0.8)',
                  background: tab === 'admin' ? C.gold : 'transparent',
                  fontWeight: tab === 'admin' ? 600 : 400,
                }}
              >
                <ShieldCheck size={16} />
                Admin panel
              </button>
            )}
            <button
              onClick={() => goTo('about')}
              className="nav-btn flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px]"
              style={{
                ...fontBody,
                color: tab === 'about' ? C.cover : 'rgba(251,250,243,0.8)',
                background: tab === 'about' ? C.gold : 'transparent',
                fontWeight: tab === 'about' ? 600 : 400,
              }}
            >
              <Info size={16} />
              Biz haqimizda
            </button>
            <button
              onClick={toggleTheme}
              className="nav-btn flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px]"
              style={{ ...fontBody, color: 'rgba(251,250,243,0.8)' }}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              {theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim'}
            </button>
          </div>
          </div>
        </aside>
      )}

      <div className="flex-1 min-w-0 pb-24 md:pb-0 min-h-screen flex flex-col">

      {/* Ixcham top-bar (Instagram/Telegram uslubida) — bosh sahifada brend, boshqa bo'limlarda o'sha bo'lim nomi */}
      {!readingActive && <header className="sticky top-0 z-30 md:hidden" style={{ background: `linear-gradient(180deg, ${C.cover}, ${C.coverDeep})` }}>
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
          {tab === 'kurslar' ? (
            <div className="flex items-center gap-2 min-w-0">
              <BrandMark size={28} />
              <span className="text-lg truncate" style={{ ...fontDisplay, color: C.white, fontWeight: 700 }}>UpCourse Uz</span>
            </div>
          ) : (
            (() => {
              const meta = getTabMeta(tab);
              const Icon = meta.icon;
              return (
                <div className="flex items-center gap-2 min-w-0">
                  <Icon size={18} style={{ color: C.gold, flexShrink: 0 }} />
                  <span className="text-base truncate" style={{ ...fontDisplay, color: C.white, fontWeight: 600 }}>{meta.label}</span>
                </div>
              );
            })()
          )}
          <button type="button" onClick={() => setGlobalSearchOpen(true)} aria-label="Kurslar, testlar va profillarni qidirish" className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ color: C.goldSoft, border: `1px solid ${C.coverLine}` }}>
            <Search size={18} />
          </button>
          {!readingActive && (
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Kunduzgi rejimga oʻtish' : 'Tungi rejimga oʻtish'}
              className="md:hidden w-8 h-8 flex items-center justify-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 flex-shrink-0"
              style={{ border: `1px solid ${C.coverLine}`, color: C.goldSoft, outlineColor: C.gold }}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          )}
        </div>
      </header>}

      {/* Content */}
      <main className={tab === 'arena' ? "flex-1 w-full px-2 sm:px-4 pt-3 pb-6" : readingActive ? "flex-1 max-w-5xl mx-auto px-4 sm:px-6 pt-3 sm:pt-4 pb-6 w-full" : "flex-1 max-w-5xl mx-auto px-5 sm:px-8 pt-4 pb-8 w-full"}>
        {(loading && !skipMainLoadingGate && tab !== 'kurslar') ? (
          <div aria-busy="true" aria-label="Yuklanmoqda">
            {/* Sarlavha (masalan "6 ta soha" / "Kurslar") oʻrnidagi skelet */}
            <div className="mb-6">
              <div className="h-3 rounded-sm mb-2" style={{ background: C.rule, width: '80px', opacity: 0.55 }} />
              <div className="h-7 rounded-sm" style={{ background: C.rule, width: '150px', opacity: 0.45 }} />
            </div>

            {/* Qidiruv maydoni oʻrnidagi skelet */}
            <div
              className="h-[50px] rounded-sm mb-5 flex items-center px-3.5"
              style={{ background: C.surface, border: `1px solid ${C.rule}` }}
            >
              <Search size={18} style={{ color: C.rule }} />
            </div>

            {/* Kartochkalar oʻrnidagi skelet — haqiqiy soha/mavzu kartochkasi bilan bir xil shakl */}
            <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-2 p-3 sm:p-4 rounded-sm"
                  style={{ background: C.surface, border: `1px solid ${C.rule}` }}
                >
                  <div className="flex items-start min-w-0 flex-1">
                    <div className="flex-shrink-0 w-9 h-6 rounded-sm mr-3" style={{ background: C.rule, opacity: 0.45 }} />
                    <div className="min-w-0 flex-1">
                      <div className="h-4 rounded-sm" style={{ background: C.rule, width: `${58 + (i % 3) * 12}%`, opacity: 0.6 }} />
                      <div className="h-3 rounded-sm mt-2.5" style={{ background: C.rule, width: '42%', opacity: 0.45 }} />
                      <div className="h-3 rounded-sm mt-1.5" style={{ background: C.rule, width: '60%', opacity: 0.35 }} />
                    </div>
                  </div>
                  <div className="flex items-center flex-shrink-0 gap-2">
                    <div className="w-4 h-4 rounded-sm" style={{ background: C.rule, opacity: 0.35 }} />
                    <div className="w-3.5 h-3.5 rounded-sm" style={{ background: C.rule, opacity: 0.35 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (error && !skipMainLoadingGate) ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <span className="text-[15px]" style={{ ...fontBody, color: C.inkSoft }}>{error}</span>
            <button
              onClick={() => loadAppData()}
              className="w-11 h-11 rounded-full flex items-center justify-center transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2"
              style={{ background: C.cover, color: C.white, outlineColor: C.gold }}
              aria-label="Qayta urinib ko'rish"
              title="Qayta urinib ko'rish"
            >
              <RotateCcw size={18} />
            </button>
          </div>
        ) : (
          <>
            {actionError && (
              <div className="flex items-center justify-between gap-3 p-3 mb-4 rounded-sm text-[15px]" style={{ ...fontBody, background: C.dangerBannerTint, border: `1px solid ${C.red}`, color: C.red }}>
                <span>{actionError}</span>
                <button onClick={() => setActionError(null)}><X size={15} /></button>
              </div>
            )}
            <PaperPanel key={viewingUsername ? `profile:${viewingUsername}` : tab} className="app-fade-slide">
              <RouteErrorBoundary onHome={() => goTo('kurslar')}>
              {viewingUsername && (
                <Suspense fallback={<SectionLoading label="Profil yuklanmoqda…" compact />}><DeferredPublicProfileView username={viewingUsername} courses={courses} tests={tests} onBack={nav.back} onOpenItem={openFromProfile} onOpenProfile={openSearchProfile} onOpenChat={openCommunityDirect} session={session} /></Suspense>
              )}
              {!viewingUsername && tab === 'kurslar' && <CoursesView profile={profile} pausedTests={pausedTests} onResumePausedTest={resumePausedTest} onPausedTestVisibilityChange={setPausedTestHomeVisibility} onOpenTasks={() => setLearningTasksOpen(true)} learningTaskComplete={learningTaskComplete} isLoading={loading && !skipMainLoadingGate} courses={courses} categories={categories} updateCourse={updateCourse} deleteCourse={deleteCourse} renameCategory={renameCategory} deleteCategory={deleteCategory} onGoToCommunity={goToCommunity} onReadingChange={handleReadingChange} isAdmin={isAdmin} session={session} onShareToFollowers={shareResourceToChat} onRequireAccount={() => setTab('profil')} initialOpenId={openRequest?.type === 'course' ? openRequest.id : (initialDeepLink?.type === 'course' ? initialDeepLink.value : (initialPosition.kurslar?.openId || null))} initialCategoryId={openRequest?.type === 'courseCategory' ? openRequest.id : initialDeepLink?.type === 'courseCategory' ? initialDeepLink.value : initialDeepLink ? null : (initialPosition.kurslar?.categoryId || null)} ensureCourseContent={ensureCourseContent} onOpenTest={(id) => openSearchItem('test', id)} />}
              {!viewingUsername && tab === 'testlar' && (initialDeepLink?.type === 'test' && sharedTestEntryActive && !session?.user?.id ? (
                authLoading ? <SectionLoading label="Akkaunt tekshirilmoqda…" compact /> : <TestAccountPrompt
                  busy={testAuthBusy}
                  error={testAuthError}
                  onSignIn={() => beginTestAccountSignIn({ testId: initialDeepLink.value, action: 'open' })}
                  onBrowse={() => { setSharedTestEntryActive(false); setReadingActive(false); setTestAuthIntent(null); setTestAuthError(''); }}
                />
              ) : (
                <Suspense fallback={liveEntryActive ? <LiveEntryLoading /> : sharedTestEntryActive ? <SectionLoading label="Test ochilmoqda…" compact /> : <SectionLoading label="Testlar yuklanmoqda…" compact />}>
                  <DeferredTestsView tests={tests} testsLoading={testsLoading} testsLoadError={testsLoadError} onRetryTests={() => loadTests(true)} categories={categories} updateTest={updateTest} deleteTest={deleteTest} renameCategory={renameCategory} deleteCategory={deleteCategory} onGoToCommunity={goToCommunity} onReadingChange={handleReadingChange} onHostAccountRequired={() => setTab('profil')} isAdmin={isAdmin} session={session} profile={profile} saveTestPrefs={saveTestPrefs} onPauseAttempt={savePausedTest} onClearPaused={clearPausedTest} onRequireAccount={requireAccountForPausedTest} onRequireTestAccount={requireAccountForTest} onExitInitialLive={finishLiveEntry} onExitInitialTest={finishSharedTestEntry} initialCertificateId={initialDeepLink?.type === 'certificate' ? initialDeepLink.value : ''} onShareToFollowers={shareResourceToChat} initialOpenId={testOpenRequest ? null : initialDeepLink?.type === 'test' ? (session?.user?.id ? initialDeepLink.value : null) : (session?.user?.id ? initialPosition.testlar?.openId || null : null)} openRequest={testOpenRequest} onOpenRequestHandled={consumeTestOpenRequest} initialCategoryId={testOpenRequest ? null : testCategoryOpenRequest || (initialDeepLink?.type === 'testCategory' ? initialDeepLink.value : initialDeepLink ? null : (initialPosition.testlar?.categoryId || null))} initialLiveCode={testOpenRequest || !liveEntryActive ? null : (initialDeepLink?.type === 'live' ? initialDeepLink.value : null)} initialLiveSession={testOpenRequest || initialDeepLink ? null : (initialPosition.testlar?.live || null)} initialBattleToken={initialDeepLink?.type === 'battle' ? initialDeepLink.value : null} initialTeamBattle={teamBattleRequest} onInitialTeamBattleHandled={() => setTeamBattleRequest(false)} ensureTestContent={ensureTestContent} loadTestForOpening={loadTestForOpening} onTestComplete={handleTestCompletion} onBadgeClaim={claimLearningBadge} badgeClaimBusy={learningBadgeBusy} badgeClaimError={learningBadgeError} />
                </Suspense>
              ))}
              {!viewingUsername && tab === 'arena' && (
                <Suspense fallback={<SectionLoading label="Arena yuklanmoqda…" />}>
                  <DailyArenaView session={session} isAdmin={isAdmin} onOpenProfile={openArenaProfile} onExit={() => goTo('kurslar')} />
                </Suspense>
              )}
              {!viewingUsername && tab === 'profil' && (
                <Suspense fallback={<SectionLoading label="Profil yuklanmoqda…" />}><DeferredProfileView
                  session={session}
                  profile={profile}
                  pausedTests={pausedTests}
                  onResumePausedTest={resumePausedTest}
                  onPausedTestVisibilityChange={setPausedTestHomeVisibility}
                  saveTestPrefs={saveTestPrefs}
                  onPauseAttempt={savePausedTest}
                  onClearPaused={clearPausedTest}
                  onRequireAccount={requireAccountForPausedTest}
                  onTestComplete={handleTestCompletion}
                  onBadgeClaim={claimLearningBadge}
                  badgeClaimBusy={learningBadgeBusy}
                  badgeClaimError={learningBadgeError}
                  authLoading={authLoading}
                  onSaveProfile={saveProfile}
                  onSignOut={handleSignOut}
                  courses={courses}
                  tests={tests}
                  categories={categories}
                  submitCourse={submitCourse}
                  approveCourse={approveCourse}
                  deleteCourse={deleteCourse}
                  updateCourse={updateCourse}
                  submitTest={submitTest}
                  approveTest={approveTest}
                  deleteTest={deleteTest}
                  updateTest={updateTest}
                  renameCategory={renameCategory}
                  target={communityTarget}
                  onConsumeTarget={() => setCommunityTarget(null)}
                  isAdmin={isAdmin}
                  ensureCourseContent={ensureCourseContent}
                  ensureTestContent={ensureTestContent}
                  onGoToAbout={() => goTo('about')}
                  onOpenAdmin={() => goTo('admin')}
                  onOpenProfile={openSearchProfile}
                  onOpenArena={() => goTo('arena')}
                  onShareToFollowers={shareResourceToChat}
                  onOpenSharedResource={openSharedResource}
                /></Suspense>
              )}
              {!viewingUsername && tab === 'admin' && isAdmin && (
                <Suspense fallback={<SectionLoading label="Admin panel yuklanmoqda…" />}>
                  <AdminPanelView
                    courses={courses}
                    tests={tests}
                    categories={categories}
                    news={news}
                    submitCourse={submitCourse}
                    approveCourse={approveCourse}
                    deleteCourse={deleteCourse}
                    updateCourse={updateCourse}
                    submitTest={submitTest}
                    approveTest={approveTest}
                    deleteTest={deleteTest}
                    updateTest={updateTest}
                    renameCategory={renameCategory}
                    deleteCategory={deleteCategory}
                    addNews={addNews}
                    deleteNews={deleteNews}
                    ensureCourseContent={ensureCourseContent}
                    ensureTestContent={ensureTestContent}
                    initialSubTab={initialDeepLink ? null : (initialPosition.admin?.subTab || null)}
                  />
                </Suspense>
              )}
              {!viewingUsername && tab === 'yangiliklar' && <Suspense fallback={<SectionLoading label="Hamjamiyat yuklanmoqda…" compact />}><CommunityChatView session={session} isAdmin={isAdmin} onOpenProfile={openSearchProfile} directUserId={communityDirectRequest?.userId} onDirectHandled={() => setCommunityDirectRequest(null)} chatRequest={communityChatRequest} onChatHandled={() => setCommunityChatRequest(null)} shareResource={pendingChatShare} onShareHandled={() => setPendingChatShare(null)} initialInviteToken={initialDeepLink?.type === 'chatInvite' ? initialDeepLink.value : null} onOpenResource={(kind, message) => { const data = message.resource_data || {}; const resource = { ...data, id: message.resource_id, title: message.resource_title || data.title, category_id: data.categoryId || data.category_id, video_url: data.videoUrl || data.video_url, author_id: data.authorId || data.author_id }; if (kind === 'course' || kind === 'test') openSharedResource(kind, resource); else if (kind === 'course_category') openSearchItem('courseCategory', message.resource_id); else if (kind === 'test_category') openSearchItem('testCategory', message.resource_id); }} /></Suspense>}
              {!viewingUsername && tab === 'about' && <AboutView />}
              </RouteErrorBoundary>
            </PaperPanel>
          </>
        )}
      </main>
      {!readingActive && !viewingUsername && tab === 'profil' && (
        <footer className="mt-6 px-4 py-3 text-center text-xs" style={{ ...fontBody, color: C.inkSoft }}>
          <a href="/privacy-policy.html" className="underline underline-offset-2" style={{ color: C.inkSoft }}>Maxfiylik siyosati</a>
          <span aria-hidden="true"> · </span>
          <a href="/metodify-haqida.html" className="underline underline-offset-2" style={{ color: C.inkSoft }}>Interaktiv metodlar</a>
        </footer>
      )}

      </div>

      {/* Mobil pastki navigatsiya paneli: beshta bo‘lim teng kenglikda */}
      {!readingActive && (
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center px-1.5 pb-[max(6px,env(safe-area-inset-bottom))] pt-2"
          style={{ background: `linear-gradient(180deg, ${C.cover}, ${C.coverDeep})`, boxShadow: '0 -6px 20px rgba(15,61,46,0.25)' }}
          aria-label="Asosiy navigatsiya"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const activeTab = tab === t.id;
            const label = t.id === 'arena' ? 'Arena' : t.label;
            return (
              <button
                key={t.id}
                onClick={() => goTo(t.id)}
                aria-current={activeTab ? 'page' : undefined}
                className="nav-btn flex flex-1 min-w-0 flex-col items-center justify-center gap-1 px-0.5 py-1.5 rounded-2xl focus-visible:outline focus-visible:outline-2"
                style={{
                  color: activeTab ? C.cover : 'rgba(251,250,243,0.72)',
                  background: activeTab ? C.gold : 'transparent',
                  outlineColor: C.gold,
                }}
              >
                <Icon size={19} strokeWidth={activeTab ? 2.3 : 1.8} />
                <span className="text-[10px] leading-tight whitespace-nowrap" style={{ ...fontBody, fontWeight: activeTab ? 600 : 400 }}>{label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {globalSearchOpen && <Suspense fallback={<div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]" style={{ background: 'rgba(12,24,17,.45)' }}><Loader2 size={22} className="animate-spin" style={{ color: C.goldSoft }} /></div>}>
        <GlobalSearchView onClose={() => setGlobalSearchOpen(false)} onOpenItem={openSearchItem} onOpenProfile={openSearchProfile} categories={categories} registerOverlayBackHandler={nav.registerOverlayBackHandler} communityMode={tab === 'yangiliklar'} isAuthenticated={!!session?.user?.id} onOpenCommunityPerson={openCommunityDirect} onOpenCommunityChat={openCommunityChatFromSearch} />
      </Suspense>}

      {learningTasksOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(15,27,18,0.58)' }}><Loader2 size={22} className="animate-spin" style={{ color: C.goldSoft }} /></div>}>
          <LearningTasksModal
            session={session}
            eligible={learningBadgeEligible}
            onKnownComplete={markLearningTaskComplete}
            onCheckOwned={checkLearningBadgeOwned}
            C={C}
            fontBody={fontBody}
            fontDisplay={fontDisplay}
            fontMono={fontMono}
            onClose={() => setLearningTasksOpen(false)}
            onStartTest={() => { setLearningTasksOpen(false); setTab('testlar'); }}
            onOpenGift={() => { setLearningTasksOpen(false); setLearningBadgeError(''); setGiftOpen(true); }}
          />
        </Suspense>
      )}
      {giftOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(15,27,18,0.62)' }}><Loader2 size={22} className="animate-spin" style={{ color: C.goldSoft }} /></div>}>
        <DeferredGiftModal
          session={session}
          eligible={learningBadgeEligible}
          onAccept={claimLearningBadge}
          onStartTest={() => { setGiftOpen(false); setTab('testlar'); }}
          onRequireLogin={() => { setGiftOpen(false); setTab('profil'); }}
          onClose={() => setGiftOpen(false)}
        />
        </Suspense>
      )}
      {testAuthIntent && !authLoading && !session?.user?.id && !(initialDeepLink?.type === 'test' && sharedTestEntryActive) && (
        <TestAccountPrompt
          modal
          loading={authLoading}
          busy={testAuthBusy}
          error={testAuthError}
          onSignIn={() => beginTestAccountSignIn()}
          onBrowse={() => { setTestAuthIntent(null); setTestAuthError(''); }}
        />
      )}
    </div>
    </ThemeContext.Provider>
    </NavContext.Provider>
    </SectionLoadingProvider>
  );
}
