import { useContext } from 'react';
import { Award, ClipboardCheck, Users } from 'lucide-react';
import { C, ThemeContext } from '../App.jsx';
import { ACCENTS, LEVELS, formatMinutesShort, monogram, percent } from './cp-data.js';
import './course-platform.css';

export function CpRoot({ children, className = '' }) {
  const { theme } = useContext(ThemeContext);
  const dark = theme === 'dark';
  const vars = {
    '--cp-ink': C.ink, '--cp-soft': C.inkSoft, '--cp-rule': C.rule,
    '--cp-rule-strong': dark ? '#6B7D70' : '#9AA08C',
    '--cp-surface': C.surface, '--cp-bg': C.paper,
    '--cp-cover': C.cover, '--cp-cover-deep': C.coverDeep,
    '--cp-gold': C.gold, '--cp-gold-soft': C.goldSoft, '--cp-gold-deep': dark ? C.goldSoft : '#A93A27',
    '--cp-gold-tint': C.selectedTint, '--cp-ok': dark ? '#6CC08A' : '#2F7D4F', '--cp-ok-tint': C.successTint,
    '--cp-red': C.red, '--cp-red-tint': C.dangerTint, '--cp-tint': dark ? 'rgba(255,255,255,.07)' : 'rgba(34,42,36,.06)',
  };
  return <div className={`cp-root ${className}`} data-theme={dark ? 'dark' : 'light'} style={vars}>{children}</div>;
}

export function Pips({ level }) {
  const n = LEVELS[level]?.pips || 1;
  return <span className="cp-pips" aria-hidden="true">{[1, 2, 3].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;
}

export function ProgressBar({ value, label }) {
  return (
    <div className="cp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={label || 'Progress'}>
      <i style={{ width: `${value}%` }} />
    </div>
  );
}

export const accentGradient = (accent) => {
  const [a, b] = ACCENTS[accent] || ACCENTS.green;
  return `linear-gradient(160deg, ${a}, ${b})`;
};

export function ProgramCard({ program, stats, done = 0, enrolled, categoryName, onOpen }) {
  const total = (stats?.lessons || 0) + (stats?.quizzes || 0);
  const p = percent(done, total);
  const level = LEVELS[program.level] || LEVELS.beginner;
  return (
    <button type="button" className="cp-card" onClick={onOpen}>
      <div className="cp-spine" style={{ background: accentGradient(program.accent) }}>
        <b>{monogram(program.title)}</b>
        <span title={level.label} style={{ display: 'grid', gap: 6, justifyItems: 'center' }}>
          <Pips level={program.level} />
        </span>
      </div>
      <div className="cp-card-body">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {categoryName && <span className="cp-tag">{categoryName}</span>}
          {program.legacy && <span className="cp-tag">Mavjud dars</span>}
          <span className="cp-tag">{level.label}</span>
          {program.status === 'pending' && <span className="cp-tag warn">Tekshirilmoqda</span>}
          {program.status === 'private' && <span className="cp-tag warn">Maxfiy</span>}
        </div>
        <h3 className="cp-display">{program.title}</h3>
        {program.subtitle && <p className="sub">{program.subtitle}</p>}
        <div className="cp-facts">
          <div><b>{formatMinutesShort(stats?.minutes || 0)}</b><small>davomiylik</small></div>
          <div><b>{stats?.lessons || 0}</b><small>dars</small></div>
          <div><b>{stats?.quizzes || 0}</b><small>test</small></div>
          <div><b>{program.certificate_enabled ? 'Bor' : 'Yo‘q'}</b><small>sertifikat</small></div>
        </div>
        {enrolled ? (
          <div style={{ display: 'grid', gap: 6 }}>
            <ProgressBar value={p} label="Kurs progressi" />
            <div className="cp-card-foot"><span>{p === 100 ? 'Kurs tugatildi' : `${p}% bajarildi`}</span><span>{done}/{total}</span></div>
          </div>
        ) : (
          <div className="cp-card-foot">
            <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{program.author || 'Muallif'}</span>
            <span style={{ display: 'inline-flex', gap: 10, alignItems: 'center', flex: 'none' }}>
              {stats?.has_exam && <span title="Yakuniy imtihon bor" style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><ClipboardCheck size={14} /> Imtihon</span>}
              {program.certificate_enabled && <Award size={14} aria-label="Sertifikat" />}
              <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}><Users size={14} /> {stats?.learners || 0}</span>
            </span>
          </div>
        )}
      </div>
    </button>
  );
}

