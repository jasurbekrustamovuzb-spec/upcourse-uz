import { useState } from 'react';
import { ArrowLeft, Award, BarChart3, CheckCircle2, ClipboardCheck, Clock3, Languages, Loader2, Pencil, ShieldCheck, Trash2, Users } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { LANGUAGES, LEVELS, enroll, formatMinutes, sortItems, toList } from './cp-data.js';
import { CpRoot, Pips, ProgressBar, accentGradient } from './ui.jsx';
import Syllabus from './Syllabus.jsx';

export default function CourseDetail({ data, session, isAdmin, categories, onBack, onStart, onEdit, onChanged, onRequireAccount }) {
  const { program, modules, items, progress, enrolled, summary, loading, error, reload } = data;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (loading && !program) return <CpRoot><div className="cp-empty" aria-busy="true"><Loader2 className="animate-spin" style={{ margin: '0 auto' }} /></div></CpRoot>;
  if (error || !program) {
    return (
      <CpRoot>
        <button type="button" className="cp-btn sm" onClick={onBack}><ArrowLeft size={15} /> Orqaga</button>
        <div className="cp-error" role="alert" style={{ marginTop: 12 }}>{error || 'Kurs topilmadi'}</div>
      </CpRoot>
    );
  }

  const userId = session?.user?.id;
  const isOwner = !!userId && program.author_id === userId;
  const tree = sortItems(modules, items);
  const level = LEVELS[program.level] || LEVELS.beginner;
  const category = categories.find((c) => c.id === program.category_id)?.name;
  const outcomes = toList(program.outcomes);
  const requirements = toList(program.requirements);
  const hasExam = items.some((i) => i.kind === 'exam');

  async function start() {
    if (!userId) { onRequireAccount?.(); return; }
    setBusy(true); setMessage('');
    try {
      if (!enrolled) await enroll(program.id);
      await reload(true);
      onStart(summary.next || items[0] || null);
    } catch (e) { setMessage(e?.message || 'Kursga yozilib bo‘lmadi'); } finally { setBusy(false); }
  }

  async function setStatus(status) {
    setBusy(true); setMessage('');
    const { error: err } = await supabase.from('course_programs').update({ status, updated_at: new Date().toISOString() }).eq('id', program.id);
    setBusy(false);
    if (err) setMessage(err.message); else { await reload(true); onChanged?.(); }
  }
  async function remove() {
    if (!window.confirm('Kurs butunlay o‘chiriladi. Davom etasizmi?')) return;
    setBusy(true);
    const { error: err } = await supabase.from('course_programs').delete().eq('id', program.id);
    setBusy(false);
    if (err) setMessage(err.message); else { onChanged?.(); onBack(); }
  }

  return (
    <CpRoot>
      <button type="button" className="cp-btn sm" onClick={onBack} style={{ marginBottom: 12 }}><ArrowLeft size={15} /> Barcha kurslar</button>
      <header className="cp-banner" style={{ background: accentGradient(program.accent) }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {category && <span className="cp-tag" style={{ background: 'rgba(255,255,255,.16)', color: '#fff' }}>{category}</span>}
          {program.status !== 'approved' && <span className="cp-tag warn">{program.status === 'pending' ? 'Tekshirilmoqda' : 'Maxfiy'}</span>}
        </div>
        <h1 className="cp-display">{program.title}</h1>
        {program.subtitle && <p>{program.subtitle}</p>}
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 16, fontSize: 14 }}>
          <span style={{ display: 'inline-flex', gap: 7, alignItems: 'center' }}><Pips level={program.level} /> {level.label}</span>
          <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><Clock3 size={15} /> {formatMinutes(summary.minutes)}</span>
          <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><BarChart3 size={15} /> {modules.length} modul, {items.length} qism</span>
          <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><Languages size={15} /> {LANGUAGES[program.language] || program.language}</span>
        </div>
      </header>

      <div className="cp-detail">
        <div style={{ display: 'grid', gap: 26, minWidth: 0 }}>
          {program.description && (
            <section className="cp-section"><h3 className="cp-display">Kurs haqida</h3><p style={{ margin: 0, lineHeight: 1.7, maxWidth: '68ch', whiteSpace: 'pre-line' }}>{program.description}</p></section>
          )}
          {outcomes.length > 0 && (
            <section className="cp-section"><h3 className="cp-display">Nimani o‘rganasiz</h3>
              <div className="cp-panel cp-outcomes">{outcomes.map((o, i) => <div key={i}><CheckCircle2 size={18} /><span>{o}</span></div>)}</div>
            </section>
          )}
          <section className="cp-section"><h3 className="cp-display">Kurs rejasi (sillabus)</h3>
            {tree.length ? <Syllabus modules={tree} progress={progress} openAll={tree.length <= 3} /> : <div className="cp-empty cp-soft">Bu kursga hali modul qo‘shilmagan.</div>}
          </section>
          {(requirements.length > 0 || program.audience) && (
            <section className="cp-section"><h3 className="cp-display">Kimlar uchun va talablar</h3>
              <div className="cp-panel" style={{ padding: 18, display: 'grid', gap: 10, lineHeight: 1.55 }}>
                {program.audience && <div><strong>Kursga mos o‘quvchi: </strong>{program.audience}</div>}
                {requirements.length > 0 && <div><strong>Boshlashdan oldin:</strong><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{requirements.map((r, i) => <li key={i}>{r}</li>)}</ul></div>}
              </div>
            </section>
          )}
          <section className="cp-section"><h3 className="cp-display">Muallif</h3><div className="cp-panel" style={{ padding: 16 }}><strong>{program.author || 'Muallif ko‘rsatilmagan'}</strong></div></section>
        </div>

        <aside className="cp-aside">
          <div className="cp-panel cp-aside-card">
            {enrolled ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 650 }}><span>Sizning progressingiz</span><span className="cp-mono">{summary.percent}%</span></div>
                <ProgressBar value={summary.percent} />
                <small className="cp-soft">{summary.done} / {summary.total} qism tugagan{summary.minutesLeft > 0 ? ` · taxminan ${formatMinutes(summary.minutesLeft)} qoldi` : ''}</small>
                {summary.avgScore != null && <small className="cp-soft">Testlar bo‘yicha o‘rtacha ball: <b>{summary.avgScore}%</b></small>}
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Users size={18} /> <span className="cp-soft">Kurs bepul. Yozilganingizdan so‘ng progress saqlanadi.</span></div>
            )}
            <button type="button" className="cp-btn primary block" onClick={start} disabled={busy || items.length === 0}>
              {busy ? 'Kuting…' : summary.allDone ? 'Qayta ko‘rish va sertifikat' : enrolled ? 'Davom etish' : 'Kursni boshlash'}
            </button>
            {message && <div className="cp-error" role="alert">{message}</div>}
            <div className="cp-rules">
              <div><span>Darslar</span><b>{summary.lessons}</b></div>
              <div><span>Testlar</span><b>{items.filter((i) => i.kind === 'quiz').length}</b></div>
              <div><span>Yakuniy imtihon</span><b>{hasExam ? 'Bor' : 'Yo‘q'}</b></div>
              <div><span>O‘tish bali</span><b>{program.pass_score}%</b></div>
            </div>
            {program.certificate_enabled && (
              <div style={{ display: 'flex', gap: 10, fontSize: 14, lineHeight: 1.45 }}>
                <Award size={20} style={{ flex: 'none', color: 'var(--cp-gold)' }} />
                <span>Sertifikat uchun: barcha darslarni tugating{hasExam ? ' va yakuniy imtihondan' : ''}{' '}<b>{program.pass_score}%</b> dan yuqori ball bilan o‘ting.</span>
              </div>
            )}
          </div>
          {(isOwner || isAdmin) && (
            <div className="cp-panel cp-aside-card" style={{ marginTop: 12 }}>
              <strong style={{ display: 'flex', gap: 8, alignItems: 'center' }}><ShieldCheck size={17} /> Boshqaruv</strong>
              <button type="button" className="cp-btn sm" onClick={onEdit}><Pencil size={14} /> Kursni tahrirlash</button>
              {isAdmin && program.status !== 'approved' && <button type="button" className="cp-btn sm gold" disabled={busy} onClick={() => setStatus('approved')}><ClipboardCheck size={14} /> Tasdiqlash</button>}
              {isAdmin && program.status === 'approved' && <button type="button" className="cp-btn sm" disabled={busy} onClick={() => setStatus('pending')}>Tasdiqni qaytarish</button>}
              <button type="button" className="cp-btn sm danger" disabled={busy} onClick={remove}><Trash2 size={14} /> O‘chirish</button>
            </div>
          )}
        </aside>
      </div>
    </CpRoot>
  );
}
