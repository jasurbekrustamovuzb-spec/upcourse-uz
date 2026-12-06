import { Check, Eye, EyeOff, Pause, Play } from 'lucide-react';
import { C, fontBody, fontMono, formatDuration } from './App.jsx';

export default function PausedTestsPanel({ attempts = [], placement = 'home', onResume, onVisibilityChange }) {
  const visibleAttempts = attempts.filter((attempt) => placement === 'profile' || !attempt.hiddenOnHome);
  if (!visibleAttempts.length) return null;

  return (
    <section className="mb-3 rounded-xl p-2.5 sm:p-3" style={{ background: C.surface, border: `1px solid ${C.rule}` }} aria-label="Tanaffusdagi testlar">
      <div className="mb-1.5 flex items-center gap-1.5">
        <Pause size={14} style={{ color: C.accent }} />
        <h3 className="text-[13px] font-semibold" style={{ ...fontBody, color: C.ink }}>Tanaffusdagi testlar</h3>
      </div>
      <div className="space-y-2">
        {visibleAttempts.map((attempt) => (
          <article key={attempt.testId} className="flex min-w-0 flex-wrap items-center justify-between gap-1.5 rounded-lg px-2.5 py-1.5" style={{ background: C.paper, border: `1px solid ${C.rule}` }}>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium" style={{ ...fontBody, color: C.ink }}>{attempt.testTitle || 'Saqlangan test'}</div>
              <div className="mt-0.5 text-[12px]" style={{ ...fontBody, color: C.inkSoft }}>{attempt.answeredCount || 0}/{attempt.totalCount || 0} javob · {formatDuration(attempt.seconds || 0)}</div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => onResume?.(attempt, false)} className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold" style={{ ...fontBody, color: C.white, background: C.cover }}><Play size={12} /> Davom</button>
              <button type="button" onClick={() => onResume?.(attempt, true)} aria-label="Saqlangan testni yakunlash" title="Yakunlash" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border" style={{ color: C.accent, background: C.surface, borderColor: C.rule }}><Check size={14} /></button>
              <button type="button" onClick={() => onVisibilityChange?.(attempt.testId, placement === 'home' ? true : !attempt.hiddenOnHome)} aria-label={attempt.hiddenOnHome ? 'Bosh sahifada qayta ko‘rsatish' : 'Bosh sahifada berkitish'} title={attempt.hiddenOnHome ? 'Bosh sahifada qayta ko‘rsatish' : 'Bosh sahifada berkitish'} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border" style={{ color: C.inkSoft, background: C.surface, borderColor: C.rule }}>{attempt.hiddenOnHome ? <Eye size={14} /> : <EyeOff size={14} />}</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
