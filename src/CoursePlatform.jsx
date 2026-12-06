import { useContext, useEffect, useState } from 'react';
import { Award, CheckCircle2, Search, XCircle } from 'lucide-react';
import { supabase } from './supabaseClient.js';
import { NavContext } from './App.jsx';
import { enroll, formatDate, useCatalog, useProgram } from './course/cp-data.js';
import { CpRoot } from './course/ui.jsx';
import CourseHome from './course/CourseHome.jsx';
import CourseDetail from './course/CourseDetail.jsx';
import CoursePlayer from './course/CoursePlayer.jsx';
import CourseBuilder from './course/CourseBuilder.jsx';
import { OPEN_PROGRAM_KEY } from './course/LearningDashboard.jsx';

/* ?sertifikat=KOD havolasi: sertifikat haqiqiyligini tekshirish kartasi */
function VerifyCertificate({ initialCode, onClose }) {
  const [code, setCode] = useState(initialCode || '');
  const [state, setState] = useState({ status: initialCode ? 'loading' : 'idle', row: null });
  async function check(value = code) {
    if (!value.trim()) return;
    setState({ status: 'loading', row: null });
    const { data, error } = await supabase.rpc('course_verify_certificate', { p_code: value });
    if (error) setState({ status: 'error', row: null });
    else setState(data?.length ? { status: 'ok', row: data[0] } : { status: 'none', row: null });
  }
  useEffect(() => { if (initialCode) check(initialCode); /* eslint-disable-next-line */ }, []);
  return (
    <CpRoot>
      <section className="cp-panel" style={{ padding: 18, marginBottom: 18, display: 'grid', gap: 12 }} aria-labelledby="cp-verify">
        <h3 id="cp-verify" className="cp-display" style={{ margin: 0, fontSize: 22, display: 'flex', gap: 8, alignItems: 'center' }}><Award size={22} /> Sertifikatni tekshirish</h3>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input className="cp-input cp-mono" style={{ flex: '1 1 220px' }} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="UC-XXXX-XXXX-XXXX" aria-label="Sertifikat kodi" />
          <button type="button" className="cp-btn primary" onClick={() => check()}><Search size={16} /> Tekshirish</button>
          <button type="button" className="cp-btn" onClick={onClose}>Yopish</button>
        </div>
        {state.status === 'loading' && <span className="cp-soft">Tekshirilmoqda…</span>}
        {state.status === 'ok' && (
          <div className="cp-result pass" role="status" style={{ textAlign: 'left', margin: 0 }}>
            <strong style={{ display: 'flex', gap: 8, alignItems: 'center' }}><CheckCircle2 size={20} /> Sertifikat haqiqiy</strong>
            <p style={{ margin: '8px 0 0', lineHeight: 1.6 }}><b>{state.row.full_name}</b> — “{state.row.program_title}” kursini {state.row.score}% natija bilan tugatgan. Berilgan sana: {formatDate(state.row.issued_at)}.</p>
          </div>
        )}
        {state.status === 'none' && <div className="cp-error" role="alert" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><XCircle size={18} /> Bunday kodli sertifikat topilmadi. Kodni tekshirib qayta kiriting.</div>}
        {state.status === 'error' && <div className="cp-error" role="alert">Tekshirib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.</div>}
      </section>
    </CpRoot>
  );
}

function ProgramScreen({ programId, session, profile, isAdmin, categories, startItemId, mode, onMode, onBack, onChanged, onRequireAccount, onEdit }) {
  const data = useProgram(programId, session?.user?.id);
  const { pushNav } = useContext(NavContext);
  if (mode === 'player' && data.program) {
    return <CoursePlayer data={data} session={session} profile={profile} startItemId={startItemId} onExit={() => onMode('detail')} />;
  }
  return (
    <CourseDetail data={data} session={session} isAdmin={isAdmin} categories={categories} onBack={onBack}
      onStart={(item) => { onMode('player', item?.id || null); pushNav(() => onMode('detail')); }}
      onEdit={onEdit} onChanged={onChanged} onRequireAccount={onRequireAccount} />
  );
}

