import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Atom, Award, BarChart3, BookOpen, Calculator, Check, ChevronDown, ChevronRight, ClipboardCheck, Code2, Eye, FlaskConical, Gift,
  GraduationCap, Globe2, Landmark, Languages, Lightbulb, ListChecks, Loader2, Palette, Play, Plus, Rocket, Search, SlidersHorizontal,
  Sparkles, TrendingUp, X,
} from 'lucide-react';
import { LANGUAGES, LEVELS, formatMinutes, percent } from './cp-data.js';
import { useTopicMastery } from './topic-mastery.js';
import { CpRoot } from './ui.jsx';
import './home.css';

const STATUS_TABS = [
  ['all', 'Barcha kurslar'],
  ['active', 'Davom etayotgan'],
  ['done', 'Tugatilgan'],
];

/* Har bir soha o‘z rangiga ega bo‘ladi */
const HUES = [205, 265, 165, 38, 235, 95, 185, 150, 250, 220];
const ICON_RULES = [
  [/ingliz|rus|nemis|fransuz|koreys|arab|\btil|grammat|english|lingu/i, Languages],
  [/mate|algebr|geometr|hisob/i, Calculator],
  [/fizik|kimyo|biolog|fan\b|science/i, FlaskConical],
  [/tarix|huquq|davlat|siyos/i, Landmark],
  [/dastur|kompyut|\bit\b|web|kod|texnolog|informat/i, Code2],
  [/iqtisod|biznes|moliya|marketing|savdo/i, TrendingUp],
  [/geograf|dunyo|sayoh/i, Globe2],
  [/san.at|rasm|dizayn|musiq/i, Palette],
];
const FALLBACK_ICONS = [BookOpen, Lightbulb, Sparkles, Rocket, Atom];
const iconFor = (name = '', index = 0) => (ICON_RULES.find(([re]) => re.test(name))?.[1]) || FALLBACK_ICONS[index % FALLBACK_ICONS.length];
const sortByTitle = (a, b) => (a.title || '').localeCompare(b.title || '', 'en', { numeric: true, sensitivity: 'base' });
const stateLabel = (s) => (s === 2 ? 'O‘zlashtirildi' : s === 1 ? 'Ko‘rildi' : 'Yangi');

