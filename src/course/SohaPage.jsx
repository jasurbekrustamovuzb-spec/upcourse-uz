import { ArrowLeft, Award, BookOpen, CheckCircle2, ClipboardCheck, Clock3, ListChecks, Pencil, Play, Share2, Trash2 } from 'lucide-react';
import { AuthorLine, buildShareUrl, shareItem } from '../App.jsx';
import { formatMinutes, percent } from './cp-data.js';
import { bannerWideFor } from './banners.js';
import { useSohaGroups } from './CourseHome.jsx';
import { CpRoot } from './ui.jsx';
import './home.css';

/* Soha sahifasi: kurs haqida, mavzular, testlar va sertifikat bir joyda */
export default function SohaPage({ categoryId, catalog, categories, session, isAdmin, onBack, onOpenTopic, onStart, onRenameCategory, onDeleteCategory }) {
  const userId = session?.user?.id;
  const { groups, topics, stateOf, markSeen, setMastery, sumTests, sumMinutes, countState, nextTopic } = useSohaGroups({ catalog, categories, userId });
  const g = groups.find((x) => x.id === categoryId);
  if (!g) {
    return (
      <CpRoot>
        <button type="button" className="ch-pill" onClick={onBack}><ArrowLeft size={15} /> Barcha kurslar</button>
        <div className="ch-empty" style={{ marginTop: 14 }}><p className="cp-soft" style={{ margin: 0 }}>Bu kurs topilmadi yoki unda mavzular qolmagan.</p></div>
      </CpRoot>
    );
  }
  const stats = catalog.stats;
  const total = g.topics.length;
  const done = countState(g, 2);
  const seen = countState(g, 1);
  const tests = sumTests(g);
  const minutes = sumMinutes(g);
  const pass = g.topics.find((t) => t.pass_score)?.pass_score || 70;
  const hasCert = g.topics.some((t) => t.certificate_enabled !== false);
  const next = nextTopic(g);
  const canEdit = g.id !== '_other' && (isAdmin || (userId && g.authorId === userId));
  const idx = Math.max(0, groups.findIndex((x) => x.id === g.id));

  const rename = async () => {
    const value = window.prompt('Soha yangi nomi', g.name);
    if (value && value.trim() && value.trim() !== g.name) await onRenameCategory?.(g.id, g.name, value.trim());
  };
  const remove = async () => {
    if (!window.confirm(`“${g.name}” sohasi va undagi ${total} ta mavzu, testlar butunlay o‘chiriladi. Davom etasizmi?`)) return;
    await onDeleteCategory?.(g.id, g.name);
    onBack();
  };
  const open = (t) => { if (stateOf(t) === 0) markSeen(t.legacyCourseId); onOpenTopic(t.id); };

  return (
    <CpRoot>
      <button type="button" className="ch-pill" onClick={onBack} style={{ marginBottom: 12 }}><ArrowLeft size={15} /> Barcha kurslar</button>
      <header className="sp-head">
        <div className="ch-banner" style={{ backgroundImage: `url("${bannerWideFor(null, g.name, idx)}")` }} />
        <div className="shade" />
        <div className="ch-banner-tools">
          <button type="button" className="ch-icon-btn glass" aria-label="Ulashish" title="Ulashish" onClick={() => shareItem(buildShareUrl({ soha: g.id }), g.name, `${g.name} — ${total} ta mavzu`)}><Share2 size={16} /></button>
          {canEdit && <button type="button" className="ch-icon-btn glass" aria-label="Nomini o‘zgartirish" title="Tahrirlash" onClick={rename}><Pencil size={16} /></button>}
          {isAdmin && g.id !== '_other' && <button type="button" className="ch-icon-btn glass danger" aria-label="Sohani o‘chirish" title="O‘chirish" onClick={remove}><Trash2 size={16} /></button>}
        </div>
        <div className="sp-title">
          <div className="sp-chips"><span><BookOpen size={13} /> {total} ta mavzu</span><span><ListChecks size={13} /> {tests} ta test</span><span><Clock3 size={13} /> {formatMinutes(minutes)}</span></div>
          <h1 className="ch-h">{g.name}</h1>
        </div>
      </header>

      <div className="sp-grid">
        <div className="sp-col">
          <section className="sp-card" aria-labelledby="sp-about">
            <h3 id="sp-about" className="ch-h">Kurs haqida</h3>
            <p>{`“${g.name}” kursi ${total} ta mavzudan iborat. Mavzularni ketma-ket o‘rganing, har bir mavzudan keyin testni yechib bilimingizni tekshiring.`}</p>
            {g.authorId && <div className="sp-owner"><AuthorLine authorId={g.authorId} className="text-sm" /></div>}
          </section>

          <section className="sp-card" aria-labelledby="sp-topics">
            <h3 id="sp-topics" className="ch-h">Mavzular <span className="cp-soft" style={{ fontWeight: 500, fontSize: 14 }}>· {done}/{total} o‘zlashtirildi</span></h3>
            <div className="sp-topics">
              {g.topics.map((t, i) => {
                const st = stateOf(t);
                const s = stats[t.id] || {};
                return (
                  <div key={t.id} className={`sp-topic${st === 2 ? ' done' : ''}`}>
                    <button type="button" className="sp-num" aria-pressed={st === 2} aria-label={st === 2 ? `${t.title}: o‘zlashtirildi, belgini olib tashlash` : `${t.title}: o‘zlashtirdim deb belgilash`} title="O‘zlashtirdim" onClick={() => setMastery(t.legacyCourseId, st === 2 ? 1 : 2)}>{st === 2 ? <CheckCircle2 size={20} /> : i + 1}</button>
                    <button type="button" className="open" onClick={() => open(t)}>
                      <strong>{t.title}</strong>
                      <small>{s.lessons || 0} dars{(s.quizzes || 0) > 0 ? ` · ${s.quizzes} test` : ''} · {formatMinutes(s.minutes || 0)}</small>
                    </button>
                    <span className="st">{st === 2 ? 'O‘zlashtirildi' : st === 1 ? 'Ko‘rildi' : 'Yangi'}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="sp-card" aria-labelledby="sp-exam">
            <h3 id="sp-exam" className="ch-h"><ClipboardCheck size={18} /> Imtihon va testlar</h3>
            <div className="sp-info"><ListChecks size={18} /><span>Bu kursda jami <b>{tests} ta test</b> bor. Testlar mavzu ichida, darsdan keyin ochiladi. O‘tish bali — <b>{pass}%</b>.</span></div>
          </section>

          <section className="sp-card" aria-labelledby="sp-cert">
            <h3 id="sp-cert" className="ch-h"><Award size={18} /> Sertifikat</h3>
            <div className="sp-info"><Award size={18} /><span>{hasCert ? <>Mavzuni tugatib, testdan <b>{pass}%</b> dan yuqori ball bilan o‘tsangiz, sertifikat beriladi. Sertifikatlaringiz profilingizda saqlanadi.</> : 'Bu kurs uchun sertifikat berilmaydi.'}</span></div>
          </section>
        </div>

        <aside className="sp-aside">
          <div className="sp-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Sizning natijangiz</span><span>{percent(done, total)}%</span></div>
            <div className="ch-bar2"><i style={{ width: `${percent(done, total)}%` }} /></div>
            <small className="cp-soft">{done} ta o‘zlashtirilgan · {seen} ta ko‘rilgan · {total - done - seen} ta yangi</small>
            <button type="button" className="ch-go" onClick={() => (next ? onStart(next.id) : null)}><Play size={15} fill="currentColor" /> {done + seen > 0 ? 'Davom etish' : 'Boshlash'}</button>
            <div className="sp-rows">
              <div><span>Mavzular</span><b>{total}</b></div>
              <div><span>Testlar</span><b>{tests}</b></div>
              <div><span>Davomiylik</span><b>{formatMinutes(minutes)}</b></div>
              <div><span>O‘tish bali</span><b>{pass}%</b></div>
            </div>
          </div>
        </aside>
      </div>
    </CpRoot>
  );
}
