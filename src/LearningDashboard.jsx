import { useEffect, useState } from 'react';
import { Award, BookOpenCheck, ChevronRight, Clock3, GraduationCap, Target } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { formatDate, formatMinutes, monogram, percent } from './cp-data.js';
import { CpRoot } from './ui.jsx';
import { CertificateSheet, CertificateActions } from './Certificate.jsx';
import './home.css';

export const OPEN_PROGRAM_KEY = 'upcourse_open_program';
export function requestOpenProgram(id) {
  try { sessionStorage.setItem(OPEN_PROGRAM_KEY, id); } catch { /* ixtiyoriy */ }
  window.dispatchEvent(new CustomEvent('upcourse:open-program', { detail: id }));
}

/* Profil uchun: o'quv statistikasi, davom etayotgan kurslar va sertifikatlar */
export default function LearningDashboard({ session }) {
  const userId = session?.user?.id;
  const [data, setData] = useState(null);
  const [openCert, setOpenCert] = useState(null);

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    (async () => {
      const [enr, prog, certs, items] = await Promise.all([
        supabase.from('course_enrollments').select('program_id,last_seen_at').eq('user_id', userId),
        supabase.from('course_item_progress').select('program_id,item_id,completed,best_score,watched_seconds').eq('user_id', userId),
        supabase.from('course_certificates').select('*').eq('user_id', userId).order('issued_at', { ascending: false }),
        supabase.from('course_items').select('id,program_id'),
      ]);
      const ids = (enr.data || []).map((e) => e.program_id);
      const programs = ids.length ? (await supabase.from('course_programs').select('id,title,accent').in('id', ids)).data || [] : [];
      if (cancelled) return;
      const totals = {}; (items.data || []).forEach((i) => { totals[i.program_id] = (totals[i.program_id] || 0) + 1; });
      const doneBy = {}; (prog.data || []).forEach((p) => { if (p.completed) doneBy[p.program_id] = (doneBy[p.program_id] || 0) + 1; });
      const scores = (prog.data || []).map((p) => p.best_score).filter((v) => typeof v === 'number');
      const rows = (enr.data || []).map((e) => {
        const program = programs.find((p) => p.id === e.program_id);
        return program ? { ...program, last: e.last_seen_at, done: doneBy[e.program_id] || 0, total: totals[e.program_id] || 0 } : null;
      }).filter(Boolean).sort((a, b) => new Date(b.last) - new Date(a.last));
      setData({
        rows, certs: certs.data || [],
        lessonsDone: (prog.data || []).filter((p) => p.completed).length,
        avg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
        minutes: Math.round((prog.data || []).reduce((s, p) => s + (p.watched_seconds || 0), 0) / 60),
      });
    })().catch(() => { if (!cancelled) setData({ rows: [], certs: [], lessonsDone: 0, avg: null, minutes: 0 }); });
    return () => { cancelled = true; };
  }, [userId]);

  if (!userId || !data) return null;
  const active = data.rows.filter((r) => percent(r.done, r.total) < 100);
  const finished = data.rows.length - active.length;
  const MILESTONES = [1, 5, 10, 25, 50, 100, 250, 500];
  const nextGoal = MILESTONES.find((m) => m > data.lessonsDone) || data.lessonsDone + 100;
  const prevGoal = [...MILESTONES].reverse().find((m) => m <= data.lessonsDone) || 0;
  const goalPct = Math.max(4, Math.round(((data.lessonsDone - prevGoal) / (nextGoal - prevGoal)) * 100));
  const goalTitle = data.lessonsDone === 0
    ? 'Birinchi qadamni bugun qo‘ying'
    : active.length > 0
      ? `${data.lessonsDone} ta qism tugatildi — davom eting`
      : `${data.lessonsDone} ta qism tugatildi — yangi kurs tanlang`;
  const goalSub = data.lessonsDone === 0
    ? 'Bitta qism yoki test ham yetarli: boshlash eng qiyin qadam.'
    : `Keyingi maqsad: ${nextGoal} ta qism. Yana ${nextGoal - data.lessonsDone} ta qoldi.`;
  return (
    <CpRoot>
      <section aria-labelledby="cp-learning" style={{ display: 'grid', gap: 14, marginBottom: 22 }}>
        <h3 id="cp-learning" className="ch-h lp-title">Mening o‘qishim</h3>
        <div className="lp-goal">
          <div className="lp-goal-text">
            <strong>{goalTitle}</strong>
            <span>{goalSub}</span>
            <span className="lp-goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={nextGoal} aria-valuenow={data.lessonsDone} aria-label="Keyingi maqsad progressi"><i style={{ width: `${goalPct}%` }} /></span>
          </div>
          {active[0] && <button type="button" className="lp-goal-btn" onClick={() => requestOpenProgram(active[0].id)}>Davom etish</button>}
        </div>
        <div className="lp-stats">
          <div className="lp-stat"><span className="lp-ic"><BookOpenCheck size={20} /></span><span><b>{data.lessonsDone}</b><small>tugatilgan qism</small></span></div>
          <div className="lp-stat"><span className="lp-ic"><Clock3 size={20} /></span><span><b>{formatMinutes(data.minutes)}</b><small>o‘qishga sarflangan vaqt</small></span></div>
          <div className="lp-stat"><span className="lp-ic"><Target size={20} /></span><span><b>{data.avg == null ? '—' : `${data.avg}%`}</b><small>testlar o‘rtacha bali</small></span></div>
          <div className="lp-stat"><span className="lp-ic"><Award size={20} /></span><span><b>{data.certs.length}</b><small>sertifikat · {finished} kurs tugagan</small></span></div>
        </div>
        {active.length > 0 ? (
          <div className="lp-list">
            {active.slice(0, 4).map((r, i) => (
              <button key={r.id} type="button" className="lp-row" onClick={() => requestOpenProgram(r.id)}>
                <span className="sq">{monogram(r.title)}</span>
                <span className="t">
                  <strong>{r.title}</strong>
                  <span className="lp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(r.done, r.total)} aria-label={`${r.title} progressi`}><i style={{ width: `${percent(r.done, r.total)}%` }} /></span>
                </span>
                <span className="pct">{percent(r.done, r.total)}%</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="ch-empty" style={{ padding: '22px 16px' }}><GraduationCap size={28} style={{ margin: '0 auto 6px' }} /><p className="cp-soft" style={{ margin: 0 }}>Davom etayotgan kurs yo‘q. Bosh sahifadan kurs tanlang.</p></div>
        )}
        {data.certs.length > 0 && (
          <div className="lp-list">
            <span className="lp-sub">Sertifikatlarim</span>
            {data.certs.map((c) => (
              <div key={c.code} className="lp-cert">
                <button type="button" className="lp-row" onClick={() => setOpenCert(openCert === c.code ? null : c.code)} aria-expanded={openCert === c.code}>
                  <span className="sq"><Award size={22} /></span>
                  <span className="t"><strong style={{ whiteSpace: 'normal' }}>{c.program_title}</strong><small>{formatDate(c.issued_at)} · {c.score}% · {c.code}</small></span>
                  <ChevronRight size={18} style={{ transform: openCert === c.code ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }} aria-hidden="true" />
                </button>
                {openCert === c.code && <><CertificateSheet cert={c} /><CertificateActions cert={c} /></>}
              </div>
            ))}
          </div>
        )}
      </section>
    </CpRoot>
  );
}
