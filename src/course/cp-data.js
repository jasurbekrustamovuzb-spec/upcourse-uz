import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient.js';

export const LEVELS = {
  beginner: { label: 'Boshlang‘ich', pips: 1 },
  intermediate: { label: 'O‘rta', pips: 2 },
  advanced: { label: 'Yuqori', pips: 3 },
};
export const LANGUAGES = { uz: 'O‘zbek', ru: 'Rus', en: 'Ingliz' };
export const ACCENTS = {
  green: ['#234B35', '#3F7A57'],
  blue: ['#1F4660', '#3D7596'],
  amber: ['#6E430F', '#B27A2E'],
  plum: ['#46284B', '#7C4E84'],
  slate: ['#2B3640', '#52626F'],
};
export const KIND_LABEL = { lesson: 'Dars', quiz: 'Test', exam: 'Yakuniy imtihon' };

export const toList = (value) => (Array.isArray(value) ? value.filter((x) => typeof x === 'string' && x.trim()) : []);
export const monogram = (text = '') => (text.trim()[0] || 'K').toUpperCase();
export const formatMinutes = (minutes) => {
  const m = Math.max(0, Math.round(minutes || 0));
  if (m < 60) return `${m} daq`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} soat ${rest} daq` : `${h} soat`;
};
export const formatMinutesShort = (minutes) => {
  const m = Math.max(0, Math.round(minutes || 0));
  if (m < 60) return `${m} daq`;
  const h = Math.floor(m / 60); const rest = m % 60;
  return rest ? `${h}s ${rest}d` : `${h} soat`;
};
export const formatDate = (value) => (value ? new Date(value).toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
export const percent = (done, total) => (total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0);

/* Katalog: kurslar + statistika + foydalanuvchining yozilgan kurslari va progressi */
const isMissingProgramTable = (error) => (
  ['42P01', 'PGRST205'].includes(error?.code)
  || /course_programs.*(schema cache|does not exist|could not find)|relation .*course_programs/i.test(error?.message || '')
);

const toLegacyProgram = (course) => ({
  id: `legacy:${course.id}`,
  legacy: true,
  legacyCourseId: course.id,
  title: course.title || 'Mavzu',
  subtitle: course.summary || '',
  description: course.summary || '',
  category_id: course.categoryId || course.category_id || null,
  level: 'beginner',
  language: 'uz',
  accent: 'blue',
  certificate_enabled: false,
  author: course.author || '',
  author_id: course.authorId || course.author_id || null,
  status: course.status || 'approved',
  created_at: course.created_at || course.createdAt || null,
});

/* Profildan kursni ochish uchun signal: LearningDashboard'ni bosh sahifa paketiga tortmaslik uchun shu yerda */
export const OPEN_PROGRAM_KEY = 'upcourse_open_program';
export function requestOpenProgram(id) {
  try { sessionStorage.setItem(OPEN_PROGRAM_KEY, id); } catch { /* ixtiyoriy */ }
  window.dispatchEvent(new CustomEvent('upcourse:open-program', { detail: id }));
}

/* Katalog keshi: sahifa ochilishi bilan oxirgi ma'lumot darhol chiqadi (banner/LCP),
   yangisi esa fonda yuklanib almashtiriladi. Har bir foydalanuvchi uchun alohida kalit. */
const CATALOG_CACHE_PREFIX = 'upcourse-catalog-v1:';
const catalogCacheKey = (userId) => `${CATALOG_CACHE_PREFIX}${userId || 'anon'}`;
function readCatalogCache(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(catalogCacheKey(userId)) || 'null');
    return raw && Array.isArray(raw.programs) ? raw : null;
  } catch { return null; }
}
function writeCatalogCache(userId, raw) {
  try { localStorage.setItem(catalogCacheKey(userId), JSON.stringify(raw)); } catch { /* joy yetmasa — jim */ }
}
function buildCatalog(raw, legacyCourses, userId) {
  const statMap = {};
  (raw.stats || []).forEach((row) => { statMap[row.program_id] = row; });
  const linkedCourseIds = new Set(raw.linked || []);
  const visibleLegacy = legacyCourses.filter((course) => (
    course.status === 'approved'
    || (userId && String(course.authorId || course.author_id || '') === String(userId))
  ));
  const legacyPrograms = visibleLegacy
    .filter((course) => !linkedCourseIds.has(course.id))
    .map(toLegacyProgram);
  legacyPrograms.forEach((program) => {
    statMap[program.id] = { lessons: 1, quizzes: 0, minutes: 10, learners: 0, has_exam: false };
  });
  return {
    programs: [...(raw.programs || []), ...legacyPrograms],
    stats: statMap,
    enrollments: raw.enrollments || {},
    done: raw.done || {},
    schemaUnavailable: !!raw.schemaUnavailable,
  };
}

/* Kurslar: yangi kurslar va eski mavzular aralash katalogda ko‘rinadi. */
export function useCatalog(userId, legacyCourses = []) {
  const [state, setState] = useState(() => {
    const cached = readCatalogCache(userId);
    return cached
      ? { ...buildCatalog(cached, legacyCourses, userId), loading: false, error: '' }
      : { programs: [], stats: {}, enrollments: {}, done: {}, loading: true, error: '', schemaUnavailable: false };
  });
  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      /* Barcha so'rovlar bir vaqtda ketadi (avval ketma-ket edi: kurslar → bog'lar → progress) */
      const [programs, stats, links, enr, prog] = await Promise.all([
        supabase.from('course_programs').select('*').order('created_at', { ascending: false }),
        supabase.rpc('course_program_stats'),
        supabase.from('course_items').select('course_id').not('course_id', 'is', null),
        userId ? supabase.from('course_enrollments').select('program_id,last_item_id,last_seen_at,enrolled_at').eq('user_id', userId) : null,
        userId ? supabase.from('course_item_progress').select('program_id,completed').eq('user_id', userId).eq('completed', true) : null,
      ]);
      const schemaUnavailable = isMissingProgramTable(programs.error);
      if (programs.error && !schemaUnavailable) throw programs.error;
      const enrollments = {};
      const done = {};
      (enr?.data || []).forEach((row) => { enrollments[row.program_id] = row; });
      (prog?.data || []).forEach((row) => { done[row.program_id] = (done[row.program_id] || 0) + 1; });
      const raw = {
        programs: programs.data || [],
        stats: stats.data || [],
        linked: schemaUnavailable || links.error ? [] : (links.data || []).map((row) => row.course_id),
        enrollments,
        done,
        schemaUnavailable,
      };
      if (!programs.error) writeCatalogCache(userId, raw);
      setState({ ...buildCatalog(raw, legacyCourses, userId), loading: false, error: '' });
    } catch {
      setState((s) => ({ ...s, loading: false, error: 'Kurslar ro‘yxatini yuklab bo‘lmadi. Qayta urinib ko‘ring.' }));
    }
  }, [userId, legacyCourses]);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}

/* Bitta kurs: modullar, elementlar va foydalanuvchi progressi */
export function useProgram(programId, userId) {
  const [state, setState] = useState({ program: null, modules: [], items: [], progress: {}, enrolled: false, loading: true, error: '' });
  const reload = useCallback(async (silent = false) => {
    if (!programId) return;
    if (!silent) setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const [program, modules, items] = await Promise.all([
        supabase.from('course_programs').select('*').eq('id', programId).maybeSingle(),
        supabase.from('course_modules').select('*').eq('program_id', programId).order('position'),
        supabase.from('course_items').select('*').eq('program_id', programId).order('position'),
      ]);
      if (program.error) throw program.error;
      if (!program.data) throw new Error('Kurs topilmadi yoki sizga ochiq emas');
      let progress = {};
      let enrolled = false;
      if (userId) {
        const [prog, enr] = await Promise.all([
          supabase.from('course_item_progress').select('*').eq('user_id', userId).eq('program_id', programId),
          supabase.from('course_enrollments').select('program_id').eq('user_id', userId).eq('program_id', programId).maybeSingle(),
        ]);
        (prog.data || []).forEach((row) => { progress[row.item_id] = row; });
        enrolled = !!enr.data;
      }
      setState({ program: program.data, modules: modules.data || [], items: items.data || [], progress, enrolled, loading: false, error: '' });
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error: error?.message || 'Kurs yuklanmadi' }));
    }
  }, [programId, userId]);
  useEffect(() => { reload(); }, [reload]);
  const summary = useMemo(() => summarize(state.items, state.progress), [state.items, state.progress]);
  return { ...state, summary, reload };
}

export function summarize(items, progress) {
  const total = items.length;
  const done = items.filter((i) => progress[i.id]?.completed).length;
  const lessons = items.filter((i) => i.kind === 'lesson');
  const lessonsDone = lessons.filter((i) => progress[i.id]?.completed).length;
  const scored = items.map((i) => progress[i.id]?.best_score).filter((v) => typeof v === 'number');
  const avgScore = scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
  const exams = items.filter((i) => i.kind === 'exam');
  const examsPassed = exams.filter((i) => progress[i.id]?.completed).length;
  const minutes = items.reduce((sum, i) => sum + (i.duration_min || 0), 0);
  const minutesLeft = items.filter((i) => !progress[i.id]?.completed).reduce((sum, i) => sum + (i.duration_min || 0), 0);
  const next = items.find((i) => !progress[i.id]?.completed) || null;
  return {
    total, done, percent: percent(done, total), lessons: lessons.length, lessonsDone, avgScore,
    exams: exams.length, examsPassed, minutes, minutesLeft, next,
    lessonsComplete: lessons.length > 0 && lessonsDone === lessons.length,
    allDone: total > 0 && done === total,
  };
}

export const sortItems = (modules, items) => modules.map((m) => ({ ...m, items: items.filter((i) => i.module_id === m.id).sort((a, b) => a.position - b.position) }));

export async function enroll(programId) {
  const { error } = await supabase.rpc('course_enroll', { p_program: programId });
  if (error) throw error;
}
export async function trackItem(itemId, seconds, complete) {
  const { error } = await supabase.rpc('course_track_item', { p_item: itemId, p_add_seconds: seconds, p_complete: complete });
  if (error) throw error;
}
export async function recordScore(itemId, answers) {
  const { data, error } = await supabase.rpc('course_submit_quiz', { p_item: itemId, p_answers: answers || {} });
  if (error) throw error;
  return data;
}
