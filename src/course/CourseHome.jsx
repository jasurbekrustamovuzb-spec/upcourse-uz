import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BarChart3, BookOpen, Eye, Gift, Lightbulb, ListChecks, Loader2, Pencil, Play, Plus, Search, Share2, SquarePen, Trash2, X , SlidersHorizontal, Link2 } from 'lucide-react';
import { AuthorLine, NavContext, buildShareUrl, shareItem } from '../App.jsx';
import { LANGUAGES, LEVELS, formatMinutes, percent } from './cp-data.js';
import { bannerFor, guessBannerKey } from './banners.js';
import { useTopicMastery } from './topic-mastery.js';
import { CpRoot } from './ui.jsx';
import MobileCourseCard, { useIsMobile } from './MobileCourseCard.jsx';
import './home.css';

/* Eski mavzular bazada `legacy-<id>` nomli bir darsli kursga aylantirilgan: ularni kurs emas, mavzu deb ko‘rsatamiz */
export const isTopic = (p) => !!p.legacy || String(p.id).startsWith('legacy-');
export const topicKey = (p) => p.legacyCourseId || String(p.id).slice('legacy-'.length);
const LANG_LONG = { uz: 'O‘zbekcha', ru: 'Ruscha', en: 'Inglizcha' };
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
  const isMobile = useIsMobile();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  const [showFilter, setShowFilter] = useState(true);
  const [modal, setModal] = useState(null); // { type: 'all' | 'soha' | 'course', id }

  const totalOf = (p) => (stats[p.id]?.lessons || 0) + (stats[p.id]?.quizzes || 0);
  const progressOf = (p) => percent(done[p.id] || 0, totalOf(p));
  const q = query.trim().toLowerCase();

  /* Bitta ro‘yxat: sohalar (ichida mavzular) + yaratilgan kurslar */
  const cards = useMemo(() => {
    const sohaCards = groups
      .filter((g) => !q || g.name.toLowerCase().includes(q) || g.topics.some((t) => (t.title || '').toLowerCase().includes(q)))
      .map((g) => ({ kind: 'soha', id: `soha:${g.id}`, group: g }));
    const courseCards = courses
      .filter((p) => !q || `${p.title || ''} ${p.subtitle || ''}`.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((p) => ({ kind: 'course', id: p.id, program: p }));
    return [...sohaCards, ...courseCards];
  }, [groups, courses, q]);
  const TOPICS = [['all', 'Barchasi'], ['ai', 'AI va texnologiyalar'], ['lang', 'Tillar'], ['jobs', 'Kasblar'], ['money', 'Moliya va iqtisodiyot'], ['other', 'Boshqa']];
  const topicOf = (c) => {
    const key = guessBannerKey(c.group?.name || c.program?.title || c.title || '');
    return key === 'it' || key === 'tech' ? 'ai' : key === 'lang' ? 'lang' : key === 'eco' ? 'money' : key === 'ped' || key === 'health' ? 'jobs' : 'other';
  };
  const shown = topic === 'all' ? cards : cards.filter((c) => topicOf(c) === topic);
  const totalCards = groups.length + courses.length;

  /* Kartalar bo‘laklab ko‘rsatiladi: avval birinchilari, pastga tushganda keyingilari qo‘shiladi.
     Qo‘shilgan kartalar o‘rnini o‘zgartirmaydi va yarim chizilib qolmaydi. */
  const PAGE = isMobile ? 6 : 12;
  const [limit, setLimit] = useState(PAGE);
  const sentinelRef = useRef(null);
  useEffect(() => { setLimit(PAGE); }, [q, topic, PAGE]);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || shown.length <= limit) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setLimit(shown.length); return undefined; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setLimit((n) => n + PAGE);
    }, { rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [limit, shown.length, PAGE]);
  const visible = shown.slice(0, limit);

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
        <h2 id="ch-hero-title" className="ch-h">Bugun nimani o‘rganamiz?</h2>
        <p>{isMobile ? 'Kursni tanlang va mavzularni birma-bir o‘zlashtiring.' : 'Kursni tanlang va mavzularni birma-birdan o‘zlashtiring.'}</p>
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
          {onOpenTasks && <button type="button" className="ch-pill" onClick={onOpenTasks} aria-label={`Topshiriqlar va sovg‘a. ${learningTaskComplete ? '1/1 bajarildi' : '0/1 bajarildi'}`}>{isMobile ? <SquarePen size={16} /> : <ListChecks size={16} />} Topshiriqlar {!isMobile && <Gift size={15} />}</button>}
          <button type="button" className="ch-pill main" disabled={schemaUnavailable} title={schemaUnavailable ? 'Kurs bazasini yangilagandan so‘ng ochiladi' : ''} onClick={() => (userId ? onCreate() : requireAccount())}><Plus size={16} /> Kurs qo‘shish</button>
        </div>
      </section>

      {schemaUnavailable && <p className="cp-note" role="status">Mavjud mavzular ochiq. Yangi modullar, progress va sertifikatlar uchun kurs bazasini yangilash kerak.</p>}

      <div className="ch-bar">
        <label className="ch-search">
          <Search size={18} />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={isMobile ? 'Kurs yoki mavzu qidirish…' : 'Kurs yoki mavzu qidiring'} aria-label="Qidirish" />
        </label>
        <button type="button" className="ch-filter" aria-label="Filtr" aria-expanded={showFilter} onClick={() => setShowFilter((v) => !v)}><SlidersHorizontal size={18} /></button>
      </div>

      {error && <div className="cp-note" role="status">{error} <button type="button" className="cp-btn sm" onClick={reload} style={{ marginLeft: 8 }}>Qayta urinish</button></div>}

      {showFilter && (
        <div className="ch-chips">
          {TOPICS.map(([id, label]) => <button key={id} type="button" aria-pressed={topic === id} onClick={() => setTopic(id)}>{label}</button>)}
        </div>
      )}

      {loading && !totalCards ? (
        <div className="ch-empty" aria-busy="true"><Loader2 className="animate-spin" style={{ margin: '0 auto' }} /><p className="cp-soft">Yuklanmoqda…</p></div>
      ) : shown.length === 0 ? (
        <div className="ch-empty">
          <div className="big"><Lightbulb size={28} /></div>
          <h3 className="ch-h" style={{ margin: '0 0 6px', fontSize: 19 }}>{totalCards ? 'Hech narsa topilmadi' : 'Hozircha kurs yo‘q'}</h3>
          <p className="cp-soft" style={{ margin: '0 0 12px' }}>{totalCards ? 'Boshqa so‘z bilan qidirib ko‘ring.' : 'Birinchi kursni siz yarating.'}</p>
          {!totalCards && <button type="button" className="ch-pill main" disabled={schemaUnavailable} onClick={() => (userId ? onCreate() : requireAccount())}><Plus size={16} /> Kurs qo‘shish</button>}
        </div>
      ) : (
        <>
          <p className="ch-count">{shown.length} ta kurs{isMobile ? ' mavjud' : ''}</p>
          <div className="ch-grid">
            {visible.map((c, index) => {
              if (c.kind === 'soha') {
                const g = c.group;
                const total = g.topics.length;
                const d = countState(g, 2);
                const started = d > 0 || countState(g, 1) > 0;
                const next = nextTopic(g);
                if (isMobile) {
                  const first = g.topics[0] || {};
                  const pc = percent(d, total);
                  return (
                    <MobileCourseCard key={c.id}
                      bannerUrl={bannerFor(null, g.name, index)} title={g.name}
                      levelLabel={(LEVELS[first.level] || LEVELS.beginner).label}
                      meta={[{ emoji: '📚', text: `${total} ta mavzu` }, { emoji: '📝', text: `${sumTests(g)} ta test` }, { emoji: '🗣️', text: LANG_LONG[first.language] || LANG_LONG.uz }]}
                      percentDone={pc} progressText={`${d} / ${total} mavzu o‘zlashtirildi (${pc}%)`} authorId={g.authorId}
                      ctaLabel={started ? 'Davom etish' : 'Boshlash'}
                      onOpen={() => onOpenSoha(g.id)} onStart={() => (next ? onStart(next.id) : onOpenSoha(g.id))} onShare={() => shareSoha(g)}
                      menuItems={[
                        { label: 'Ko‘rish', icon: Eye, onClick: () => onOpenSoha(g.id) },
                        { label: 'Statistika', icon: BarChart3, onClick: () => setModal({ type: 'soha', id: g.id }) },
                        { label: 'Ulashish', icon: Link2, onClick: () => shareSoha(g) },
                        ...(canEditCat(g) ? [{ label: 'Nomini o‘zgartirish', icon: Pencil, onClick: () => renameSoha(g) }] : []),
                        ...(isAdmin && g.id !== '_other' ? [{ label: 'O‘chirish', icon: Trash2, danger: true, onClick: () => removeSoha(g) }] : []),
                      ]} />
                  );
                }
                return (
                  <article key={c.id} className="ch-card" style={{ cursor: 'pointer' }} onClick={openOnCardClick(() => onOpenSoha(g.id))}>
                    <div className="ch-banner" style={{ backgroundImage: `url("${bannerFor(null, g.name, index)}")`, cursor: 'pointer' }} onClick={() => onOpenSoha(g.id)}>
                      <div className="ch-banner-tools" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="ch-icon-btn glass" aria-label={`${g.name} sohasini ulashish`} title="Ulashish" onClick={() => shareSoha(g)}><Share2 size={16} /></button>
                        {canEditCat(g) && <button type="button" className="ch-icon-btn glass" aria-label="Nomini o‘zgartirish" title="Tahrirlash" onClick={() => renameSoha(g)}><Pencil size={16} /></button>}
                        {isAdmin && g.id !== '_other' && <button type="button" className="ch-icon-btn glass danger" aria-label="Sohani o‘chirish" title="O‘chirish" onClick={() => removeSoha(g)}><Trash2 size={16} /></button>}
                      </div>
                    </div>
                    <div className="ch-card-body">
                      <h3 className="ch-h"><button type="button" onClick={() => onOpenSoha(g.id)} style={{ all: 'unset', cursor: 'pointer' }}>{g.name}</button></h3>
                      <div className="ch-meta"><span><BookOpen size={13} /> {total} ta mavzu</span><span><ListChecks size={13} /> {sumTests(g)} ta test</span></div>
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
              if (isMobile) {
                return (
                  <MobileCourseCard key={c.id}
                    bannerUrl={bannerFor(p.accent, p.title, index)} title={p.title} levelLabel={lvl.label}
                    statusTag={p.status === 'pending' ? 'Tekshirilmoqda' : p.status === 'private' ? 'Maxfiy' : null}
                    meta={[{ emoji: '📚', text: `${st.lessons || 0} ta dars` }, { emoji: '📝', text: `${st.quizzes || 0} ta test` }, { emoji: '🗣️', text: LANG_LONG[p.language] || LANG_LONG.uz }]}
                    percentDone={pr} progressText={`${done[p.id] || 0} / ${total} dars o‘zlashtirildi (${pr}%)`} authorId={p.author_id}
                    ctaLabel={enrolled ? (pr === 100 ? 'Qayta ko‘rish' : 'Davom etish') : 'Boshlash'}
                    onOpen={() => onOpen(p.id)} onStart={() => onStart(p.id)} onShare={() => shareProgram(p)}
                    menuItems={[
                      { label: 'Ko‘rish', icon: Eye, onClick: () => onOpen(p.id) },
                      { label: 'Statistika', icon: BarChart3, onClick: () => setModal({ type: 'course', id: p.id }) },
                      { label: 'Ulashish', icon: Link2, onClick: () => shareProgram(p) },
                      ...(manage ? [{ label: 'Tahrirlash', icon: Pencil, onClick: () => onEdit(p.id) }, { label: 'O‘chirish', icon: Trash2, danger: true, onClick: () => removeProgram(p) }] : []),
                    ]} />
                );
              }
              return (
                <article key={c.id} className="ch-card" style={{ cursor: 'pointer' }} onClick={openOnCardClick(() => onOpen(p.id))}>
                  <div className="ch-banner" style={{ backgroundImage: `url("${bannerFor(p.accent, p.title, index)}")`, cursor: 'pointer' }} onClick={() => onOpen(p.id)}>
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
                    <div className="ch-meta"><span>{lvl.label}</span><span><BookOpen size={13} /> {st.lessons || 0} dars</span>{(st.quizzes || 0) > 0 && <span><ListChecks size={13} /> {st.quizzes} test</span>}</div>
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
          {shown.length > limit && <div ref={sentinelRef} className="ch-more" aria-hidden="true" />}
        </>
      )}
      {renderModal()}
    </CpRoot>
  );
}
