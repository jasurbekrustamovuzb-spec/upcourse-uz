import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, BarChart3, BookOpen, ChevronRight, Eye, Gift, Lightbulb, ListChecks, Loader2, Pencil, Play, Plus, Search, Share2, SlidersHorizontal, Sparkles, Target, Trash2, X } from 'lucide-react';
import { AuthorLine, NavContext, buildShareUrl, shareItem } from '../App.jsx';
import { LANGUAGES, LEVELS, formatMinutes, percent } from './cp-data.js';
import { bannerFor } from './banners.js';
import { useTopicMastery } from './topic-mastery.js';
import { CpRoot } from './ui.jsx';
import './home.css';

/* Eski mavzular bazada `legacy-<id>` nomli bir darsli kursga aylantirilgan: ularni kurs emas, mavzu deb ko‘rsatamiz */
export const isTopic = (p) => !!p.legacy || String(p.id).startsWith('legacy-');
export const topicKey = (p) => p.legacyCourseId || String(p.id).slice('legacy-'.length);
const sortByTitle = (a, b) => (a.title || '').localeCompare(b.title || '', 'en', { numeric: true, sensitivity: 'base' });

function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const { registerOverlayBackHandler } = useContext(NavContext);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    /* Telefon/brauzerdagi "ortga" tugmasi sahifadan chiqib ketmasdan, avval oynani yopadi */
    const unregisterBack = registerOverlayBackHandler?.(() => closeRef.current());
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; unregisterBack?.(); };
  }, [registerOverlayBackHandler]);
  return createPortal(
    <CpRoot>
      <div className="ch-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="ch-modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
          <header>
            <h3 className="ch-h">{title}</h3>
            <button type="button" className="ch-icon-btn" aria-label="Yopish" onClick={onClose}><X size={18} /></button>
          </header>
          <div className="ch-modal-body">{children}</div>
        </div>
      </div>
    </CpRoot>,
    document.body,
  );
}

/* Kartaning tugma/havola bo‘lmagan istalgan joyi bosilganda kurs haqidagi bo‘limni ochadi */
const openOnCardClick = (open) => (e) => {
  if (e.defaultPrevented || e.target.closest('button, a, input, select, textarea, label, [role="button"]')) return;
  open();
};

const Tile = ({ value, label }) => <div className="ch-tile"><b>{value}</b><small>{label}</small></div>;

