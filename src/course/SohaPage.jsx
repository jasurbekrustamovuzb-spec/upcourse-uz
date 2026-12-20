import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Award, CheckCircle2, ListChecks, MoreVertical, Pencil, Play, Share2, Trash2, X } from 'lucide-react';
import { AuthorLine, buildShareUrl, shareItem } from '../App.jsx';
import { formatMinutes, percent } from './cp-data.js';
import { bannerWideFor } from './banners.js';
import { useSohaGroups } from './CourseHome.jsx';
import { CpRoot } from './ui.jsx';
import './home.css';

const FAIL = 'Saqlab bo‘lmadi. Ruxsatingiz yoki internetni tekshirib, qayta urinib ko‘ring.';

/* Kichik oyna: nomni o‘zgartirish va o‘chirishni tasdiqlash uchun (xato shu yerning o‘zida ko‘rinadi) */
function Dialog({ title, onClose, onSubmit, submitLabel, danger, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    const ok = await onSubmit().catch(() => false);
    setBusy(false);
    if (ok === false) setError(FAIL); else onClose();
  };
  return createPortal(
    <CpRoot>
      <div className="ch-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <form className="ch-modal" role="dialog" aria-modal="true" aria-label={title} onSubmit={submit}>
          <header>
            <h3 className="ch-h">{title}</h3>
            <button type="button" className="ch-icon-btn" aria-label="Yopish" onClick={onClose}><X size={18} /></button>
          </header>
          <div className="ch-modal-body">
            {children}
            {error && <div className="cp-error" role="alert">{error}</div>}
            <div className="sp2-dialog-actions">
              <button type="button" className="ch-pill" onClick={onClose}>Bekor qilish</button>
              <button type="submit" className={`ch-pill ${danger ? 'danger' : 'main'}`} disabled={busy}>{busy ? 'Kuting…' : submitLabel}</button>
            </div>
          </div>
        </form>
      </div>
    </CpRoot>,
    document.body,
  );
}

const STATE = [['Yangi', ''], ['Ko‘rilgan', 'seen'], ['O‘zlashtirilgan', 'done']];

