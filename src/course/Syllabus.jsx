import { useState } from 'react';
import { CheckCircle2, ChevronDown, Circle, ClipboardCheck, FileQuestion, PlayCircle, Lock } from 'lucide-react';
import { formatMinutes } from './cp-data.js';

const ICON = { lesson: PlayCircle, quiz: FileQuestion, exam: ClipboardCheck };

export function itemIcon(item, completed) {
  if (completed) return <CheckCircle2 size={18} className="done" aria-label="Tugatilgan" />;
  const Icon = ICON[item.kind] || Circle;
  return <Icon size={18} style={{ opacity: 0.7 }} aria-hidden="true" />;
}

/* Modullar ro'yxati (sillabus). onPick berilmasa — faqat ko'rsatish. */
export default function Syllabus({ modules, progress = {}, activeId, onPick, lockedIds, openAll = false }) {
  const activeModule = modules.find((m) => m.items.some((i) => i.id === activeId))?.id;
  const [open, setOpen] = useState(() => new Set(openAll ? modules.map((m) => m.id) : [activeModule || modules[0]?.id].filter(Boolean)));
  const toggle = (id) => setOpen((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  const renderItem = (item) => {
    const locked = lockedIds?.has(item.id);
    const Tag = onPick ? 'button' : 'div';
    return (
      <li key={item.id}>
        <Tag className={`cp-item${item.id === activeId ? ' active' : ''}`} {...(onPick ? { type: 'button', onClick: () => onPick(item), 'aria-current': item.id === activeId ? 'true' : undefined } : {})}>
          {locked ? <Lock size={18} style={{ opacity: 0.6 }} aria-label="Qulflangan" /> : itemIcon(item, progress[item.id]?.completed)}
          <span className="t">
            {item.title}
            {item.kind !== 'lesson' && <span className="cp-tag" style={{ marginLeft: 8 }}>{item.kind === 'exam' ? 'Imtihon' : 'Test'}</span>}
          </span>
          <span className="m">
            {typeof progress[item.id]?.best_score === 'number' ? `${progress[item.id].best_score}% · ` : ''}{item.duration_min} daq
          </span>
        </Tag>
      </li>
    );
  };

  /* Bitta modul bo‘lsa — modul sarlavhasisiz, oddiy ro‘yxat */
  if (modules.length === 1) return <ol className="cp-flat" style={{ margin: 0, padding: 0, listStyle: 'none' }}>{modules[0].items.map(renderItem)}</ol>;

  return (
    <div>
      {modules.map((m, index) => {
        const done = m.items.filter((i) => progress[i.id]?.completed).length;
        const minutes = m.items.reduce((s, i) => s + (i.duration_min || 0), 0);
        const isOpen = open.has(m.id);
        return (
          <section className="cp-module" key={m.id}>
            <button type="button" onClick={() => toggle(m.id)} aria-expanded={isOpen}>
              <span className="no">{index + 1}</span>
              <span style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', overflowWrap: 'anywhere' }}>{m.title}</strong>
                <small className="cp-soft">{m.items.length} qism · {formatMinutes(minutes)}{done > 0 ? ` · ${done}/${m.items.length} tugagan` : ''}</small>
              </span>
              <span />
              <ChevronDown size={18} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
            </button>
            {isOpen && (
              <ol>
                {m.description && <li style={{ padding: '10px 14px', fontSize: 14, borderBottom: '1px solid var(--cp-rule)' }} className="cp-soft">{m.description}</li>}
                {m.items.map((item) => {
                  const locked = lockedIds?.has(item.id);
                  const Tag = onPick ? 'button' : 'div';
                  return (
                    <li key={item.id}>
                      <Tag className={`cp-item${item.id === activeId ? ' active' : ''}`} {...(onPick ? { type: 'button', onClick: () => onPick(item), 'aria-current': item.id === activeId ? 'true' : undefined } : {})}>
                        {locked ? <Lock size={18} style={{ opacity: 0.6 }} aria-label="Qulflangan" /> : itemIcon(item, progress[item.id]?.completed)}
                        <span className="t">
                          {item.title}
                          {item.kind !== 'lesson' && <span className="cp-tag" style={{ marginLeft: 8 }}>{item.kind === 'exam' ? 'Imtihon' : 'Test'}</span>}
                        </span>
                        <span className="m">
                          {typeof progress[item.id]?.best_score === 'number' ? `${progress[item.id].best_score}% · ` : ''}{item.duration_min} daq
                        </span>
                      </Tag>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}
    </div>
  );
}
