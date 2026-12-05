import { useEffect, useState } from 'react';
import { Award, BookOpenCheck, Clock3, GraduationCap, Target } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { formatDate, formatMinutes, monogram, percent } from './cp-data.js';
import { CpRoot, ProgressBar, accentGradient } from './ui.jsx';
import { CertificateSheet, CertificateActions } from './Certificate.jsx';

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
  return (
    <CpRoot>
      <section aria-labelledby="cp-learning" style={{ display: 'grid', gap: 14, marginBottom: 22 }}>
        <h3 id="cp-learning" className="cp-display" style={{ margin: 0, fontSize: 22 }}>Mening o‘qishim</h3>
        <div className="cp-stats">
          <div className="cp-stat"><BookOpenCheck size={18} /><b>{data.lessonsDone}</b><small>tugatilgan qism</small></div>
          <div className="cp-stat"><Clock3 size={18} /><b>{formatMinutes(data.minutes)}</b><small>o‘qishga sarflangan vaqt</small></div>
          <div className="cp-stat"><Target size={18} /><b>{data.avg == null ? '—' : `${data.avg}%`}</b><small>testlar o‘rtacha bali</small></div>
          <div className="cp-stat"><Award size={18} /><b>{data.certs.length}</b><small>sertifikat · {finished} kurs tugagan</small></div>
        </div>
        {active.length > 0 ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {active.slice(0, 4).map((r) => (
              <button key={r.id} type="button" className="cp-row" onClick={() => requestOpenProgram(r.id)}>
                <span className="sq" style={{ background: accentGradient(r.accent) }}>{monogram(r.title)}</span>
                <span style={{ minWidth: 0, display: 'grid', gap: 6 }}>
                  <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.title}</strong>
                  <ProgressBar value={percent(r.done, r.total)} label={`${r.title} progressi`} />
                </span>
                <span className="cp-mono" style={{ fontSize: 13 }}>{percent(r.done, r.total)}%</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="cp-empty"><GraduationCap size={30} style={{ margin: '0 auto 6px' }} /><p className="cp-soft" style={{ margin: 0 }}>Davom etayotgan kurs yo‘q. Bosh sahifadan kurs tanlang.</p></div>
        )}
        {data.certs.length > 0 && (
          <div style={{ display: 'grid', gap: 10 }}>
            <strong>Sertifikatlarim</strong>
            {data.certs.map((c) => (
              <div key={c.code} className="cp-panel" style={{ padding: 12, display: 'grid', gap: 10 }}>
                <button type="button" className="cp-row" style={{ border: 0, padding: 0, background: 'none' }} onClick={() => setOpenCert(openCert === c.code ? null : c.code)} aria-expanded={openCert === c.code}>
                  <span className="sq" style={{ background: 'var(--cp-gold)' }}><Award size={22} /></span>
                  <span style={{ minWidth: 0 }}><strong style={{ display: 'block', overflowWrap: 'anywhere' }}>{c.program_title}</strong><small className="cp-soft">{formatDate(c.issued_at)} · {c.score}% · {c.code}</small></span>
                  <span />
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