function Ring({ pct }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  return (
    <span className="ch-ring" aria-label={`${pct}% o‘zlashtirildi`} role="img">
      <svg viewBox="0 0 46 46" aria-hidden="true">
        <circle className="bg" cx="23" cy="23" r={r} fill="none" strokeWidth="5" />
        <circle className="fg" cx="23" cy="23" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(c * pct) / 100} ${c}`} />
      </svg>
      <span>{pct}%</span>
    </span>
  );
}

function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, []);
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

const Tile = ({ value, label, hue }) => <div className="ch-tile" style={{ '--h': hue }}><b>{value}</b><small>{label}</small></div>;

export default function CourseHome({ session, catalog, categories, isAdmin, onOpen, onStart, onOpenLegacy, onCreate, onRequireAccount, onOpenTasks, learningTaskComplete }) {
  const { programs, stats, enrollments, done, loading, error, reload, schemaUnavailable } = catalog;
  const userId = session?.user?.id;
  const { map: mastery, markSeen, toggleDone } = useTopicMastery(userId);

  const [tab, setTab] = useState('soha');
  const [query, setQuery] = useState('');
  const [openSoha, setOpenSoha] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [level, setLevel] = useState('');
  const [language, setLanguage] = useState('');
  const [status, setStatus] = useState('all');
  const [onlyCert, setOnlyCert] = useState(false);
  const [onlyExam, setOnlyExam] = useState(false);
  const [sort, setSort] = useState('new');
  const [modal, setModal] = useState(null); // { type: 'all' | 'soha' | 'course', id }

  const topics = useMemo(() => programs.filter((p) => p.legacy), [programs]);
  const courses = useMemo(() => programs.filter((p) => !p.legacy), [programs]);
  const totalOf = (p) => (stats[p.id]?.lessons || 0) + (stats[p.id]?.quizzes || 0);
  const progressOf = (p) => percent(done[p.id] || 0, totalOf(p));
  const categoryName = (id) => categories.find((c) => c.id === id)?.name || '';

  /* Sohalar: har birining ichida mavzular */
  const groups = useMemo(() => {
    const known = new Set(categories.map((c) => c.id));
    const make = (id, name) => {
      const list = topics.filter((t) => (id === '_other' ? !known.has(t.category_id) : t.category_id === id)).sort(sortByTitle);
      const own = courses.filter((c) => (id === '_other' ? !known.has(c.category_id) : c.category_id === id));
      return { id, name, topics: list, courses: own };
    };
    const list = categories.map((c) => make(c.id, c.name));
    const other = make('_other', 'Boshqa mavzular');
    if (other.topics.length) list.push(other);
    return list
      .filter((g) => g.topics.length || g.courses.length)
      .map((g, i) => ({ ...g, hue: HUES[i % HUES.length], Icon: iconFor(g.name, i) }));
  }, [categories, topics, courses]);

  const countDone = (g) => g.topics.filter((t) => mastery[t.legacyCourseId] === 2).length;
  const countSeen = (g) => g.topics.filter((t) => mastery[t.legacyCourseId] === 1).length;

  const q = query.trim().toLowerCase();
  const shownGroups = useMemo(() => {
    if (!q) return groups;
    return groups
      .map((g) => (g.name.toLowerCase().includes(q) ? g : { ...g, topics: g.topics.filter((t) => (t.title || '').toLowerCase().includes(q)), courses: g.courses.filter((c) => (c.title || '').toLowerCase().includes(q)) }))
      .filter((g) => g.topics.length || g.courses.length);
  }, [groups, q]);

  const visibleCourses = useMemo(() => {
    const list = courses.filter((p) => {
      if (q && !`${p.title || ''} ${p.subtitle || ''} ${p.author || ''}`.toLowerCase().includes(q)) return false;
      if (categoryId && p.category_id !== categoryId) return false;
      if (level && p.level !== level) return false;
      if (language && p.language !== language) return false;
      if (onlyCert && !p.certificate_enabled) return false;
      if (onlyExam && !stats[p.id]?.has_exam) return false;
      const enrolled = !!enrollments[p.id];
      const pr = progressOf(p);
      if (status === 'active' && !(enrolled && pr < 100)) return false;
      if (status === 'done' && !(enrolled && pr === 100)) return false;
      return true;
    });
    const by = {
      new: (a, b) => new Date(b.created_at) - new Date(a.created_at),
      popular: (a, b) => (stats[b.id]?.learners || 0) - (stats[a.id]?.learners || 0),
      short: (a, b) => (stats[a.id]?.minutes || 0) - (stats[b.id]?.minutes || 0),
    }[sort];
    return [...list].sort(by);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses, stats, enrollments, done, q, categoryId, level, language, status, onlyCert, onlyExam, sort]);

  const resume = useMemo(() => {
    const active = courses
      .filter((p) => enrollments[p.id] && progressOf(p) < 100)
      .sort((a, b) => new Date(enrollments[b.id].last_seen_at) - new Date(enrollments[a.id].last_seen_at));
    return active[0] || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses, enrollments, done, stats]);

  const usedCategories = categories.filter((c) => courses.some((p) => p.category_id === c.id));
  const filtersActive = categoryId || level || language || onlyCert || onlyExam || status !== 'all';
  const clearFilters = () => { setCategoryId(''); setLevel(''); setLanguage(''); setOnlyCert(false); setOnlyExam(false); setStatus('all'); };
  const courseHue = (p) => HUES[Math.max(0, courses.findIndex((c) => c.id === p.id)) % HUES.length];

  const openTopic = (t) => { markSeen(t.legacyCourseId); onOpenLegacy?.(t.legacyCourseId); };
  const requireAccount = () => onRequireAccount?.();

  /* ---------- statistika oynasi ---------- */
  const renderModal = () => {
    if (!modal) return null;
    const close = () => setModal(null);
    if (modal.type === 'soha') {
      const g = groups.find((x) => x.id === modal.id);
      if (!g) return null;
      const d = countDone(g); const s = countSeen(g); const n = g.topics.length - d - s;
      return (
        <Modal title={g.name} onClose={close}>
          <div className="ch-tiles">
            <Tile value={g.topics.length} label="jami mavzu" hue={g.hue} />
            <Tile value={d} label="o‘zlashtirilgan" hue={g.hue} />
            <Tile value={s} label="ko‘rilgan" hue={g.hue} />
            <Tile value={n} label="hali yangi" hue={g.hue} />
          </div>
          <div className="ch-stat-row" style={{ '--h': g.hue }}>
            <div className="top"><span>O‘zlashtirish</span><span>{percent(d, g.topics.length)}%</span></div>
            <div className="bar"><i style={{ width: `${percent(d, g.topics.length)}%` }} /></div>
          </div>
          {g.courses.length > 0 && <p className="ch-note">Bu sohada {g.courses.length} ta kurs ham bor.</p>}
          <p className="ch-note">Mavzu holati shu qurilmadagi brauzerda saqlanadi.</p>
        </Modal>
      );
    }
    if (modal.type === 'course') {
      const p = courses.find((x) => x.id === modal.id);
      if (!p) return null;
      const st = stats[p.id] || {};
      const hue = courseHue(p);
      return (
        <Modal title={p.title} onClose={close}>
          <div className="ch-tiles">
            <Tile value={formatMinutes(st.minutes || 0)} label="davomiylik" hue={hue} />
            <Tile value={st.lessons || 0} label="ta dars" hue={hue} />
            <Tile value={st.quizzes || 0} label="ta test" hue={hue} />
            <Tile value={st.learners || 0} label="o‘quvchi" hue={hue} />
            <Tile value={LEVELS[p.level]?.label || '—'} label="daraja" hue={hue} />
            <Tile value={LANGUAGES[p.language] || '—'} label="til" hue={hue} />
            <Tile value={p.certificate_enabled ? 'Bor' : 'Yo‘q'} label="sertifikat" hue={hue} />
            <Tile value={st.has_exam ? 'Bor' : 'Yo‘q'} label="yakuniy imtihon" hue={hue} />
          </div>
        </Modal>
      );
    }
    const totalDone = groups.reduce((sum, g) => sum + countDone(g), 0);
    const totalTopics = groups.reduce((sum, g) => sum + g.topics.length, 0);
    const finished = courses.filter((p) => enrollments[p.id] && progressOf(p) === 100).length;
    return (
      <Modal title="Mening statistikam" onClose={close}>
        <div className="ch-tiles">
          <Tile value={groups.filter((g) => g.topics.length).length} label="soha" hue={265} />
          <Tile value={totalTopics} label="mavzu" hue={205} />
          <Tile value={totalDone} label="o‘zlashtirilgan mavzu" hue={165} />
          <Tile value={`${finished}/${courses.length}`} label="tugatilgan kurs" hue={38} />
        </div>
        {groups.filter((g) => g.topics.length).map((g) => (
          <div className="ch-stat-row" key={g.id} style={{ '--h': g.hue }}>
            <div className="top"><span>{g.name}</span><span>{countDone(g)}/{g.topics.length}</span></div>
            <div className="bar"><i style={{ width: `${percent(countDone(g), g.topics.length)}%` }} /></div>
          </div>
        ))}
        <p className="ch-note">Mavzu holati shu qurilmadagi brauzerda saqlanadi.</p>
      </Modal>
    );
  };

  return (
    <CpRoot>
      <section className="ch-hero" aria-labelledby="ch-hero-title">
        <span className="eyebrow"><Sparkles size={14} /> O‘rganish markazi</span>
        <h2 id="ch-hero-title" className="ch-h">Bugun nimani o‘rganamiz?</h2>
        <p>Sohani tanlang va mavzularni birma-bir o‘zlashtiring. Qaysi mavzu tayyorligi doim ko‘rinib turadi.</p>
        {resume && (
          <button type="button" className="ch-resume" onClick={() => onOpen(resume.id)}>
            <Play size={24} style={{ flex: 'none', color: '#3F6FE8' }} />
            <span style={{ flex: 1, minWidth: 0, display: 'grid', gap: 6 }}>
              <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Davom ettirish: {resume.title}</strong>
              <span className="bar"><i style={{ width: `${progressOf(resume)}%` }} /></span>
            </span>
            <span style={{ fontSize: 13, fontWeight: 800 }}>{progressOf(resume)}%</span>
          </button>
        )}
        <div className="ch-hero-actions">
          <button type="button" className="ch-pill white" onClick={() => setModal({ type: 'all' })}><BarChart3 size={16} /> Statistika</button>
          {onOpenTasks && <button type="button" className="ch-pill glass" onClick={onOpenTasks} aria-label={`Topshiriqlar va sovg‘a. ${learningTaskComplete ? '1/1 bajarildi' : '0/1 bajarildi'}`}><ListChecks size={16} /> Topshiriqlar <Gift size={15} /></button>}
          <button type="button" className="ch-pill glass" disabled={schemaUnavailable} title={schemaUnavailable ? 'Kurs bazasini yangilagandan so‘ng ochiladi' : ''} onClick={() => (userId ? onCreate() : requireAccount())}><Plus size={16} /> Kurs yaratish</button>
        </div>
      </section>

      {schemaUnavailable && <p className="cp-note" role="status">Mavjud mavzular ochiq. Yangi modullar, progress va sertifikatlar uchun kurs bazasini yangilash kerak.</p>}

      <div className="ch-bar">
        <div className="ch-tabs" role="tablist" aria-label="Bo‘lim">
          <button type="button" role="tab" className="ch-tab" aria-selected={tab === 'soha'} onClick={() => setTab('soha')}><BookOpen size={16} /> Sohalar <small>{groups.length}</small></button>
          <button type="button" role="tab" className="ch-tab" aria-selected={tab === 'kurs'} onClick={() => setTab('kurs')}><GraduationCap size={16} /> Kurslar <small>{courses.length}</small></button>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label className="ch-search" style={{ flex: 1 }}>
            <Search size={18} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tab === 'soha' ? 'Soha yoki mavzu qidiring' : 'Kurs yoki muallif qidiring'} aria-label="Qidirish" />
          </label>
          {tab === 'kurs' && (
            <button type="button" className="ch-icon-btn" style={{ width: 46, height: 46, borderRadius: '50%' }} aria-label="Filtrlar" aria-expanded={filtersOpen} title="Filtrlar" onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={18} /></button>
          )}
        </div>
        {tab === 'kurs' && filtersOpen && (
          <div className="ch-filter-panel">
            <div className="cp-filter-grid">
              <select className="cp-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Soha">
                <option value="">Barcha sohalar</option>
                {usedCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className="cp-select" value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Til">
                <option value="">Barcha tillar</option>
                {Object.entries(LANGUAGES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <select className="cp-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Saralash">
                <option value="new">Avval yangilari</option>
                <option value="popular">Ko‘p o‘qilganlari</option>
                <option value="short">Qisqa davomiylik</option>
              </select>
            </div>
            <div className="cp-filter-row" role="group" aria-label="Daraja va holat">
              {Object.entries(LEVELS).map(([key, l]) => (
                <button key={key} type="button" className="cp-chip" aria-pressed={level === key} onClick={() => setLevel(level === key ? '' : key)}>{l.label}</button>
              ))}
              <button type="button" className="cp-chip" aria-pressed={onlyCert} onClick={() => setOnlyCert(!onlyCert)}><Award size={15} /> Sertifikatli</button>
              <button type="button" className="cp-chip" aria-pressed={onlyExam} onClick={() => setOnlyExam(!onlyExam)}><ClipboardCheck size={15} /> Imtihonli</button>
              {STATUS_TABS.slice(1).map(([key, label]) => (
                <button key={key} type="button" className="cp-chip" aria-pressed={status === key} onClick={() => (!userId ? requireAccount() : setStatus(status === key ? 'all' : key))}>{label}</button>
              ))}
              {filtersActive && <button type="button" className="cp-chip" onClick={clearFilters}><X size={14} /> Tozalash</button>}
            </div>
          </div>
        )}
      </div>

      {error && <div className="cp-note" role="status">{error} <button type="button" className="cp-btn sm" onClick={reload} style={{ marginLeft: 8 }}>Qayta urinish</button></div>}

      {loading && !programs.length ? (
        <div className="ch-empty" aria-busy="true"><Loader2 className="animate-spin" style={{ margin: '0 auto' }} /><p className="cp-soft">Yuklanmoqda…</p></div>
      ) : tab === 'soha' ? (
        shownGroups.length === 0 ? (
          <div className="ch-empty">
            <div className="big"><Lightbulb size={30} /></div>
            <h3 className="ch-h" style={{ margin: '0 0 6px', fontSize: 20 }}>{groups.length ? 'Hech narsa topilmadi' : 'Hozircha soha yo‘q'}</h3>
            <p className="cp-soft" style={{ margin: 0 }}>{groups.length ? 'Boshqa so‘z bilan qidirib ko‘ring.' : 'Mavzular qo‘shilgach, sohalar shu yerda chiroyli kartalar bo‘lib chiqadi.'}</p>
          </div>
        ) : (
          <div className="ch-grid">
            {shownGroups.map((g) => {
              const full = groups.find((x) => x.id === g.id) || g;
              const total = full.topics.length;
              const d = countDone(full);
              const s = countSeen(full);
              const isOpen = q ? true : openSoha === g.id;
              const Icon = g.Icon;
              return (
                <article key={g.id} className={`ch-soha${isOpen ? ' open' : ''}`} style={{ '--h': g.hue }}>
                  <button type="button" className="ch-soha-head" aria-expanded={isOpen} onClick={() => setOpenSoha(openSoha === g.id ? null : g.id)}>
                    <span className="ch-bubble"><Icon size={24} /></span>
                    <span className="ch-soha-text">
                      <b className="ch-h">{g.name}</b>
                      <small>{total} ta mavzu{d ? ` · ${d} tasi o‘zlashtirildi` : ''}{full.courses.length ? ` · ${full.courses.length} ta kurs` : ''}</small>
                    </span>
                    {total > 0 && <Ring pct={percent(d, total)} />}
                    <ChevronDown className="ch-chev" size={20} aria-hidden="true" />
                  </button>
                  <div className="ch-soha-foot">
                    <div className="ch-dots" aria-hidden="true">
                      {full.topics.slice(0, 30).map((t) => {
                        const st = mastery[t.legacyCourseId];
                        return <i key={t.id} className={`ch-dot${st === 2 ? ' done' : st === 1 ? ' seen' : ''}`} title={`${t.title} — ${stateLabel(st)}`} />;
                      })}
                      {total > 30 && <span className="ch-more">+{total - 30}</span>}
                    </div>
                    <button type="button" className="ch-icon-btn" aria-label={`${g.name} statistikasi`} title="Statistika" onClick={() => setModal({ type: 'soha', id: g.id })}><BarChart3 size={18} /></button>
                  </div>
                  {isOpen && (
                    <div className="ch-topics">
                      {g.topics.length > 0 && <p className="ch-sub">Mavzular{s ? ` · ${s} ta ko‘rilgan` : ''}</p>}
                      <div className="ch-topic-list">
                        {g.topics.map((t, i) => {
                          const st = mastery[t.legacyCourseId];
                          return (
                            <div key={t.id} className={`ch-topic${st === 2 ? ' done' : st === 1 ? ' seen' : ''}`}>
                              <button type="button" className="ch-check" aria-pressed={st === 2} aria-label={st === 2 ? `${t.title}: o‘zlashtirildi, belgini olib tashlash` : `${t.title}: o‘zlashtirdim deb belgilash`} title="O‘zlashtirdim" onClick={() => toggleDone(t.legacyCourseId)}><Check size={18} strokeWidth={3} /></button>
                              <button type="button" className="ch-topic-title" onClick={() => openTopic(t)}>
                                <span>{t.title}</span>
                                <em>{stateLabel(st)}</em>
                              </button>
                              <ChevronRight size={16} color="currentColor" style={{ color: 'var(--acd)' }} aria-hidden="true" />
                            </div>
                          );
                        })}
                      </div>
                      {g.courses.length > 0 && (
                        <>
                          <p className="ch-sub">Kurslar</p>
                          <div className="ch-topic-list">
                            {g.courses.map((c) => (
                              <div key={c.id} className="ch-topic" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', paddingLeft: 14 }}>
                                <button type="button" className="ch-topic-title" onClick={() => onOpen(c.id)}><span>{c.title}</span><em>Kurs</em></button>
                                <button type="button" className="ch-icon-btn" aria-label={`${c.title} kursini ko‘rish`} title="Ko‘rish" onClick={() => onOpen(c.id)}><Eye size={18} /></button>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                      {g.topics.length === 0 && g.courses.length === 0 && <p className="cp-soft" style={{ margin: 0 }}>Bu sohada hali mavzu yo‘q.</p>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : visibleCourses.length === 0 ? (
        <div className="ch-empty">
          <div className="big"><GraduationCap size={30} /></div>
          <h3 className="ch-h" style={{ margin: '0 0 6px', fontSize: 20 }}>{courses.length ? 'Filtrga mos kurs topilmadi' : 'Hozircha kurs yo‘q'}</h3>
          <p className="cp-soft" style={{ margin: '0 0 14px' }}>{courses.length ? 'Filtrlarni o‘zgartiring yoki tozalang.' : schemaUnavailable ? 'Kurs bazasi ulangach yangi kurslar ochiladi.' : 'Birinchi kursni siz yarating: mavzu va testlaringiz modullarga birlashtiriladi.'}</p>
          {courses.length ? <button type="button" className="ch-pill white" style={{ border: '1px solid var(--cp-rule)' }} onClick={() => { clearFilters(); setQuery(''); }}>Filtrlarni tozalash</button> : <button type="button" className="ch-go" style={{ display: 'inline-flex', flex: 'none', '--h': 205 }} disabled={schemaUnavailable} onClick={() => (userId ? onCreate() : requireAccount())}><Plus size={16} /> Kurs yaratish</button>}
        </div>
      ) : (
        <div className="ch-grid">
          {visibleCourses.map((p) => {
            const total = totalOf(p);
            const pr = progressOf(p);
            const enrolled = !!enrollments[p.id];
            const level = LEVELS[p.level] || LEVELS.beginner;
            const cat = categoryName(p.category_id);
            const label = enrolled ? (pr === 100 ? 'Qayta ko‘rish' : 'Davom etish') : 'Boshlash';
            return (
              <article key={p.id} className="ch-course" style={{ '--h': courseHue(p) }}>
                <div className="ch-course-top" data-letter={(p.title || 'K').trim()[0]?.toUpperCase()}>
                  <div className="ch-chips">
                    {cat && <span className="ch-chip">{cat}</span>}
                    <span className="ch-chip">{level.label}</span>
                    {p.status === 'pending' && <span className="ch-chip">Tekshirilmoqda</span>}
                    {p.status === 'private' && <span className="ch-chip">Maxfiy</span>}
                  </div>
                  <h3 className="ch-h">{p.title}</h3>
                </div>
                <div className="ch-course-body">
                  {p.subtitle && <p>{p.subtitle}</p>}
                  {enrolled && (
                    <div className="ch-prog">
                      <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pr} aria-label="Kurs progressi"><i style={{ width: `${pr}%` }} /></div>
                      <span>{pr === 100 ? 'Kurs tugatildi 🎉' : `${pr}% bajarildi · ${done[p.id] || 0}/${total}`}</span>
                    </div>
                  )}
                  <div className="ch-actions">
                    <button type="button" className="ch-go" onClick={() => (onStart ? onStart(p.id) : onOpen(p.id))}><Play size={16} fill="currentColor" /> {label}</button>
                    <button type="button" className="ch-icon-btn" aria-label={`${p.title} kursini ko‘rish`} title="Ko‘rish" onClick={() => onOpen(p.id)}><Eye size={18} /></button>
                    <button type="button" className="ch-icon-btn" aria-label={`${p.title} statistikasi`} title="Statistika" onClick={() => setModal({ type: 'course', id: p.id })}><BarChart3 size={18} /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {isAdmin && courses.some((p) => p.status === 'pending') && (
        <p className="cp-soft" style={{ fontSize: 14, marginTop: 12 }}>Tasdiqlanmagan kurslar bor — ularni ochib, “Tasdiqlash” tugmasini bosing.</p>
      )}
      {renderModal()}
    </CpRoot>
  );
}