/* Soha sahifasi: mavzular ro‘yxati, natija, test va sertifikat — ixcham */
export default function SohaPage({
  categoryId, catalog, categories, session, isAdmin,
  onBack, onRenameCategory, onDeleteCategory, onEditTopic, onDeleteTopic, onOpenCategoryTests, onOpenLegacyTopic,
}) {
  const userId = session?.user?.id;
  const { groups, stateOf, markSeen, setMastery, sumTests, sumMinutes, countState, nextTopic } = useSohaGroups({ catalog, categories, userId });
  const [dialog, setDialog] = useState(null); // { type: 'rename' | 'delete-soha' | 'delete-topic', topic? }
  const [name, setName] = useState('');
  const [menu, setMenu] = useState(null); // ochiq turgan mavzu menyusi (mavzu id)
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
  const pct = percent(done, total);
  const pass = g.topics.find((t) => t.pass_score)?.pass_score || 70;
  const hasCert = g.topics.some((t) => t.certificate_enabled !== false);
  const next = nextTopic(g);
  const real = g.id !== '_other';
  const canEditSoha = real && (isAdmin || (userId && g.authorId === userId));
  const canEditTopic = (t) => !!(isAdmin || (userId && t.author_id === userId));
  const idx = Math.max(0, groups.findIndex((x) => x.id === g.id));

  const open = (t) => { if (stateOf(t) === 0) markSeen(t.legacyCourseId); onOpenLegacyTopic(t.legacyCourseId, g.id); };
  const shareTopic = (t) => shareItem(buildShareUrl({ course: t.legacyCourseId }), t.title, t.subtitle || t.title);
  const shareSoha = () => shareItem(buildShareUrl({ soha: g.id }), g.name, `${g.name} — ${total} ta mavzu`);

  return (
    <CpRoot>
      <button type="button" className="ch-pill" onClick={onBack} style={{ marginBottom: 12 }}><ArrowLeft size={15} /> Barcha kurslar</button>

      <header className="sp-head sp2-head">
        <div className="ch-banner" style={{ backgroundImage: `url("${bannerWideFor(null, g.name, idx)}")` }} />
        <div className="shade" />
        <div className="ch-banner-tools">
          <button type="button" className="ch-icon-btn glass" aria-label="Ulashish" title="Ulashish" onClick={shareSoha}><Share2 size={16} /></button>
          {canEditSoha && <button type="button" className="ch-icon-btn glass" aria-label="Nomini o‘zgartirish" title="Nomini o‘zgartirish" onClick={() => { setName(g.name); setDialog({ type: 'rename' }); }}><Pencil size={16} /></button>}
          {isAdmin && real && <button type="button" className="ch-icon-btn glass danger" aria-label="Sohani o‘chirish" title="O‘chirish" onClick={() => setDialog({ type: 'delete-soha' })}><Trash2 size={16} /></button>}
        </div>
        <div className="sp-title">
          <div className="sp-chips"><span>{total} ta mavzu</span><span>{tests} ta test</span><span>{formatMinutes(minutes)}</span></div>
          <h1 className="ch-h">{g.name}</h1>
        </div>
      </header>

      <section className="sp2-summary" aria-label="Sizning natijangiz">
        <div className="sp2-progress">
          <div className="top"><strong>{done} / {total} mavzu o‘zlashtirildi</strong><span>{pct}%</span></div>
          <div className="ch-bar2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="O‘zlashtirish"><i style={{ width: `${pct}%` }} /></div>
          {hasCert && <small className="cert"><Award size={14} /> Testlardan {pass}% va undan yuqori ball to‘plasangiz sertifikat olasiz</small>}
        </div>
        <div className="sp2-cta">
          <button type="button" className="ch-go" onClick={() => open(next)}><Play size={15} fill="currentColor" /> {done + seen > 0 ? 'Davom etish' : 'Boshlash'}</button>
          {tests > 0 && onOpenCategoryTests && <button type="button" className="ch-pill" onClick={() => onOpenCategoryTests(g.id)}><ListChecks size={16} /> Birlashgan test</button>}
        </div>
      </section>

      <section aria-labelledby="sp2-topics">
        <h3 id="sp2-topics" className="ch-h sp2-h">Mavzular</h3>
        <div className="sp2-list">
          {g.topics.map((t, i) => {
            const st = stateOf(t);
            const s = stats[t.id] || {};
            const manage = canEditTopic(t);
            return (
              <div key={t.id} className={`sp2-row${st === 2 ? ' done' : ''}`}>
                <button type="button" className="sp2-num" aria-pressed={st === 2} title="O‘zlashtirdim"
                  aria-label={st === 2 ? `${t.title}: o‘zlashtirildi, belgini olib tashlash` : `${t.title}: o‘zlashtirdim deb belgilash`}
                  onClick={() => setMastery(t.legacyCourseId, st === 2 ? 1 : 2)}>{st === 2 ? <CheckCircle2 size={20} /> : i + 1}</button>
                <button type="button" className="sp2-open" onClick={() => open(t)}>
                  <strong>{t.title}</strong>
                  <small>
                    <span className={`sp2-state ${STATE[st][1]}`}>{STATE[st][0]}</span>
                    {(s.quizzes || 0) > 0 ? ` · ${s.quizzes} test` : ''} · {formatMinutes(s.minutes || 0)}
                  </small>
                </button>
                <span className="sp2-tools">
                  <button type="button" className="ch-icon-btn" aria-haspopup="menu" aria-expanded={menu === t.id} aria-label={`${t.title}: amallar`} onClick={() => setMenu(menu === t.id ? null : t.id)}><MoreVertical size={18} /></button>
                  {menu === t.id && (
                    <>
                      <div className="sp2-scrim" onClick={() => setMenu(null)} />
                      <div className="sp2-menu" role="menu">
                        <button type="button" role="menuitem" onClick={() => { setMenu(null); shareTopic(t); }}><Share2 size={15} /> Ulashish</button>
                        {manage && onEditTopic && <button type="button" role="menuitem" onClick={() => { setMenu(null); onEditTopic(t.legacyCourseId, g.id); }}><Pencil size={15} /> Tahrirlash</button>}
                        {manage && onDeleteTopic && <button type="button" role="menuitem" className="danger" onClick={() => { setMenu(null); setDialog({ type: 'delete-topic', topic: t }); }}><Trash2 size={15} /> O‘chirish</button>}
                      </div>
                    </>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        {g.authorId && <div className="sp-owner" style={{ marginTop: 14 }}><AuthorLine authorId={g.authorId} className="text-sm" /></div>}
      </section>

      {dialog?.type === 'rename' && (
        <Dialog title="Soha nomini o‘zgartirish" submitLabel="Saqlash" onClose={() => setDialog(null)}
          onSubmit={async () => {
            const v = name.trim();
            if (!v || v === g.name) return true;
            return !!(await onRenameCategory?.(g.id, g.name, v));
          }}>
          <label className="cp-field"><span>Yangi nom</span><input className="cp-input" value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={120} /></label>
        </Dialog>
      )}
      {dialog?.type === 'delete-soha' && (
        <Dialog title="Sohani o‘chirish" submitLabel="O‘chirish" danger onClose={() => setDialog(null)}
          onSubmit={async () => {
            const ok = await onDeleteCategory?.(g.id, g.name);
            if (ok) onBack();
            return !!ok;
          }}>
          <p className="cp-soft" style={{ margin: 0, lineHeight: 1.6 }}>“{g.name}” sohasi, undagi {total} ta mavzu va testlar butunlay o‘chiriladi. Buni ortga qaytarib bo‘lmaydi.</p>
        </Dialog>
      )}
      {dialog?.type === 'delete-topic' && (
        <Dialog title="Mavzuni o‘chirish" submitLabel="O‘chirish" danger onClose={() => setDialog(null)}
          onSubmit={async () => !!(await onDeleteTopic?.(dialog.topic.legacyCourseId, dialog.topic.title))}>
          <p className="cp-soft" style={{ margin: 0, lineHeight: 1.6 }}>“{dialog.topic.title}” mavzusi butunlay o‘chiriladi. Buni ortga qaytarib bo‘lmaydi.</p>
        </Dialog>
      )}
    </CpRoot>
  );
}
