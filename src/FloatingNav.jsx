import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------ */
/*  Mobil suzuvchi navigatsiya paneli ("liquid glass" uslubi)          */
/*  - ekran pastida suzib turadi, atrofida bo‘sh joy bor              */
/*  - faol bo‘lim ostida shishasimon "linza" siljiydi                 */
/*  - panelni barmoq bilan surib ham bo‘limni almashtirish mumkin     */
/*  - sahifa kontentini chapga/o‘ngga surib ham bo‘lim almashadi      */
/*    (useSwipeTabs hook orqali)                                      */
/* ------------------------------------------------------------------ */

const FOCUSABLE_INPUT = 'input,textarea,select,math-field,[contenteditable="true"],[contenteditable=""]';

function haptic(ms = 6) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* qo‘llab-quvvatlanmasa — e’tiborsiz */ }
}

export default function FloatingNav({ tabs, icons, activeId, onSelect, C, fontBody, dark, dotId }) {
  const trackRef = useRef(null);
  const dragRef = useRef({ active: false, pending: false, startX: 0, pointerId: null, moved: false });
  const [itemW, setItemW] = useState(0);
  const [dragX, setDragX] = useState(null);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [hidden, setHidden] = useState(false);

  const n = tabs.length;
  const activeIdx = tabs.findIndex((t) => t.id === activeId);
  const dragging = dragX !== null;
  const shownIdx = dragging && hoverIdx !== null ? hoverIdx : activeIdx;

  /* Katak kengligini o‘lchaymiz (indikator aniq mos tushishi uchun) */
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    const measure = () => {
      const cs = getComputedStyle(el);
      const inner = el.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      setItemW(inner / n);
    };
    measure();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    } else {
      window.addEventListener('resize', measure);
    }
    return () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', measure); };
  }, [n]);

  /* Klaviatura ochilganda (yozish maydoniga fokus) panelni yashiramiz */
  useEffect(() => {
    let timer;
    const check = () => {
      const a = document.activeElement;
      setHidden(!!(a && a.matches && a.matches(FOCUSABLE_INPUT)));
    };
    const onIn = () => { clearTimeout(timer); check(); };
    const onOut = () => { clearTimeout(timer); timer = setTimeout(check, 120); };
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
    };
  }, []);

  const posFromClientX = useCallback((clientX) => {
    const el = trackRef.current;
    if (!el || !itemW) return 0;
    const rect = el.getBoundingClientRect();
    const padL = parseFloat(getComputedStyle(el).paddingLeft || '0');
    const x = clientX - rect.left - padL - itemW / 2;
    return Math.max(0, Math.min((n - 1) * itemW, x));
  }, [itemW, n]);

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragRef.current = { active: false, pending: true, startX: e.clientX, pointerId: e.pointerId, moved: false };
  };

  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d.pending && !d.active) return;
    if (!d.active) {
      if (Math.abs(e.clientX - d.startX) < 8) return;
      d.active = true;
      d.moved = true;
      try { trackRef.current.setPointerCapture(d.pointerId); } catch (err) { /* ignore */ }
      haptic(5);
    }
    const x = posFromClientX(e.clientX);
    setDragX(x);
    const idx = Math.max(0, Math.min(n - 1, Math.round(x / itemW)));
    setHoverIdx((prev) => {
      if (prev !== idx) haptic(4);
      return idx;
    });
  };

  const endDrag = (e, cancelled) => {
    const d = dragRef.current;
    const wasActive = d.active;
    dragRef.current = { active: false, pending: false, startX: 0, pointerId: null, moved: d.moved };
    if (!wasActive) return;
    try { trackRef.current.releasePointerCapture(d.pointerId); } catch (err) { /* ignore */ }
    const x = posFromClientX(e.clientX);
    const idx = Math.max(0, Math.min(n - 1, Math.round(x / itemW)));
    setDragX(null);
    setHoverIdx(null);
    if (!cancelled && idx !== activeIdx) onSelect(tabs[idx].id);
    /* Surishdan keyin tasodifiy "click" ni to‘xtatish */
    setTimeout(() => { dragRef.current.moved = false; }, 0);
  };

  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = Math.max(0, Math.min(n - 1, activeIdx + (e.key === 'ArrowRight' ? 1 : -1)));
    if (next !== activeIdx) { e.preventDefault(); onSelect(tabs[next].id); }
  };

  const lensX = dragging ? dragX : Math.max(0, activeIdx) * itemW;

  return (
    <>
      <style>{`
        .fnav-wrap {
          position: fixed; left: 0; right: 0; z-index: 40;
          bottom: calc(env(safe-area-inset-bottom, 0px) * 0.55 + 12px);
          padding: 0 14px; display: flex; justify-content: center;
          pointer-events: none;
          transition: transform 380ms cubic-bezier(.3,1.1,.4,1), opacity 220ms ease;
        }
        .fnav-wrap[data-hidden="true"] { transform: translate3d(0, 140%, 0); opacity: 0; }
        .fnav-bar {
          position: relative; pointer-events: auto; display: flex; align-items: stretch;
          width: 100%; max-width: 408px; height: 66px; padding: 5px; border-radius: 999px;
          touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent;
          background: var(--fnav-bg); border: 1px solid var(--fnav-border);
          -webkit-backdrop-filter: blur(24px) saturate(185%); backdrop-filter: blur(24px) saturate(185%);
          box-shadow: var(--fnav-shadow);
        }
        @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
          .fnav-bar { background: var(--fnav-bg-solid); }
        }
        .fnav-lens {
          position: absolute; top: 5px; bottom: 5px; left: 5px; border-radius: 999px; pointer-events: none;
          will-change: transform;
        }
        .fnav-lens-in {
          width: 100%; height: 100%; border-radius: 999px;
          background: var(--fnav-lens-bg); border: 1px solid var(--fnav-lens-border);
          box-shadow: var(--fnav-lens-shadow);
          transition: transform 260ms cubic-bezier(.3,1.5,.5,1), box-shadow 260ms ease, background 260ms ease;
        }
        .fnav-lens[data-drag="true"] .fnav-lens-in { transform: scale(1.14, 1.2); box-shadow: var(--fnav-lens-shadow-lift); }
        .fnav-item {
          position: relative; z-index: 1; flex: 1 1 0; min-width: 0; border-radius: 999px;
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
          background: transparent; border: 0; padding: 0; cursor: pointer;
          transition: color 220ms ease, transform 180ms ease;
        }
        .fnav-item:active { transform: scale(0.9); }
        .fnav-item:focus-visible { outline: 2px solid var(--fnav-focus); outline-offset: -2px; }
        .fnav-ico { position: relative; display: inline-flex; transition: transform 320ms cubic-bezier(.3,1.6,.5,1); }
        .fnav-item[data-active="true"] .fnav-ico { transform: translateY(-1px) scale(1.1); }
        .fnav-label { font-size: 10.5px; line-height: 1; letter-spacing: 0.01em; white-space: nowrap; transition: font-weight 200ms ease; }
        .fnav-dot { position: absolute; top: -2px; right: -4px; width: 7px; height: 7px; border-radius: 50%; background: #FF6B4A; border: 1.5px solid var(--fnav-dot-ring); }
        @media (prefers-reduced-motion: reduce) {
          .fnav-wrap, .fnav-lens-in, .fnav-item, .fnav-ico { transition: none !important; }
        }
        @media (min-width: 768px) { .fnav-wrap { display: none; } }
      `}</style>
      <div
        className="fnav-wrap"
        data-hidden={hidden}
        style={dark ? {
          '--fnav-bg': 'rgba(27,35,56,0.64)',
          '--fnav-bg-solid': 'rgba(27,35,56,0.97)',
          '--fnav-border': 'rgba(255,255,255,0.10)',
          '--fnav-shadow': '0 14px 34px rgba(0,0,0,0.55), 0 2px 8px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(255,255,255,0.03)',
          '--fnav-lens-bg': 'linear-gradient(180deg, rgba(255,142,122,0.26), rgba(255,142,122,0.13))',
          '--fnav-lens-border': 'rgba(255,170,150,0.28)',
          '--fnav-lens-shadow': 'inset 0 1px 0 rgba(255,255,255,0.18), 0 2px 10px rgba(255,107,74,0.18)',
          '--fnav-lens-shadow-lift': 'inset 0 1px 0 rgba(255,255,255,0.28), 0 8px 22px rgba(255,107,74,0.32)',
          '--fnav-focus': '#FF8E7A',
          '--fnav-dot-ring': '#1B2338',
        } : {
          '--fnav-bg': 'rgba(255,255,255,0.68)',
          '--fnav-bg-solid': 'rgba(255,255,255,0.97)',
          '--fnav-border': 'rgba(255,255,255,0.75)',
          '--fnav-shadow': '0 14px 34px rgba(20,30,60,0.18), 0 2px 8px rgba(20,30,60,0.08), 0 0 0 1px rgba(23,32,51,0.05), inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(255,255,255,0.4)',
          '--fnav-lens-bg': 'linear-gradient(180deg, rgba(255,107,74,0.17), rgba(255,107,74,0.08))',
          '--fnav-lens-border': 'rgba(255,107,74,0.20)',
          '--fnav-lens-shadow': 'inset 0 1px 0 rgba(255,255,255,0.85), 0 2px 10px rgba(255,107,74,0.14)',
          '--fnav-lens-shadow-lift': 'inset 0 1px 0 rgba(255,255,255,0.95), 0 8px 22px rgba(255,107,74,0.28)',
          '--fnav-focus': '#D4503A',
          '--fnav-dot-ring': '#FFFFFF',
        }}
      >
        <nav
          ref={trackRef}
          className="fnav-bar"
          aria-label="Asosiy navigatsiya"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endDrag(e, false)}
          onPointerCancel={(e) => endDrag(e, true)}
          onKeyDown={onKeyDown}
        >
          {activeIdx >= 0 && itemW > 0 && (
            <div
              className="fnav-lens"
              data-drag={dragging}
              style={{
                width: itemW,
                transform: `translate3d(${lensX}px,0,0)`,
                transition: dragging ? 'none' : 'transform 480ms cubic-bezier(.3,1.35,.5,1)',
              }}
              aria-hidden="true"
            >
              <div className="fnav-lens-in" />
            </div>
          )}
          {tabs.map((t, i) => {
            const Icon = icons[t.id] || t.icon;
            const isActive = shownIdx === i;
            const label = t.id === 'arena' ? 'Arena' : t.label;
            return (
              <button
                key={t.id}
                type="button"
                className="fnav-item"
                data-active={isActive}
                aria-current={activeId === t.id ? 'page' : undefined}
                onClick={() => {
                  if (dragRef.current.moved) return;
                  if (t.id !== activeId) haptic(6);
                  onSelect(t.id);
                }}
                style={{ color: isActive ? '#FF6B4A' : C.inkSoft, ...fontBody }}
              >
                <span className="fnav-ico">
                  <Icon size={22} strokeWidth={isActive ? 2.1 : 1.7} />
                  {t.id === dotId && <span aria-hidden="true" className="fnav-dot" />}
                </span>
                <span className="fnav-label" style={{ fontWeight: isActive ? 650 : 500 }}>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Sahifani chapga/o‘ngga surib bo‘lim almashtirish (faqat mobil)     */
/* ------------------------------------------------------------------ */

function isSwipeBlocked(start) {
  let el = start;
  while (el && el !== document.body && el.nodeType === 1) {
    if (el.matches && el.matches(`${FOCUSABLE_INPUT},video,canvas,iframe,svg[data-no-swipe],[data-no-swipe],[role="dialog"],[role="slider"],[data-reels-scroll],.fnav-bar`)) return true;
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true;
    if (cs.position === 'fixed' && el.tagName !== 'BODY') return true; /* yuqori qatlamli oynalar */
    el = el.parentElement;
  }
  return false;
}

export function useSwipeTabs({ ids, activeId, onSelect, enabled }) {
  const stateRef = useRef({ ids, activeId, onSelect, enabled });
  stateRef.current = { ids, activeId, onSelect, enabled };

  useEffect(() => {
    let sx = 0; let sy = 0; let st = 0; let tracking = false;
    const mq = window.matchMedia('(max-width: 767px)');

    const onStart = (e) => {
      tracking = false;
      const s = stateRef.current;
      if (!s.enabled || !mq.matches || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX < 22 || t.clientX > window.innerWidth - 22) return; /* tizim "orqaga" imo-ishorasi */
      if (s.ids.indexOf(s.activeId) < 0) return;
      if (isSwipeBlocked(e.target)) return;
      sx = t.clientX; sy = t.clientY; st = Date.now(); tracking = true;
    };

    const onEnd = (e) => {
      if (!tracking) return;
      tracking = false;
      const s = stateRef.current;
      if (!s.enabled) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      const dt = Date.now() - st;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.7 || dt > 750) return;
      const sel = window.getSelection && window.getSelection();
      if (sel && !sel.isCollapsed) return;
      const idx = s.ids.indexOf(s.activeId);
      const next = idx + (dx < 0 ? 1 : -1);
      if (next < 0 || next >= s.ids.length) return;
      haptic(8);
      s.onSelect(s.ids[next]);
    };

    const onCancel = () => { tracking = false; };

    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchend', onEnd, { passive: true });
    window.addEventListener('touchcancel', onCancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onCancel);
    };
  }, []);
}