/* Kurs platformasining kirish nuqtasi. mode: home | detail | player | builder */
export default function CoursePlatform({ session, profile, categories, isAdmin, onModeChange, onRequireAccount, legacyCourses = [], onOpenLegacy, onOpenTasks, learningTaskComplete }) {
  const userId = session?.user?.id;
  const catalog = useCatalog(userId, legacyCourses);
  const { pushNav } = useContext(NavContext);
  const [view, setView] = useState({ mode: 'home', programId: null, startItemId: null });
  const [verifyCode, setVerifyCode] = useState(() => { try { return new URLSearchParams(window.location.search).get('sertifikat') || ''; } catch { return ''; } });

  const goHome = () => setView({ mode: 'home', programId: null, startItemId: null });
  const open = (id) => { setView({ mode: 'detail', programId: id, startItemId: null }); pushNav(goHome); };

  // Kartadagi "Boshlash": kursga yozib, to'g'ridan-to'g'ri o'quv oynasini ochadi
  const startProgram = async (id) => {
    if (!userId) { onRequireAccount?.(); return; }
    try { if (!catalog.enrollments[id]) await enroll(id); } catch { open(id); return; }
    setView({ mode: 'player', programId: id, startItemId: null });
    pushNav(goHome);
    pushNav(() => setView({ mode: 'detail', programId: id, startItemId: null }));
  };

  useEffect(() => { onModeChange?.(view.mode); }, [view.mode, onModeChange]);
  useEffect(() => () => onModeChange?.('home'), [onModeChange]);

  // Profildan yoki ?kurs=ID havolasidan kelgan so'rov
  useEffect(() => {
    const consume = () => {
      let id = null;
      try { id = sessionStorage.getItem(OPEN_PROGRAM_KEY); sessionStorage.removeItem(OPEN_PROGRAM_KEY); } catch { /* ixtiyoriy */ }
      if (!id) { try { id = new URLSearchParams(window.location.search).get('kurs'); } catch { /* ixtiyoriy */ } }
      if (id) open(id);
    };
    consume();
    window.addEventListener('upcourse:open-program', consume);
    return () => window.removeEventListener('upcourse:open-program', consume);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (view.mode === 'builder') {
    return userId ? (
      <CourseBuilder programId={view.programId} session={session} profile={profile} categories={categories} isAdmin={isAdmin}
        onBack={() => (view.programId ? open(view.programId) : goHome())}
        onSaved={(id) => { catalog.reload(); open(id); }} />
    ) : null;
  }
  if (view.programId) {
    return (
      <ProgramScreen programId={view.programId} session={session} profile={profile} isAdmin={isAdmin} categories={categories}
        startItemId={view.startItemId} mode={view.mode}
        onMode={(mode, startItemId = null) => setView((v) => ({ ...v, mode, startItemId }))}
        onBack={() => { goHome(); catalog.reload(); }} onChanged={catalog.reload} onRequireAccount={onRequireAccount}
        onEdit={() => setView((v) => ({ ...v, mode: 'builder' }))} />
    );
  }
  return (
    <>
      {verifyCode !== null && (verifyCode || new URLSearchParams(window.location.search).has('sertifikat')) && (
        <VerifyCertificate initialCode={verifyCode} onClose={() => { setVerifyCode(null); }} />
      )}
      <CourseHome session={session} catalog={catalog} categories={categories} isAdmin={isAdmin}
        onOpen={open} onStart={startProgram} onOpenLegacy={onOpenLegacy} onRequireAccount={onRequireAccount}
        onOpenTasks={onOpenTasks} learningTaskComplete={learningTaskComplete}
        onCreate={() => { setView({ mode: 'builder', programId: null, startItemId: null }); pushNav(goHome); }} />
    </>
  );
}

