import { useMemo, useState } from 'react';
import { Award, BookOpen, BookOpenCheck, ClipboardCheck, GraduationCap, Gift, ListChecks, Loader2, PlayCircle, Plus, Search, X } from 'lucide-react';
import { LANGUAGES, LEVELS, percent } from './cp-data.js';
import { CpRoot, ProgramCard, ProgressBar } from './ui.jsx';

const STATUS_TABS = [
  ['all', 'Barcha kurslar'],
  ['active', 'Davom etayotgan'],
  ['done', 'Tugatilgan'],
];

export default function CourseHome({ session, catalog, categories, isAdmin, onOpen, onOpenLegacy, onCreate, onRequireAccount, onOpenTasks, learningTaskComplete }) {
  const { programs, stats, enrollments, done, loading, error, reload, schemaUnavailable } = catalog;
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [level, setLevel] = useState('');
  const [language, setLanguage] = useState('');
  const [status, setStatus] = useState('all');
  const [onlyCert, setOnlyCert] = useState(false);
  const [onlyExam, setOnlyExam] = useState(false);
  const [sort, setSort] = useState('new');

  const userId = session?.user?.id;
  const totalOf = (p) => (stats[p.id]?.lessons || 0) + (stats[p.id]?.quizzes || 0);
  const progressOf = (p) => percent(done[p.id] || 0, totalOf(p));
  const categoryName = (id) => categories.find((c) => c.id === id)?.name || '';
  const usedCategories = categories.filter((c) => programs.some((p) => p.category_id === c.id));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = programs.filter((p) => {
      if (q && !`${p.title || ''} ${p.subtitle || ''} ${p.author || ''}`.toLowerCase().includes(q)) return false;
      if (categoryId && p.category_id !== categoryId) return false;
      if (level && p.level !== level) return false;
      if (language && p.language !== language) return false;
      if (onlyCert && !p.certificate_enabled) return false;
      if (onlyExam && !stats[p.id]?.has_exam) return false;
      const enrolled = !!enrollments[p.id];
      const pr = percent(done[p.id] || 0, (stats[p.id]?.lessons || 0) + (stats[p.id]?.quizzes || 0));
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
  }, [programs, stats, enrollments, done, query, categoryId, level, language, status, onlyCert, onlyExam, sort]);

  const resume = useMemo(() => {
    const active = programs
      .filter((p) => enrollments[p.id] && progressOf(p) < 100)
      .sort((a, b) => new Date(enrollments[b.id].last_seen_at) - new Date(enrollments[a.id].last_seen_at));
    return active[0] || null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programs, enrollments, done, stats]);

  const filtersActive = query || categoryId || level || language || onlyCert || onlyExam || status !== 'all';
  const clear = () => { setQuery(''); setCategoryId(''); setLevel(''); setLanguage(''); setOnlyCert(false); setOnlyExam(false); setStatus('all'); };

  return (
    <CpRoot>
      <section className="cp-hero" aria-labelledby="cp-hero-title">
        <div className="cp-hero-grid">
          <div>
            <span className="cp-eyebrow"><BookOpenCheck size={15} /> O‘RGANISH UCHUN KURSLAR</span>
            <h2 id="cp-hero-title" className="cp-display">Bilimni reja bilan o‘rganing</h2>
            <p>Mavjud darslar va yangi kurslar bir joyda. O‘zingizga mos mavzuni toping, darslarni bosqichma-bosqich yakunlang.</p>
            {resume && (
              <button type="button" className="cp-resume" style={{ marginTop: 18 }} onClick={() => onOpen(resume.id)}>
                <PlayCircle size={34} style={{ flex: 'none' }} />
                <span style={{ flex: 1, minWidth: 0, display: 'grid', gap: 6 }}>
                  <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Davom ettirish: {resume.title}</strong>
                  <ProgressBar value={progressOf(resume)} label="Progress" />
                </span>
                <span className="cp-mono" style={{ fontSize: 13 }}>{progressOf(resume)}%</span>
              </button>
            )}
          </div>
          <ol className="cp-path" aria-label="Kurs bosqichlari">
            <li><span className="node"><BookOpen size={16} /></span><div><strong>Modullar va darslar</strong><span className="d">Video va matnli darslar, ko‘rganingiz hisoblanadi</span></div></li>
            <li><span className="node"><ClipboardCheck size={16} /></span><div><strong>Test va yakuniy imtihon</strong><span className="d">O‘tish ballini to‘plang</span></div></li>
            <li className="final"><span className="node"><Award size={16} /></span><div><strong>Sertifikat</strong><span className="d">Noyob kod bilan tekshiriladi</span></div></li>
          </ol>
        </div>
      </section>

      {schemaUnavailable && <p className="cp-note" role="status">Mavjud mavzular ochiq. Yangi modullar, progress va sertifikatlar uchun kurs bazasini yangilash kerak.</p>}

      <div className="cp-filters">
        <div className="cp-filter-grid">
          <label className="cp-search">
            <Search size={18} />
            <input className="cp-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Kurs, muallif yoki mavzu bo‘yicha qidiring" aria-label="Kurslarni qidirish" />
          </label>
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
        <div className="cp-filter-row" role="group" aria-label="Daraja">
          <button type="button" className="cp-chip" aria-pressed={!level} onClick={() => setLevel('')}>Har qanday daraja</button>
          {Object.entries(LEVELS).map(([key, l]) => (
            <button key={key} type="button" className="cp-chip" aria-pressed={level === key} onClick={() => setLevel(level === key ? '' : key)}>{l.label}</button>
          ))}
          <button type="button" className="cp-chip" aria-pressed={onlyCert} onClick={() => setOnlyCert(!onlyCert)}><Award size={15} /> Sertifikatli</button>
          <button type="button" className="cp-chip" aria-pressed={onlyExam} onClick={() => setOnlyExam(!onlyExam)}><ClipboardCheck size={15} /> Yakuniy imtihonli</button>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div className="cp-filter-row" role="tablist" aria-label="Holat">
            {STATUS_TABS.map(([key, label]) => (
              <button key={key} type="button" role="tab" className="cp-chip" aria-selected={status === key} aria-pressed={status === key}
                onClick={() => (key !== 'all' && !userId ? onRequireAccount?.() : setStatus(key))}>{label}</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="cp-soft" style={{ fontSize: 14 }}>{visible.length} ta kurs</span>
            {onOpenTasks && <button type="button" className="cp-btn sm" onClick={onOpenTasks} aria-label={`Topshiriqlar va sovg‘a. ${learningTaskComplete ? '1/1 bajarildi' : '0/1 bajarildi'}`}><ListChecks size={15} /> Topshiriqlar <Gift size={14} /></button>}
            {filtersActive && <button type="button" className="cp-btn sm" onClick={clear}><X size={14} /> Tozalash</button>}
            <button type="button" className="cp-btn sm primary" disabled={schemaUnavailable} title={schemaUnavailable ? 'Kurs bazasini yangilagandan so‘ng ochiladi' : ''} onClick={() => (userId ? onCreate() : onRequireAccount?.())}><Plus size={15} /> Kurs yaratish</button>
          </div>
        </div>
      </div>

      {error && <div className="cp-note" role="status">{error} <button type="button" className="cp-btn sm" onClick={reload} style={{ marginLeft: 8 }}>Qayta urinish</button></div>}
      {loading && !programs.length ? (
        <div className="cp-empty" aria-busy="true"><Loader2 className="animate-spin" style={{ margin: '0 auto' }} /><p className="cp-soft">Kurslar yuklanmoqda…</p></div>
      ) : visible.length === 0 ? (
        <div className="cp-empty">
          <GraduationCap size={34} style={{ margin: '0 auto 8px' }} />
          <h3 className="cp-display" style={{ margin: '0 0 6px' }}>{programs.length ? 'Filtrga mos kurs topilmadi' : 'Hozircha kurs yo‘q'}</h3>
          <p className="cp-soft" style={{ margin: '0 0 14px' }}>{programs.length ? 'Filtrlarni o‘zgartiring yoki tozalang.' : schemaUnavailable ? 'Kurs modullari va testlarini bazaga ulash ishlari yakunlangach yangi kurslar ochiladi.' : 'Birinchi kursni siz yarating: mavjud mavzu va testlaringiz modullarga birlashtiriladi.'}</p>
          {filtersActive ? <button type="button" className="cp-btn" onClick={clear}>Filtrlarni tozalash</button> : <button type="button" className="cp-btn primary" disabled={schemaUnavailable} onClick={() => (userId ? onCreate() : onRequireAccount?.())}><Plus size={16} /> Kurs yaratish</button>}
        </div>
      ) : (
        <div className="cp-grid">
          {visible.map((p) => (
            <ProgramCard key={p.id} program={p} stats={stats[p.id]} done={done[p.id] || 0} enrolled={!!enrollments[p.id]} categoryName={categoryName(p.category_id)} onOpen={() => (p.legacy ? onOpenLegacy?.(p.legacyCourseId) : onOpen(p.id))} />
          ))}
        </div>
      )}
      {isAdmin && programs.some((p) => p.status === 'pending') && (
        <p className="cp-soft" style={{ fontSize: 14, marginTop: 12 }}>Tasdiqlanmagan kurslar bor — ularni ochib, “Tasdiqlash” tugmasini bosing.</p>
      )}
    </CpRoot>
  );
}
