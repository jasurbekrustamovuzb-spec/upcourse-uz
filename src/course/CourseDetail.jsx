import { useState } from 'react';
import { ArrowLeft, Award, BookOpen, CheckCircle2, ClipboardCheck, Clock3, Languages, ListChecks, Loader2, Pencil, Share2, ShieldCheck, Trash2, Users } from 'lucide-react';
import { AuthorLine, buildShareUrl, shareItem } from '../App.jsx';
import { bannerWideFor } from './banners.js';
import './home.css';
import { supabase } from '../supabaseClient.js';
import { LANGUAGES, LEVELS, enroll, formatMinutes, sortItems, toList } from './cp-data.js';
import { CpRoot } from './ui.jsx';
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

  const manage = isOwner || isAdmin;
  const lessonCount = items.filter((i) => i.kind === 'lesson').length;
  const quizCount = items.filter((i) => i.kind === 'quiz').length;
  return (
    <CpRoot>
      <button type="button" className="ch-pill" onClick={onBack} style={{ marginBottom: 12 }}><ArrowLeft size={15} /> Orqaga</button>
      <header className="sp-head">
        <div className="ch-banner" style={{ backgroundImage: `url("${bannerWideFor(program.accent, program.title)}")` }} />
        <div className="shade" />
        <div className="ch-banner-tools">
          <button type="button" className="ch-icon-btn glass" aria-label="Kursni ulashish" title="Ulashish" onClick={() => shareItem(buildShareUrl({ kurs: program.id }), program.title, program.subtitle || program.title)}><Share2 size={16} /></button>
          {manage && <button type="button" className="ch-icon-btn glass" aria-label="Kursni tahrirlash" title="Tahrirlash" onClick={onEdit}><Pencil size={16} /></button>}
          {manage && <button type="button" className="ch-icon-btn glass danger" aria-label="Kursni o‘chirish" title="O‘chirish" disabled={busy} onClick={remove}><Trash2 size={16} /></button>}
        </div>
        <div className="sp-title">
          <div className="sp-chips">
            {category && <span>{category}</span>}
            <span>{level.label}</span>
            <span><Clock3 size={13} /> {formatMinutes(summary.minutes)}</span>
            {program.status !== 'approved' && <span>{program.status === 'pending' ? 'Tekshirilmoqda' : 'Maxfiy'}</span>}
          </div>
          <h1 className="ch-h">{program.title}</h1>
        </div>
      </header>

      <div className="sp-grid">
        <div className="sp-col">
          <section className="sp-card" aria-labelledby="cd-about">
            <h3 id="cd-about" className="ch-h">Kurs haqida</h3>
            {(program.description || program.subtitle) && <p>{program.description || program.subtitle}</p>}
            <div className="ch-meta">
              <span><BookOpen size={13} /> {lessonCount} dars</span>
              {quizCount > 0 && <span><ListChecks size={13} /> {quizCount} test</span>}
              {hasExam && <span><ClipboardCheck size={13} /> Yakuniy imtihon</span>}
              <span><Languages size={13} /> {LANGUAGES[program.language] || program.language}</span>
            </div>
            {program.author_id && <div className="sp-owner"><AuthorLine authorId={program.author_id} className="text-sm" /></div>}
          </section>
          {outcomes.length > 0 && (
            <section className="sp-card"><h3 className="ch-h">Nimani o‘rganasiz</h3>
              <div className="sp-topics">{outcomes.map((o, i) => <div className="sp-info" key={i}><CheckCircle2 size={18} /><span>{o}</span></div>)}</div>
            </section>
          )}
          <section className="sp-card"><h3 className="ch-h">Kurs rejasi</h3>
            {tree.length ? <Syllabus modules={tree} progress={progress} openAll={tree.length <= 3} /> : <div className="cp-soft">Bu kursga hali dars qo‘shilmagan.</div>}
          </section>
          {(requirements.length > 0 || program.audience) && (
            <section className="sp-card"><h3 className="ch-h">Kimlar uchun va talablar</h3>
              {program.audience && <p><b>Kursga mos o‘quvchi: </b>{program.audience}</p>}
              {requirements.length > 0 && <div><b>Boshlashdan oldin:</b><ul style={{ margin: '6px 0 0', paddingLeft: 20, lineHeight: 1.6 }}>{requirements.map((r, i) => <li key={i}>{r}</li>)}</ul></div>}
            </section>
          )}
        </div>

        <aside className="sp-aside">
          <div className="sp-card">
            {enrolled ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Sizning natijangiz</span><span>{summary.percent}%</span></div>
                <div className="ch-bar2"><i style={{ width: `${summary.percent}%` }} /></div>
                <small className="cp-soft">{summary.done} / {summary.total} qism tugagan{summary.minutesLeft > 0 ? ` · taxminan ${formatMinutes(summary.minutesLeft)} qoldi` : ''}</small>
                {summary.avgScore != null && <small className="cp-soft">Testlar o‘rtacha bali: <b>{summary.avgScore}%</b></small>}
              </>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Users size={18} /> <span className="cp-soft">Kurs bepul. Boshlaganingizdan so‘ng natijangiz saqlanadi.</span></div>
            )}
            <button type="button" className="ch-go" onClick={start} disabled={busy || items.length === 0}>
              {busy ? 'Kuting…' : summary.allDone ? 'Qayta ko‘rish' : enrolled ? 'Davom etish' : 'Kursni boshlash'}
            </button>
            {message && <div className="cp-error" role="alert">{message}</div>}
            <div className="sp-rows">
              <div><span>Darslar</span><b>{summary.lessons}</b></div>
              <div><span>Testlar</span><b>{quizCount}</b></div>
              <div><span>Yakuniy imtihon</span><b>{hasExam ? 'Bor' : 'Yo‘q'}</b></div>
              <div><span>O‘tish bali</span><b>{program.pass_score}%</b></div>
            </div>
            {program.certificate_enabled && (
              <div className="sp-info"><Award size={18} /><span>Sertifikat uchun barcha darslarni tugating{hasExam ? ' va yakuniy imtihondan' : ''} <b>{program.pass_score}%</b> dan yuqori ball bilan o‘ting.</span></div>
            )}
          </div>
          {manage && (
            <div className="sp-card">
              <strong style={{ display: 'flex', gap: 8, alignItems: 'center' }}><ShieldCheck size={17} /> Boshqaruv</strong>
              <button type="button" className="ch-pill" onClick={onEdit}><Pencil size={14} /> Kursni tahrirlash</button>
              {isAdmin && program.status !== 'approved' && <button type="button" className="ch-pill main" disabled={busy} onClick={() => setStatus('approved')}><ClipboardCheck size={14} /> Tasdiqlash</button>}
              {isAdmin && program.status === 'approved' && <button type="button" className="ch-pill" disabled={busy} onClick={() => setStatus('pending')}>Tasdiqni qaytarish</button>}
              <button type="button" className="ch-pill" style={{ color: '#A8574E' }} disabled={busy} onClick={remove}><Trash2 size={14} /> O‘chirish</button>
            </div>
          )}
        </aside>
      </div>
    </CpRoot>
  );
}
