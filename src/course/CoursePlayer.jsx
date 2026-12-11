import { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, ListTree, Loader2, RotateCcw, Share2, X } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { buildShareUrl, getQuestionCount, shareItem } from '../App.jsx';
import { recordScore, sortItems, trackItem, formatMinutes } from './cp-data.js';
import { CpRoot, ProgressBar } from './ui.jsx';
import { CertificateActions, CertificateSheet } from './Certificate.jsx';

const LessonBody = lazy(() => import('../DeferredCourseContent.jsx').then((m) => ({ default: m.CourseBody })));
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/* ---------------------------------------------------------------- dars */
function LessonStage({ item, done, onComplete }) {
  const [lesson, setLesson] = useState(null);
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(0);
  const pending = useRef(0);
  const need = Math.max(20, Math.round(item.duration_min * 60 * 0.4)); // dars davomiyligining kamida 40% i (min. 20 soniya)

  useEffect(() => {
    let cancelled = false;
    setLesson(null); setError(''); setSeconds(0); pending.current = 0;
    supabase.from('courses').select('id,title,content,video_url').eq('id', item.course_id).maybeSingle().then(({ data, error: err }) => {
      if (cancelled) return;
      if (err || !data) setError('Dars matni yuklanmadi. Qayta urinib ko‘ring.'); else setLesson(data);
    });
    return () => { cancelled = true; };
  }, [item.id, item.course_id]);

  // Sahifa ochiq turgan vaqtni sanaymiz (tab yashirin bo'lsa — sanalmaydi) va har 30 soniyada saqlaymiz
  useEffect(() => {
    const tick = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setSeconds((s) => s + 1); pending.current += 1;
      if (pending.current >= 30) { const add = pending.current; pending.current = 0; trackItem(item.id, add, false).catch(() => {}); }
    }, 1000);
    return () => { clearInterval(tick); if (pending.current > 0) trackItem(item.id, pending.current, false).catch(() => {}); };
  }, [item.id]);

  const ready = done || seconds >= need;
  return (
    <>
      {error && <div className="cp-error" role="alert">{error}</div>}
      {!lesson && !error && <div className="cp-empty" aria-busy="true"><Loader2 className="animate-spin" style={{ margin: '0 auto' }} /></div>}
      {lesson && <Suspense fallback={<Loader2 className="animate-spin" />}><LessonBody content={lesson.video_url && !String(lesson.content || '').includes('{{video}}') ? `{{video}}\n${lesson.content || ''}` : lesson.content} videoUrl={lesson.video_url} /></Suspense>}
      <div className="cp-stage-foot">
        <div className="cp-timer" aria-live="polite">
          {done ? <><CheckCircle2 size={18} style={{ color: 'var(--cp-ok)' }} /> Bu dars tugatilgan</> : ready ? 'Tugatilgan deb belgilashingiz mumkin' : `Darsni o‘rganing — yana ${Math.max(0, need - seconds)} soniyadan so‘ng tugatish mumkin`}
        </div>
        <button type="button" className="cp-btn primary" disabled={!ready} onClick={() => onComplete(Math.min(seconds, 120))}>
          {done ? 'Keyingisiga o‘tish' : 'Tugatdim, keyingisi'} <ArrowRight size={16} />
        </button>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- test / imtihon */
function QuizStage({ item, program, progress, onScored, onNext }) {
  const [questions, setQuestions] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const exam = item.kind === 'exam';

  const load = useCallback(() => {
    setQuestions(null); setAnswers({}); setResult(null); setError('');
    supabase.from('tests').select('id,questions').eq('id', item.test_id).maybeSingle().then(({ data, error: err }) => {
      if (err || !data || !Array.isArray(data.questions)) { setError('Test yuklanmadi.'); return; }
      setQuestions(data.questions);
    });
  }, [item.test_id]);
  useEffect(load, [load]);

  const total = useMemo(() => (questions ? getQuestionCount(questions) : 0), [questions]);
  const answered = questions ? questions.reduce((sum, q) => {
    if (q.type === 'matching' && Array.isArray(q.pairs)) {
      return sum + q.pairs.filter((pair) => answers[q.id]?.[pair.id] !== undefined).length;
    }
    const value = answers[q.id];
    return sum + (value !== undefined && String(value).trim() !== '' ? 1 : 0);
  }, 0) : 0;

  async function submit() {
    setBusy(true); setError('');
    try {
      const res = await recordScore(item.id, answers);
      setResult({ score: res.score, passed: res.passed, passScore: res.pass_score });
      onScored();
    } catch (e) { setError(e?.message || 'Natija saqlanmadi'); } finally { setBusy(false); }
  }

  if (error && !questions) return <div className="cp-error" role="alert">{error} <button type="button" className="cp-btn sm" onClick={load}>Qayta urinish</button></div>;
  if (!questions) return <div className="cp-empty" aria-busy="true"><Loader2 className="animate-spin" style={{ margin: '0 auto' }} /></div>;
  if (!questions.length) return <div className="cp-error">Bu testda qo‘llab-quvvatlanadigan savol yo‘q.</div>;
  const best = progress[item.id]?.best_score;

  return (
    <>
      {!result && (
        <div className="cp-panel" style={{ padding: 14, marginBottom: 14, display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <span>{total} ta savol · o‘tish bali <b>{program.pass_score}%</b>{exam ? ' · yakuniy imtihon' : ''}</span>
          <span className="cp-soft">{typeof best === 'number' ? `Eng yaxshi natijangiz: ${best}% (${progress[item.id].attempts} urinish)` : 'Hali urinmagansiz'}</span>
        </div>
      )}
      {result && (
        <div className={`cp-result ${result.passed ? 'pass' : 'fail'}`} role="status">
          <b>{result.score}%</b>
          <strong>{result.passed ? 'Topshirildi' : `O‘tmadingiz — kerakli ball ${result.passScore}%`}</strong>
          <p className="cp-soft" style={{ margin: '6px 0 0' }}>{result.passed ? 'Natijangiz saqlandi.' : 'Pastdagi tushuntirishlarni ko‘rib chiqing va qayta urinib ko‘ring.'}</p>
        </div>
      )}
      {questions.map((q, qi) => {
        const a = answers[q.id];
        return (
          <div className="cp-q" key={q.id}>
            <h4><span className="cp-soft">{qi + 1}. </span>{q.text}</h4>
            {q.type === 'matching' && Array.isArray(q.pairs) ? (
              <div style={{ display: 'grid', gap: 9, marginTop: 12 }}>
                {q.pairs.map((pair, pi) => {
                  const selected = a?.[pair.id];
                  return (
                    <label key={pair.id || pi} style={{ display: 'grid', gap: 7, padding: 10, border: '1px solid var(--cp-rule)', borderRadius: 10 }}>
                      <span>{pair.text || `Juft ${pi + 1}`}</span>
                      <select className="cp-input" value={selected ?? ''} disabled={!!result} onChange={(e) => {
                        const value = e.target.value;
                        setAnswers((previous) => {
                          const nextAnswer = { ...(previous[q.id] || {}) };
                          if (value === '') delete nextAnswer[pair.id]; else nextAnswer[pair.id] = Number(value);
                          return { ...previous, [q.id]: nextAnswer };
                        });
                      }}>
                        <option value="">Mos javobni tanlang</option>
                        {(q.options || []).map((option, oi) => <option key={oi} value={oi}>{option}</option>)}
                      </select>
                      {result && selected !== pair.correct && <small className="cp-soft">To‘g‘ri javob: {q.options?.[pair.correct] || '—'}</small>}
                    </label>
                  );
                })}
              </div>
            ) : q.type === 'open' ? (
              <input className="cp-input" value={a || ''} disabled={!!result} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} placeholder="Javobingizni yozing" aria-label={`${qi + 1}-savol javobi`} />
            ) : (
              (q.options || []).map((opt, oi) => {
                const state = result ? (oi === q.correct ? 'right' : a === oi ? 'wrong' : '') : '';
                return (
                  <button key={oi} type="button" className={`cp-opt ${state}`} aria-pressed={a === oi} disabled={!!result} onClick={() => setAnswers({ ...answers, [q.id]: oi })}>
                    <span className="k">{LETTERS[oi] || oi + 1}</span><span>{opt}</span>
                  </button>
                );
              })
            )}
            {result && q.type === 'open' && <p style={{ margin: '8px 0 0', fontSize: 14 }}>To‘g‘ri javob: <b>{(q.answers || []).join(', ')}</b></p>}
          </div>
        );
      })}
      {error && <div className="cp-error" role="alert">{error}</div>}
      <div className="cp-stage-foot">
        {result ? (
          <>
            <button type="button" className="cp-btn" onClick={load}><RotateCcw size={16} /> Qayta ishlash</button>
            <button type="button" className="cp-btn primary" onClick={onNext}>Davom etish <ArrowRight size={16} /></button>
          </>
        ) : (
          <>
            <span className="cp-soft">{answered}/{total} javob berildi</span>
            <button type="button" className="cp-btn primary" disabled={busy || answered === 0} onClick={() => { if (answered < total && !window.confirm('Hamma savolga javob berilmadi. Baribir topshirasizmi?')) return; submit(); }}>
              {busy ? 'Tekshirilmoqda…' : exam ? 'Imtihonni topshirish' : 'Javoblarni tekshirish'}
            </button>
          </>
        )}
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- sertifikat */
function CertificateStage({ program, session, profile, summary }) {
  const [cert, setCert] = useState(null);
  const [name, setName] = useState([profile?.firstName, profile?.lastName].filter(Boolean).join(' '));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const userId = session?.user?.id;

  useEffect(() => {
    supabase.from('course_certificates').select('*').eq('user_id', userId).eq('program_id', program.id).maybeSingle().then(({ data }) => { if (data) setCert(data); });
  }, [userId, program.id]);

  async function issue() {
    setBusy(true); setError('');
    const { data, error: err } = await supabase.rpc('course_issue_certificate', { p_program: program.id, p_full_name: name });
    setBusy(false);
    if (err) setError(err.message); else setCert(data);
  }

  if (cert) {
    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <CertificateSheet cert={cert} />
        <CertificateActions cert={cert} />
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gap: 14, maxWidth: 520 }}>
      <div className="cp-result pass"><Award size={34} style={{ margin: '0 auto' }} /><strong>Tabriklaymiz! Kursni tugatdingiz.</strong><p className="cp-soft" style={{ margin: '6px 0 0' }}>O‘rtacha natija: {summary.avgScore ?? 100}%</p></div>
      <label className="cp-field"><span>Sertifikatda ko‘rinadigan ism-familiya</span>
        <input className="cp-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Masalan: Aziza Karimova" />
        <small className="cp-soft">Sertifikat bir marta beriladi, keyin ismni o‘zgartirib bo‘lmaydi.</small>
      </label>
      {error && <div className="cp-error" role="alert">{error}</div>}
      <button type="button" className="cp-btn primary" disabled={busy || name.trim().length < 3} onClick={issue}>{busy ? 'Tayyorlanmoqda…' : 'Sertifikatni olish'}</button>
    </div>
  );
}

/* ---------------------------------------------------------------- asosiy oyna */
export default function CoursePlayer({ data, session, profile, startItemId, onExit }) {
  const { program, modules, items, progress, summary, reload } = data;
  const tree = useMemo(() => sortItems(modules, items), [modules, items]);
  const flat = useMemo(() => tree.flatMap((m) => m.items), [tree]);
  const [activeId, setActiveId] = useState(startItemId || summary.next?.id || flat[0]?.id || null);
  const [certMode, setCertMode] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const topRef = useRef(null);

  // Imtihon hamma darslar tugamaguncha qulflangan
  const locked = useMemo(() => {
    const ids = new Set();
    if (!summary.lessonsComplete) items.filter((i) => i.kind === 'exam').forEach((i) => ids.add(i.id));
    return ids;
  }, [items, summary.lessonsComplete]);

  const active = flat.find((i) => i.id === activeId) || null;
  const index = flat.findIndex((i) => i.id === activeId);
  const go = (item) => {
    if (!item) return;
    if (locked.has(item.id)) { window.alert('Yakuniy imtihon uchun avval barcha darslarni tugatish kerak.'); return; }
    setCertMode(false); setActiveId(item.id); setDrawer(false);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const goNext = () => {
    const next = flat[index + 1];
    if (next) go(next); else if (summary.allDone || program.certificate_enabled) { setCertMode(true); }
  };
  const completeLesson = async (seconds) => {
    if (!progress[active.id]?.completed) {
      try { await trackItem(active.id, seconds, true); await reload(true); } catch (e) { window.alert(e?.message || 'Saqlanmadi'); return; }
    }
    goNext();
  };
  const certReady = program.certificate_enabled && summary.allDone;
  const activeModule = tree.find((m) => m.items.some((i) => i.id === activeId))?.id;
  const sidebar = (
    <nav className="lx-modules" aria-label="Kurs rejasi">
      {tree.map((m, n) => {
        const done = m.items.filter((i) => progress[i.id]?.completed).length;
        const minutes = m.items.reduce((sum, i) => sum + (i.duration_min || 0), 0);
        const on = m.id === activeModule;
        return (
          <div key={m.id} className={`lx-mod${on ? ' on' : ''}`}>
            <button type="button" className="lx-mod-head" aria-expanded={on} onClick={() => go(m.items.find((i) => !progress[i.id]?.completed) || m.items[0])}>
              <small>{n + 1}-modul</small>
              <strong>{m.title}</strong>
              <small>{done}/{m.items.length} tugagan, {formatMinutes(minutes)}</small>
            </button>
            {on && m.items.map((i) => (
              <button key={i.id} type="button" className="lx-item" aria-current={i.id === activeId ? 'true' : undefined} onClick={() => go(i)}>
                {progress[i.id]?.completed ? <CheckCircle2 size={16} /> : <span className="dot" />}<span>{i.title}</span>
              </button>
            ))}
          </div>
        );
      })}
    </nav>
  );
  const shareCourse = () => shareItem(buildShareUrl({ kurs: program.id }), program.title, program.title);
  const aside = (
    <aside className="lx-aside">
      <div className="lx-card">
        <div className="lx-row"><strong>Sizning natijangiz</strong><strong>{summary.percent}%</strong></div>
        <ProgressBar value={summary.percent} label="Kurs progressi" />
        {summary.next && <button type="button" className="lx-go" onClick={() => go(summary.next)}>Davom etish</button>}
      </div>
      {program.certificate_enabled && (
        <div className="lx-card">
          <div className="lx-cert"><Award size={40} /><b>Sertifikat</b></div>
          <button type="button" className="cp-btn" disabled={!certReady} onClick={() => setCertMode(true)}>{certReady ? 'Sertifikatni olish' : 'Kursni tugatganda ochiladi'}</button>
        </div>
      )}
      <button type="button" className="cp-btn" onClick={shareCourse}><Share2 size={16} /> Ulashish</button>
    </aside>
  );

  return (
    <CpRoot className="lx">
      <div ref={topRef} style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <button type="button" className="cp-btn sm" onClick={onExit}><ArrowLeft size={15} /> Kurs sahifasi</button>
        <button type="button" className="cp-btn sm cp-mobile-only" onClick={() => setDrawer(true)}><ListTree size={15} /> Reja · {summary.percent}%</button>
      </div>
      <h1 className="lx-title">{program.title}</h1>
      <div className="cp-player">
        <div className="cp-desktop-only">{sidebar}</div>
        {drawer && (
          <div className="cp-mobile-only" role="dialog" aria-modal="true" aria-label="Kurs rejasi" style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(0,0,0,.5)' }} onClick={() => setDrawer(false)}>
            <div style={{ position: 'absolute', inset: '0 0 0 auto', width: 'min(92vw, 380px)', overflowY: 'auto', background: 'var(--cp-bg)' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 8 }}><button type="button" className="cp-btn sm" onClick={() => setDrawer(false)} aria-label="Yopish"><X size={15} /></button></div>
              {sidebar}
            </div>
          </div>
        )}
        <main className="cp-stage" key={certMode ? 'cert' : activeId}>
          {certMode ? (
            <><span className="cp-tag ok">Kurs tugadi</span><h2 className="cp-display">Sertifikat</h2>
              {certReady ? <CertificateStage program={program} session={session} profile={profile} summary={summary} /> : <div className="cp-error">Sertifikat uchun hamma qismlarni tugating.</div>}</>
          ) : active ? (
            <>
              <span className="cp-tag">{active.kind === 'lesson' ? 'Dars' : active.kind === 'exam' ? 'Yakuniy imtihon' : 'Test'} · {index + 1}/{flat.length}</span>
              <h2 className="cp-display">{active.title}</h2>
              {active.kind === 'lesson'
                ? <LessonStage item={active} done={!!progress[active.id]?.completed} onComplete={completeLesson} />
                : <QuizStage item={active} program={program} progress={progress} onScored={() => reload(true)} onNext={goNext} />}
              {index > 0 && (
                <div className="cp-stage-foot" style={{ justifyContent: 'flex-start' }}>
                  <button type="button" className="cp-btn sm" onClick={() => go(flat[index - 1])}><ArrowLeft size={14} /> Oldingi qism</button>
                </div>
              )}
            </>
          ) : <div className="cp-empty">Kursda hali qism yo‘q.</div>}
        </main>
        {aside}
      </div>
    </CpRoot>
  );
}