const LEARNING_INTERESTS = [
  { id: 'ai', label: 'AI va sun’iy intellekt', terms: ['sun’iy intellekt', 'suniy intellekt', 'chatgpt', 'prompt', 'generativ ai', 'artificial intelligence'] },
  { id: 'finance', label: 'Moliya va iqtisodiyot', terms: ['moliya', 'iqtisod', 'budjet', 'byudjet', 'investitsiya', 'buxgalter', 'statistika'] },
  { id: 'business', label: 'Biznes va marketing', terms: ['biznes', 'marketing', 'savdo', 'smm', 'tadbirkor', 'brend'] },
  { id: 'tech', label: 'Dasturlash va IT', terms: ['dasturlash', 'python', 'javascript', 'web', 'kodlash', 'it'] },
  { id: 'data', label: 'Data va tahlil', terms: ['power bi', 'excel', 'data', 'analitika', 'tahlil', 'statistika'] },
  { id: 'creative', label: 'Dizayn va video', terms: ['video', 'dizayn', 'montaj', 'canva', 'figma', 'grafik', 'kontent'] },
  { id: 'languages', label: 'Tillar va imtihonlar', terms: ['ingliz', 'rus tili', 'turk tili', 'grammatika', 'ielts', 'til'] },
  { id: 'career', label: 'Kasbiy ko‘nikmalar', terms: ['kasb', 'portfolio', 'taqdimot', 'loyiha', 'samaradorlik', 'ish'] },
];
const LEARNING_GOALS = [
  { id: 'career', label: 'Kasbim uchun yangi ko‘nikma' },
  { id: 'project', label: 'Loyiha yoki biznesim uchun' },
  { id: 'study', label: 'O‘qish va imtihonlar uchun' },
  { id: 'curiosity', label: 'Yangi narsani sinab ko‘rish' },
];
const interestStorageKey = (userId) => `upcourse-learning-interests-v1:${userId || 'guest'}`;
const readLearningPreferences = (userId) => {
  try {
    const value = JSON.parse(localStorage.getItem(interestStorageKey(userId)) || '{}');
    return { interests: Array.isArray(value.interests) ? value.interests : [], goal: value.goal || 'career' };
  } catch { return { interests: [], goal: 'career' }; }
};
const normalizeCatalogText = (value) => String(value || '').toLowerCase().replace(/[’‘`]/g, "'");
const cardText = (card, categories) => {
  if (card.kind === 'soha') return `${card.group.name} ${card.group.topics.map((topic) => topic.title || '').join(' ')}`;
  const program = card.program;
  const category = categories.find((item) => item.id === program.category_id)?.name || '';
  return `${program.title || ''} ${program.subtitle || ''} ${program.description || ''} ${category}`;
};
function recommendationScore(text, interests, goal) {
  const value = normalizeCatalogText(text);
  let score = 0;
  for (const id of interests) {
    const interest = LEARNING_INTERESTS.find((item) => item.id === id);
    if (interest && (interest.terms.some((term) => value.includes(normalizeCatalogText(term))) || (id === 'ai' && /\bai\b/i.test(value)))) score += 2;
  }
  const goalTerms = {
    career: ['kasb', 'career', 'portfolio', 'ish', 'iqtisod', 'dasturlash', 'power bi'],
    project: ['loyiha', 'biznes', 'marketing', 'video', 'dizayn', 'amaliy'],
    study: ['til', 'imtihon', 'test', 'grammatika', 'statistika', 'boshlang‘ich'],
    curiosity: ['asos', 'kirish', 'tanishtiruv', 'qiziqarli'],
  };
  if ((goalTerms[goal] || []).some((term) => value.includes(normalizeCatalogText(term)))) score += 1;
  return score;
}

/* Soha ma'lumotlarini hisoblaydigan umumiy hook: CourseHome va SohaPage ishlatadi */
export function useSohaGroups({ catalog, categories, userId }) {
  const { programs, stats, done } = catalog;
  const { map: mastery, markSeen, setMastery } = useTopicMastery(userId);
  const topics = useMemo(() => programs.filter(isTopic).map((p) => ({ ...p, legacyCourseId: topicKey(p) })), [programs]);
  const courses = useMemo(() => programs.filter((p) => !isTopic(p)), [programs]);
  const totalOf = (p) => (stats[p.id]?.lessons || 0) + (stats[p.id]?.quizzes || 0);
  /* Mavzu holati: 0 yangi, 1 ko‘rilgan, 2 o‘zlashtirilgan (qo‘lda belgilangan yoki bazada yakunlangan) */
  const stateOf = (t) => {
    const local = mastery[t.legacyCourseId];
    if (local !== undefined) return local;
    const total = totalOf(t);
    return total > 0 && (done[t.id] || 0) >= total ? 2 : 0;
  };
  const groups = useMemo(() => {
    const known = new Set(categories.map((c) => c.id));
    const list = categories.map((c) => ({ id: c.id, name: c.name, authorId: c.authorId, author: c.author, topics: topics.filter((t) => t.category_id === c.id).sort(sortByTitle) }));
    const orphan = topics.filter((t) => !known.has(t.category_id)).sort(sortByTitle);
    if (orphan.length) list.push({ id: '_other', name: 'Boshqa mavzular', authorId: null, author: '', topics: orphan });
    return list.filter((g) => g.topics.length);
  }, [categories, topics]);
  const sumTests = (g) => g.topics.reduce((n, t) => n + (stats[t.id]?.quizzes || 0), 0);
  const sumMinutes = (g) => g.topics.reduce((n, t) => n + (stats[t.id]?.minutes || 0), 0);
  const countState = (g, v) => g.topics.filter((t) => stateOf(t) === v).length;
  const nextTopic = (g) => g.topics.find((t) => stateOf(t) !== 2) || g.topics[0];
  return { topics, courses, groups, stateOf, markSeen, setMastery, totalOf, sumTests, sumMinutes, countState, nextTopic };
}

export default function CourseHome({ session, catalog, categories, isAdmin, onOpen, onStart, onOpenSoha, onCreate, onEdit, onDeleteProgram, onRenameCategory, onDeleteCategory, onRequireAccount, onOpenTasks, learningTaskComplete }) {
  const { stats, enrollments, done, loading, error, reload, schemaUnavailable } = catalog;
  const userId = session?.user?.id;
  const sg = useSohaGroups({ catalog, categories, userId });
  const { courses, groups, stateOf, sumTests, countState, nextTopic } = sg;
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null); // { type: 'all' | 'soha' | 'course' | 'survey', id }
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeLevel, setActiveLevel] = useState('all');
  const [certificateOnly, setCertificateOnly] = useState(false);
  const preferenceKey = interestStorageKey(userId);
  const [interests, setInterests] = useState(() => readLearningPreferences(userId).interests);
  const [learningGoal, setLearningGoal] = useState(() => readLearningPreferences(userId).goal);
  const [surveySelections, setSurveySelections] = useState([]);
  const [surveyGoal, setSurveyGoal] = useState('career');
  const [surveyStep, setSurveyStep] = useState(0);
  useEffect(() => {
    const preferences = readLearningPreferences(userId);
    setInterests(preferences.interests);
    setLearningGoal(preferences.goal);
  }, [preferenceKey, userId]);

  const openSurvey = () => {
    setSurveySelections(interests);
    setSurveyGoal(learningGoal);
    setSurveyStep(0);
    setModal({ type: 'survey' });
  };
  const saveSurvey = () => {
    const preferences = { interests: surveySelections, goal: surveyGoal };
    setInterests(preferences.interests);
    setLearningGoal(preferences.goal);
    try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch { /* ixtiyoriy */ }
    setModal(null);
  };

  const totalOf = (p) => (stats[p.id]?.lessons || 0) + (stats[p.id]?.quizzes || 0);
  const progressOf = (p) => percent(done[p.id] || 0, totalOf(p));
  const q = query.trim().toLowerCase();

  /* Kurs kartalari alohida qoladi; ichidagi mavzular kurs sifatida sanalmaydi. */
  const cards = useMemo(() => {
    const sohaCards = groups
      .filter((g) => !q || cardText({ kind: 'soha', group: g }, categories).toLowerCase().includes(q))
      .map((g) => ({ kind: 'soha', id: `soha:${g.id}`, group: g }));
    const courseCards = courses
      .filter((p) => !q || cardText({ kind: 'course', program: p }, categories).toLowerCase().includes(q))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((p) => ({ kind: 'course', id: p.id, program: p }));
    return [...sohaCards, ...courseCards]
      .filter((card) => {
        const categoryId = card.kind === 'soha' ? card.group.id : card.program.category_id;
        if (activeCategory !== 'all' && categoryId !== activeCategory) return false;
        if (activeLevel !== 'all') {
          if (card.kind === 'soha' && activeLevel !== 'beginner') return false;
          if (card.kind === 'course' && card.program.level !== activeLevel) return false;
        }
        if (certificateOnly) {
          const enabled = card.kind === 'soha'
            ? card.group.topics.some((topic) => topic.certificate_enabled)
            : card.program.certificate_enabled;
          if (!enabled) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const score = recommendationScore(cardText(b, categories), interests, learningGoal)
          - recommendationScore(cardText(a, categories), interests, learningGoal);
        if (score) return score;
        if (a.kind === 'soha' && b.kind !== 'soha') return -1;
        if (b.kind === 'soha' && a.kind !== 'soha') return 1;
        return 0;
      });
  }, [groups, courses, q, categories, activeCategory, activeLevel, certificateOnly, interests, learningGoal]);
  const totalCards = groups.length + courses.length;
  const totalTopics = groups.reduce((count, group) => count + group.topics.length, 0);
  const activeFilterCount = Number(activeCategory !== 'all') + Number(activeLevel !== 'all') + Number(certificateOnly);

  const resume = useMemo(() => {
    const active = courses.filter((p) => enrollments[p.id] && progressOf(p) < 100)
      .sort((a, b) => new Date(enrollments[b.id].last_seen_at) - new Date(enrollments[a.id].last_seen_at));
    return active[0] || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses, enrollments, done, stats]);

  const canEditCat = (g) => g.id !== '_other' && (isAdmin || (userId && g.authorId === userId));
  const requireAccount = () => onRequireAccount?.();

  const shareSoha = (g) => shareItem(buildShareUrl({ soha: g.id }), g.name, `${g.name} — ${g.topics.length} ta mavzu`);
  const shareProgram = (p) => shareItem(buildShareUrl({ kurs: p.id }), p.title, p.subtitle || p.title);
  const renameSoha = async (g) => {
    const next = window.prompt('Soha yangi nomi', g.name);
    if (next && next.trim() && next.trim() !== g.name) await onRenameCategory?.(g.id, g.name, next.trim());
  };
  const removeSoha = async (g) => {
    if (!window.confirm(`“${g.name}” sohasi va undagi ${g.topics.length} ta mavzu, testlar butunlay o‘chiriladi. Davom etasizmi?`)) return;
    await onDeleteCategory?.(g.id, g.name);
  };
  const removeProgram = async (p) => {
    if (!window.confirm(`“${p.title}” kursi butunlay o‘chiriladi. Davom etasizmi?`)) return;
    await onDeleteProgram?.(p);
  };

  const renderModal = () => {
    if (!modal) return null;
    const close = () => setModal(null);
    if (modal.type === 'survey') {
      const toggleInterest = (id) => setSurveySelections((current) => (
        current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
      ));
      return (
        <Modal title="Siz uchun kurs topamiz" onClose={close}>
          <div className="ch-survey-progress">
            <div><i style={{ width: surveyStep === 0 ? '50%' : '100%' }} /></div>
            <span>{surveyStep + 1} / 2</span>
          </div>
          {surveyStep === 0 ? (
            <>
              <div>
                <h4 className="ch-survey-title">Nimalar sizni qiziqtiradi?</h4>
                <p className="ch-note">Bir yoki bir nechta yo‘nalishni tanlang.</p>
              </div>
              <div className="ch-interest-grid">
                {LEARNING_INTERESTS.map((item) => {
                  const selected = surveySelections.includes(item.id);
                  return (
                    <button key={item.id} type="button" className={`ch-interest-card ${selected ? 'selected' : ''}`} aria-pressed={selected} onClick={() => toggleInterest(item.id)}>
                      <span className="ch-interest-check">{selected ? '✓' : '+'}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="ch-survey-actions">
                <button type="button" className="ch-pill" onClick={close}>Hozir emas</button>
                <button type="button" className="ch-go" disabled={!surveySelections.length} onClick={() => setSurveyStep(1)}>Davom etish <ChevronRight size={16} /></button>
              </div>
            </>
          ) : (
            <>
              <div>
                <h4 className="ch-survey-title">Kurs sizga nima uchun kerak?</h4>
                <p className="ch-note">Maqsadingizga mos tavsiyalarni yuqoriga chiqaramiz.</p>
              </div>
              <div className="ch-goal-list" role="group" aria-label="O‘rganish maqsadi">
                {LEARNING_GOALS.map((item) => (
                  <button key={item.id} type="button" className={`ch-goal-option ${surveyGoal === item.id ? 'selected' : ''}`} aria-pressed={surveyGoal === item.id} onClick={() => setSurveyGoal(item.id)}>
                    <span className="ch-interest-check">{surveyGoal === item.id ? '✓' : ''}</span>{item.label}
                  </button>
                ))}
              </div>
              <div className="ch-survey-actions">
                <button type="button" className="ch-pill" onClick={() => setSurveyStep(0)}>Orqaga</button>
                <button type="button" className="ch-go" onClick={saveSurvey}>Mos kurslarni ko‘rsatish <ChevronRight size={16} /></button>
              </div>
            </>
          )}
        </Modal>
      );
    }
    if (modal.type === 'soha') {
      const g = groups.find((x) => x.id === modal.id);
      if (!g) return null;
      const d = countState(g, 2); const s = countState(g, 1); const n = g.topics.length - d - s;
      return (
        <Modal title={g.name} onClose={close}>
          <div className="ch-tiles">
            <Tile value={g.topics.length} label="jami mavzu" />
            <Tile value={sumTests(g)} label="ta test" />
            <Tile value={d} label="o‘zlashtirilgan" />
            <Tile value={n} label="hali yangi" />
          </div>
          <div className="ch-stat-row"><div className="top"><span>O‘zlashtirish</span><span>{percent(d, g.topics.length)}%</span></div><div className="ch-bar2"><i style={{ width: `${percent(d, g.topics.length)}%` }} /></div></div>
          <p className="ch-note">Mavzu holati shu qurilmadagi brauzerda saqlanadi.</p>
        </Modal>
      );
    }
    if (modal.type === 'course') {
      const p = courses.find((x) => x.id === modal.id);
      if (!p) return null;
      const st = stats[p.id] || {};
      return (
        <Modal title={p.title} onClose={close}>
          <div className="ch-tiles">
            <Tile value={formatMinutes(st.minutes || 0)} label="davomiylik" />
            <Tile value={st.learners || 0} label="o‘quvchi" />
            <Tile value={st.lessons || 0} label="ta dars" />
            <Tile value={st.quizzes || 0} label="ta test" />
            <Tile value={LEVELS[p.level]?.label || '—'} label="daraja" />
            <Tile value={LANGUAGES[p.language] || '—'} label="til" />
            <Tile value={p.certificate_enabled ? 'Bor' : 'Yo‘q'} label="sertifikat" />
            <Tile value={st.has_exam ? 'Bor' : 'Yo‘q'} label="yakuniy imtihon" />
          </div>
        </Modal>
      );
    }
    const totalDone = groups.reduce((sum, g) => sum + countState(g, 2), 0);
    const totalTopics = groups.reduce((sum, g) => sum + g.topics.length, 0);
    return (
      <Modal title="Mening statistikam" onClose={close}>
        <div className="ch-tiles">
          <Tile value={totalCards} label="kurs" />
          <Tile value={totalTopics} label="mavzu" />
          <Tile value={totalDone} label="o‘zlashtirilgan mavzu" />
          <Tile value={groups.reduce((s, g) => s + sumTests(g), 0)} label="ta test" />
        </div>
        {groups.map((g) => (
          <div className="ch-stat-row" key={g.id}>
            <div className="top"><span>{g.name}</span><span>{countState(g, 2)}/{g.topics.length}</span></div>
            <div className="ch-bar2"><i style={{ width: `${percent(countState(g, 2), g.topics.length)}%` }} /></div>
          </div>
        ))}
        <p className="ch-note">Mavzu holati shu qurilmadagi brauzerda saqlanadi.</p>
      </Modal>
    );
  };

  return (
    <CpRoot>
      <section className="ch-hero" aria-labelledby="ch-hero-title">
        <span className="ch-kicker"><Sparkles size={14} /> O‘RGANISHNI BUGUN BOSHLANG</span>
        <h2 id="ch-hero-title" className="ch-h">Bugun nimani o‘rganamiz?</h2>
        <p>{totalCards} ta kurs. Har birida mavzular, bilimni mustahkamlovchi testlar va o‘qish yo‘li bor.</p>
        {resume && (
          <button type="button" className="ch-resume" onClick={() => onOpen(resume.id)}>
            <Play size={22} style={{ flex: 'none', color: 'var(--ch-ac)' }} />
            <span style={{ flex: 1, minWidth: 0, display: 'grid', gap: 6 }}>
              <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Davom ettirish: {resume.title}</strong>
              <span className="ch-bar2"><i style={{ width: `${progressOf(resume)}%` }} /></span>
            </span>
            <span style={{ fontSize: 13, fontWeight: 750 }}>{progressOf(resume)}%</span>
          </button>
        )}
        <div className="ch-hero-actions">
          <button type="button" className="ch-pill" onClick={() => setModal({ type: 'all' })}><BarChart3 size={16} /> Statistika</button>
          {onOpenTasks && <button type="button" className="ch-pill" onClick={onOpenTasks} aria-label={`Topshiriqlar va sovg‘a. ${learningTaskComplete ? '1/1 bajarildi' : '0/1 bajarildi'}`}><ListChecks size={16} /> Topshiriqlar <Gift size={15} /></button>}
          <button type="button" className="ch-pill main" disabled={schemaUnavailable} title={schemaUnavailable ? 'Kurs bazasini yangilagandan so‘ng ochiladi' : ''} onClick={() => (userId ? onCreate() : requireAccount())}><Plus size={16} /> Kurs qo‘shish</button>
        </div>
      </section>

      {schemaUnavailable && <p className="cp-note" role="status">Mavjud mavzular ochiq. Yangi modullar, progress va sertifikatlar uchun kurs bazasini yangilash kerak.</p>}

      <section className="ch-discovery" aria-label="Sizga mos kurslarni topish">
        <span className="ch-discovery-icon"><Target size={20} /></span>
        <div className="ch-discovery-copy">
          <strong>{interests.length ? 'Sizga mos kurslarni tanladik' : 'Qiziqishingizga mos kursni toping'}</strong>
          <span>{interests.length ? 'Tavsiyalar qiziqishlaringiz va maqsadingizga qarab tartiblandi.' : 'Ikki qisqa savolga javob bering — mos yo‘nalishlar avval chiqadi.'}</span>
        </div>
        <button type="button" className="ch-discovery-button" onClick={openSurvey}>
          {interests.length ? 'Qiziqishlarni o‘zgartirish' : 'Kurs tanlash'} <ChevronRight size={16} />
        </button>
      </section>

      <div className="ch-bar">
        <div className="ch-search-row">
          <label className="ch-search">
            <Search size={18} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Kurs yoki mavzu nomini qidiring" aria-label="Kurslar va mavzularni qidirish" />
          </label>
          <button type="button" className={`ch-filter-button ${filterOpen || activeFilterCount ? 'active' : ''}`} aria-expanded={filterOpen} aria-controls="ch-filter-panel" onClick={() => setFilterOpen((value) => !value)}>
            <SlidersHorizontal size={17} /> Filtr{activeFilterCount > 0 && <span>{activeFilterCount}</span>}
          </button>
        </div>
        {filterOpen && (
          <div className="ch-filter-panel" id="ch-filter-panel">
            <label className="ch-filter-field"><span>Kurs yo‘nalishi</span>
              <select value={activeCategory} onChange={(event) => setActiveCategory(event.target.value)}>
                <option value="all">Barcha yo‘nalishlar</option>
                {categories.filter((category) => groups.some((group) => group.id === category.id) || courses.some((program) => program.category_id === category.id)).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="ch-filter-field"><span>Daraja</span>
              <select value={activeLevel} onChange={(event) => setActiveLevel(event.target.value)}>
                <option value="all">Barcha darajalar</option>
                {Object.entries(LEVELS).map(([id, level]) => <option key={id} value={id}>{level.label}</option>)}
              </select>
            </label>
            <label className="ch-filter-check">
              <input type="checkbox" checked={certificateOnly} onChange={(event) => setCertificateOnly(event.target.checked)} />
              <span>Sertifikat beriladigan</span>
            </label>
            {activeFilterCount > 0 && <button type="button" className="ch-clear-filters" onClick={() => { setActiveCategory('all'); setActiveLevel('all'); setCertificateOnly(false); }}>Filtrlarni tozalash</button>}
          </div>
        )}
      </div>

      {error && <div className="cp-note" role="status">{error} <button type="button" className="cp-btn sm" onClick={reload} style={{ marginLeft: 8 }}>Qayta urinish</button></div>}

      {loading && !totalCards ? (
        <div className="ch-empty" aria-busy="true"><Loader2 className="animate-spin" style={{ margin: '0 auto' }} /><p className="cp-soft">Yuklanmoqda…</p></div>
      ) : cards.length === 0 ? (
        <div className="ch-empty">
          <div className="big"><Lightbulb size={28} /></div>
          <h3 className="ch-h" style={{ margin: '0 0 6px', fontSize: 19 }}>{totalCards ? 'Hech narsa topilmadi' : 'Hozircha kurs yo‘q'}</h3>
          <p className="cp-soft" style={{ margin: '0 0 12px' }}>{totalCards ? 'Boshqa so‘z bilan qidirib ko‘ring.' : 'Birinchi kursni siz yarating.'}</p>
          {!totalCards && <button type="button" className="ch-pill main" disabled={schemaUnavailable} onClick={() => (userId ? onCreate() : requireAccount())}><Plus size={16} /> Kurs qo‘shish</button>}
        </div>
      ) : (
        <>
          <p className="ch-count">
            <strong>{query || activeFilterCount ? `${cards.length} ta kurs topildi` : `${totalCards} ta kurs`}</strong>
            <span>{totalTopics} ta mavzu</span>
          </p>
          <div className="ch-grid">
            {cards.map((c, index) => {
              const isRecommended = interests.length > 0 && recommendationScore(cardText(c, categories), interests, learningGoal) > 0;
              if (c.kind === 'soha') {
                const g = c.group;
                const total = g.topics.length;
                const d = countState(g, 2);
                const started = d > 0 || countState(g, 1) > 0;
                const next = nextTopic(g);
                return (
                  <article key={c.id} className="ch-card" style={{ cursor: 'pointer' }} onClick={openOnCardClick(() => onOpenSoha(g.id))}>
                    <div className="ch-banner" style={{ backgroundImage: `url("${bannerFor(null, g.name, index)}")`, cursor: 'pointer' }} onClick={() => onOpenSoha(g.id)}>
                      {isRecommended && <span className="ch-match"><Sparkles size={13} /> Sizga mos</span>}
                      <div className="ch-banner-tools" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="ch-icon-btn glass" aria-label={`${g.name} sohasini ulashish`} title="Ulashish" onClick={() => shareSoha(g)}><Share2 size={16} /></button>
                        {canEditCat(g) && <button type="button" className="ch-icon-btn glass" aria-label="Nomini o‘zgartirish" title="Tahrirlash" onClick={() => renameSoha(g)}><Pencil size={16} /></button>}
                        {isAdmin && g.id !== '_other' && <button type="button" className="ch-icon-btn glass danger" aria-label="Sohani o‘chirish" title="O‘chirish" onClick={() => removeSoha(g)}><Trash2 size={16} /></button>}
                      </div>
                    </div>
                    <div className="ch-card-body">
                      <h3 className="ch-h"><button type="button" onClick={() => onOpenSoha(g.id)} style={{ all: 'unset', cursor: 'pointer' }}>{g.name}</button></h3>
                      <div className="ch-meta"><span><BookOpen size={13} /> {total} ta mavzu</span><span><ListChecks size={13} /> {sumTests(g)} ta test</span>{g.topics.some((topic) => topic.certificate_enabled) && <span><Award size={13} /> Sertifikat</span>}</div>
                      {g.authorId && <AuthorLine authorId={g.authorId} className="text-xs" />}
                      <div className="ch-prog">
                        <div className="ch-bar2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(d, total)} aria-label="O‘zlashtirish"><i style={{ width: `${percent(d, total)}%` }} /></div>
                        <span>{d} / {total} mavzu o‘zlashtirildi</span>
                      </div>
                      <div className="ch-actions">
                        <button type="button" className="ch-go" onClick={() => (next ? onStart(next.id) : onOpenSoha(g.id))}><Play size={15} fill="currentColor" /> {started ? 'Davom etish' : 'Boshlash'}</button>
                        <button type="button" className="ch-icon-btn" aria-label={`${g.name} kursini ko‘rish`} title="Ko‘rish" onClick={() => onOpenSoha(g.id)}><Eye size={18} /></button>
                        <button type="button" className="ch-icon-btn" aria-label={`${g.name} statistikasi`} title="Statistika" onClick={() => setModal({ type: 'soha', id: g.id })}><BarChart3 size={18} /></button>
                      </div>
                    </div>
                  </article>
                );
              }
              const p = c.program;
              const total = totalOf(p);
              const pr = progressOf(p);
              const enrolled = !!enrollments[p.id];
              const lvl = LEVELS[p.level] || LEVELS.beginner;
              const catName = categories.find((x) => x.id === p.category_id)?.name;
              const manage = isAdmin || (userId && p.author_id === userId);
              const st = stats[p.id] || {};
              return (
                <article key={c.id} className="ch-card" style={{ cursor: 'pointer' }} onClick={openOnCardClick(() => onOpen(p.id))}>
                  <div className="ch-banner" style={{ backgroundImage: `url("${bannerFor(p.accent, p.title, index)}")`, cursor: 'pointer' }} onClick={() => onOpen(p.id)}>
                    {isRecommended && <span className="ch-match"><Sparkles size={13} /> Sizga mos</span>}
                    <div className="ch-banner-tools" onClick={(e) => e.stopPropagation()}>
                      <button type="button" className="ch-icon-btn glass" aria-label={`${p.title} kursini ulashish`} title="Ulashish" onClick={() => shareProgram(p)}><Share2 size={16} /></button>
                      {manage && <button type="button" className="ch-icon-btn glass" aria-label="Kursni tahrirlash" title="Tahrirlash" onClick={() => onEdit(p.id)}><Pencil size={16} /></button>}
                      {manage && <button type="button" className="ch-icon-btn glass danger" aria-label="Kursni o‘chirish" title="O‘chirish" onClick={() => removeProgram(p)}><Trash2 size={16} /></button>}
                    </div>
                    {(p.status !== 'approved' || catName) && <span className="ch-banner-tag">{p.status === 'pending' ? 'Tekshirilmoqda' : p.status === 'private' ? 'Maxfiy' : catName}</span>}
                  </div>
                  <div className="ch-card-body">
                    <h3 className="ch-h"><button type="button" onClick={() => onOpen(p.id)} style={{ all: 'unset', cursor: 'pointer' }}>{p.title}</button></h3>
                    {p.subtitle && <p>{p.subtitle}</p>}
                    <div className="ch-meta"><span>{lvl.label}</span><span><BookOpen size={13} /> {st.lessons || 0} dars</span>{(st.quizzes || 0) > 0 && <span><ListChecks size={13} /> {st.quizzes} test</span>}{p.certificate_enabled && <span><Award size={13} /> Sertifikat</span>}</div>
                    {p.author_id && <AuthorLine authorId={p.author_id} className="text-xs" />}
                    {enrolled && (
                      <div className="ch-prog">
                        <div className="ch-bar2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pr} aria-label="Kurs progressi"><i style={{ width: `${pr}%` }} /></div>
                        <span>{pr === 100 ? 'Kurs tugatildi' : `${pr}% bajarildi · ${done[p.id] || 0}/${total}`}</span>
                      </div>
                    )}
                    <div className="ch-actions">
                      <button type="button" className="ch-go" onClick={() => onStart(p.id)}><Play size={15} fill="currentColor" /> {enrolled ? (pr === 100 ? 'Qayta ko‘rish' : 'Davom etish') : 'Boshlash'}</button>
                      <button type="button" className="ch-icon-btn" aria-label={`${p.title} kursini ko‘rish`} title="Ko‘rish" onClick={() => onOpen(p.id)}><Eye size={18} /></button>
                      <button type="button" className="ch-icon-btn" aria-label={`${p.title} statistikasi`} title="Statistika" onClick={() => setModal({ type: 'course', id: p.id })}><BarChart3 size={18} /></button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
      {renderModal()}
    </CpRoot>
  );
}
