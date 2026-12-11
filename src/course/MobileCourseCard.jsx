import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, MoreHorizontal, Link2 } from 'lucide-react';
import { AuthorLine, NavContext } from '../App.jsx';
import { CpRoot } from './ui.jsx';

/* Kartadagi muallif yonida ko‘k “tasdiqlangan” belgisi (rasmdagidek). Hozircha faqat ko‘rinish uchun —
   kerak bo‘lmasa false qiling yoki muallif maydoniga bog‘lang. */
const SHOW_AUTHOR_CHECK = true;

/* Faqat telefon (md dan kichik) ekranda true bo‘ladi */
export function useIsMobile(query = '(max-width: 767px)') {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false);
  const [match, setMatch] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    if (mq.addEventListener) mq.addEventListener('change', on); else mq.addListener(on);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', on); else mq.removeListener(on); };
  }, [query]);
  return match;
}

/* “…” tugmasi ochadigan pastki oyna */
function ActionSheet({ title, items, onClose }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const { registerOverlayBackHandler } = useContext(NavContext);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const unregister = registerOverlayBackHandler?.(() => closeRef.current());
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; unregister?.(); };
  }, [registerOverlayBackHandler]);
  return createPortal(
    <CpRoot>
      <div className="chm-sheet-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="chm-sheet" role="dialog" aria-modal="true" aria-label={title}>
          <div className="chm-sheet-grip" aria-hidden="true" />
          <p className="chm-sheet-title">{title}</p>
          {items.map(({ label, icon: Icon, danger, onClick }) => (
            <button key={label} type="button" className={`chm-sheet-item${danger ? ' danger' : ''}`} onClick={() => { onClose(); onClick(); }}>
              <Icon size={19} /> {label}
            </button>
          ))}
        </div>
      </div>
    </CpRoot>,
    document.body,
  );
}

export default function MobileCourseCard({
  bannerUrl, title, levelLabel, statusTag, meta, percentDone, progressText, authorId,
  ctaLabel, onOpen, onStart, onShare, menuItems,
}) {
  const [sheet, setSheet] = useState(false);
  return (
    <article className="ch-card chm-card" onClick={(e) => { if (!e.defaultPrevented && !e.target.closest('button, a, [role="button"]')) onOpen(); }}>
      <div className="ch-banner" style={{ backgroundImage: `url("${bannerUrl}")` }}>
        <div className="ch-banner-tools" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="ch-icon-btn glass" aria-label={`${title} havolasini ulashish`} onClick={onShare}><Link2 size={19} /></button>
          <button type="button" className="ch-icon-btn glass" aria-label="Boshqa amallar" aria-haspopup="dialog" onClick={() => setSheet(true)}><MoreHorizontal size={20} /></button>
        </div>
        {statusTag && <span className="ch-banner-tag">{statusTag}</span>}
      </div>
      <div className="chm-body">
        {levelLabel && <span className="chm-tag">{levelLabel}</span>}
        <h3 className="ch-h chm-title"><button type="button" onClick={onOpen}>{title}</button></h3>
        <p className="chm-meta">
          {meta.map((m, i) => (
            <span key={m.text}>{i > 0 && <i aria-hidden="true">•</i>}<span aria-hidden="true">{m.emoji}</span> {m.text}</span>
          ))}
        </p>
        <div className="chm-prog">
          <div className="ch-bar2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentDone} aria-label="O‘zlashtirish"><i style={{ width: `${percentDone}%` }} /></div>
          <span>{progressText}</span>
        </div>
        {authorId && <AuthorLine authorId={authorId} className="chm-author" check={SHOW_AUTHOR_CHECK} />}
        <button type="button" className="ch-go chm-go" onClick={onStart}>{ctaLabel} <ArrowRight size={19} /></button>
      </div>
      {sheet && <ActionSheet title={title} items={menuItems} onClose={() => setSheet(false)} />}
    </article>
  );
}
