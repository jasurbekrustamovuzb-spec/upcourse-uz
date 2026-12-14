import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUpToLine, Ban, CheckCircle2, CircleDashed, Droplet, Droplets, LayoutGrid, LayoutList, Lightbulb, ListChecks, ListOrdered, Medal, Minus, Moon, MoveLeft, MoveUp, PartyPopper, Play, Plus, Rocket, Shapes, Shuffle, Smartphone, Sparkles, Star, Sun, Timer, Vibrate, Zap, GalleryVertical } from 'lucide-react';
import { C, fontBody, fontMono } from './App.jsx';
import {
  AUTO_ADVANCE_DELAYS, CELEBRATION_STYLE_OPTIONS, CORRECT_ANIMATION_OPTIONS, CORRECT_TRANSITION_OPTIONS, FxCanvas, MOTION_OPTIONS, QUIZ_FX_CSS,
  QuizOption, WRONG_ANIMATION_OPTIONS, WRONG_TRANSITION_OPTIONS, normalizedDelay, resolveMotion,
} from './quizFx.jsx';

const ICONS = {
  pop: Zap, glow: Sun, slide: Sparkles, shake: Vibrate, nudge: ArrowDownToLine, flash: Droplet,
  mixed: PartyPopper, confetti: PartyPopper, stars: Star, badges: Medal,
  shatter: Shapes, dissolve: Droplets, fly: MoveUp, fade: CircleDashed, none: Ban,
  full: Sparkles, soft: Droplet, off: Ban, system: Smartphone,
};
// Faqat "slide" id'si turli kontekstda turli ma'no beradi — o'tishda "siljish":
const TRANSITION_ICON_OVERRIDE = { slide: MoveLeft };

const alpha = (hex, a) => `${hex}${a}`;

function Group({ title, hint, children }) {
  return (
    <section className="space-y-2">
      <div>
        <div className="text-[13px] font-bold" style={{ ...fontBody, color: C.ink }}>{title}</div>
        {hint && <p className="mt-0.5 text-[11.5px] leading-4" style={{ ...fontBody, color: C.inkSoft }}>{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Switch({ on }) {
  return (
    <span aria-hidden="true" className="relative h-[30px] w-[52px] shrink-0 rounded-full" style={{ background: on ? C.cover : C.rule, transition: 'background-color .22s' }}>
      <span className="absolute top-[3px] h-6 w-6 rounded-full shadow" style={{ left: 3, background: '#fff', transform: on ? 'translateX(22px)' : 'translateX(0)', transition: 'transform .26s cubic-bezier(.3,1.3,.5,1)' }} />
    </span>
  );
}

function SwitchRow({ icon: Icon, title, desc, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-[68px] w-full items-center gap-3 rounded-2xl border p-3 text-left active:scale-[.99]" style={{ background: C.surface, borderColor: checked ? alpha(C.cover, '55') : C.rule, transition: 'border-color .2s, transform .12s', WebkitTapHighlightColor: 'transparent' }}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: checked ? alpha(C.cover, '1F') : C.paper, color: checked ? C.cover : C.inkSoft, transition: 'background-color .2s, color .2s' }}><Icon size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold leading-tight" style={{ ...fontBody, color: C.ink }}>{title}</span>
        {desc && <span className="mt-0.5 block text-[12px] leading-[16px]" style={{ ...fontBody, color: C.inkSoft }}>{desc}</span>}
      </span>
      <Switch on={checked} />
    </button>
  );
}

function RoundButton({ onClick, disabled, label, children }) {
  return <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border active:scale-95 disabled:opacity-35" style={{ color: C.ink, background: C.paper, borderColor: C.rule, transition: 'transform .1s', WebkitTapHighlightColor: 'transparent' }}>{children}</button>;
}

function StepperRow({ label, display, onDec, onInc, decDisabled, incDisabled }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border p-2.5 pl-3.5" style={{ background: C.surface, borderColor: C.rule }}>
      <span className="text-[13.5px] font-semibold" style={{ ...fontBody, color: C.ink }}>{label}</span>
      <div className="flex items-center gap-1.5">
        <RoundButton onClick={onDec} disabled={decDisabled} label={`${label}: kamaytirish`}><Minus size={18} /></RoundButton>
        <span className="min-w-[58px] text-center text-[15px] font-bold tabular-nums" style={{ ...fontMono, color: C.ink }}>{display}</span>
        <RoundButton onClick={onInc} disabled={incDisabled} label={`${label}: oshirish`}><Plus size={18} /></RoundButton>
      </div>
    </div>
  );
}

/** Raqam maydoni: o‘chirib qayta yozish mumkin (qoralama matn), blur'da to‘g‘rilanadi. */
export function NumberField({ value, min, max, onChange, label }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  const clamp = (n) => Math.max(min, Math.min(max, n));
  function commit(next) { onChange(clamp(next)); }
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border p-2.5 pl-3.5" style={{ background: C.surface, borderColor: C.rule }}>
      <span className="text-[13.5px] font-semibold" style={{ ...fontBody, color: C.ink }}>{label}<span className="ml-1.5 text-[11px] font-normal" style={{ color: C.inkSoft }}>{min}–{max}</span></span>
      <div className="flex items-center gap-1.5">
        <RoundButton onClick={() => commit(value - 1)} disabled={value <= min} label={`${label}: kamaytirish`}><Minus size={18} /></RoundButton>
        <input
          type="text" inputMode="numeric" pattern="[0-9]*" aria-label={label} value={draft}
          maxLength={String(max).length}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, String(max).length);
            setDraft(digits);
            if (digits !== '' && Number(digits) >= min) commit(Number(digits));
          }}
          onBlur={() => { if (draft === '' || Number(draft) < min) { setDraft(String(value)); } else { commit(Number(draft)); setDraft(String(clamp(Number(draft)))); } }}
          className="h-11 w-[64px] rounded-xl border text-center text-[16px] font-bold outline-none focus:ring-2"
          style={{ ...fontMono, color: C.ink, background: C.paper, borderColor: C.rule, ['--tw-ring-color']: alpha(C.cover, '66') }}
        />
        <RoundButton onClick={() => commit(value + 1)} disabled={value >= max} label={`${label}: oshirish`}><Plus size={18} /></RoundButton>
      </div>
    </div>
  );
}

function ChoiceGrid({ options, value, onChange, cols = 3, transition = false }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {options.map((option) => {
        const active = value === option.id;
        const Icon = (transition && TRANSITION_ICON_OVERRIDE[option.id]) || option.icon || ICONS[option.id] || Sparkles;
        return (
          <button key={option.id} type="button" aria-pressed={active} onClick={() => onChange(option.id)} className="relative flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl border-[1.5px] px-1.5 py-2 active:scale-[.97]" style={{ background: active ? alpha(C.cover, '12') : C.surface, borderColor: active ? C.cover : C.rule, color: C.ink, transition: 'background-color .2s, border-color .2s, transform .12s', WebkitTapHighlightColor: 'transparent' }}>
            <span className="grid h-9 w-9 place-items-center rounded-full" style={{ background: active ? C.cover : C.paper, color: active ? '#fff' : C.inkSoft, transition: 'background-color .2s, color .2s' }}><Icon size={18} /></span>
            <span className="text-center text-[11.5px] font-semibold leading-tight" style={{ ...fontBody }}>{option.title}</span>
            {option.detail && <span className="-mt-1 text-center text-[10.5px] leading-tight" style={{ color: C.inkSoft }}>{option.detail}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Effekt ko‘rinishi — "Sinab ko‘rish"                                 */
/* ------------------------------------------------------------------ */
function FxPreview({ values, fxRef, pal }) {
  const [demo, setDemo] = useState({ kind: 'ok', tick: 0 });
  function play(kind) {
    setDemo((current) => ({ kind, tick: current.tick + 1 }));
    if (kind === 'ok') fxRef.current?.cannon({ style: values.celebrationStyle || 'mixed' });
  }
  const state = demo.tick === 0 ? 'idle' : demo.kind === 'ok' ? 'correct' : 'wrong';
  return (
    <div className="rounded-2xl border p-3" style={{ background: C.paper, borderColor: C.rule }}>
      <div className="mb-2 text-[12px] font-semibold" style={{ ...fontBody, color: C.inkSoft }}>Sinab ko‘rish</div>
      <QuizOption key={demo.tick} letter="B" state={state} anim={state === 'correct' ? values.correctAnimation : values.wrongAnimation} pal={pal} fontSize={15} disabled>Namuna javob varianti</QuizOption>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => play('ok')} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold text-white active:scale-[.97]" style={{ background: 'var(--fx-ok)', transition: 'transform .1s' }}><Play size={15} fill="currentColor" />To‘g‘ri javob</button>
        <button type="button" onClick={() => play('bad')} className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold text-white active:scale-[.97]" style={{ background: 'var(--fx-bad)', transition: 'transform .1s' }}><Play size={15} fill="currentColor" />Xato javob</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Matn kattaligi                                                     */
/* ------------------------------------------------------------------ */
/** Surish paytida faqat namuna o‘zgaradi; test qo‘yib yuborilganda bir marta yangilanadi. */
function FontSizeControl({ value, onCommit }) {
  const [draft, setDraft] = useState(() => Math.round(value * 100));
  const pendingRef = useRef(null);
  const timerRef = useRef(0);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;

  function flush() {
    clearTimeout(timerRef.current);
    if (pendingRef.current === null) return;
    const next = pendingRef.current;
    pendingRef.current = null;
    commitRef.current?.(next / 100);
  }
  function change(next) {
    setDraft(next);
    pendingRef.current = next;
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, 400);
  }
  useEffect(() => flush, []);

  return (
    <Group title="Matn kattaligi" hint={`${draft}%`}>
      <div className="rounded-2xl border p-3" style={{ background: C.surface, borderColor: C.rule }}>
        <div className="mb-2 flex h-[52px] items-center overflow-hidden leading-snug" style={{ ...fontBody, color: C.ink, fontWeight: 500, fontSize: `${Math.round(18 * draft / 100)}px` }}>Namuna savol matni shunday ko‘rinadi</div>
        <input type="range" min={70} max={130} step={5} value={draft} onChange={(event) => change(Number(event.target.value))} onPointerUp={flush} onKeyUp={flush} onBlur={flush} aria-label="Matn kattaligi" className="h-8 w-full" style={{ accentColor: C.cover, touchAction: 'none' }} />
      </div>
    </Group>
  );
}

/* ------------------------------------------------------------------ */
/*  Asosiy panel                                                       */
/* ------------------------------------------------------------------ */
const QUESTION_MODES = [
  { id: 'all', title: 'Hammasi', icon: ListChecks },
  { id: 'random', title: 'Tasodifiy', icon: Shuffle },
  { id: 'first', title: 'Dastlabki', icon: ArrowUpToLine },
  { id: 'split', title: 'Qismlarga', icon: LayoutGrid },
];

/**
 * values — joriy sozlamalar, onChange(patch) — o‘zgarishlar.
 * questions — { total } berilsa "Savollar" bo‘limi ham chiqadi (test boshlanishidan oldin).
 */
export default function QuizSettingsPanel({ values, onChange, questions, theme, onToggleTheme, onFontScale, reelsBg, onReelsBg, initialTab }) {
  const tabs = [
    ...(questions ? [{ id: 'questions', title: 'Savollar', icon: ListOrdered }] : []),
    { id: 'style', title: 'Uslub', icon: LayoutList },
    { id: 'answer', title: 'Javob', icon: CheckCircle2 },
    { id: 'flow', title: 'O‘tish', icon: Timer },
    { id: 'fx', title: 'Effekt', icon: Sparkles },
  ];
  const [tab, setTab] = useState(initialTab && tabs.some((item) => item.id === initialTab) ? initialTab : tabs[0].id);
  const tabIndex = Math.max(0, tabs.findIndex((item) => item.id === tab));
  const motion = resolveMotion(values.motion || 'full');
  const fxRef = useRef(null);
  const pal = { ink: C.ink, soft: C.inkSoft, surface: C.surface, paper: C.paper, rule: C.rule, accent: C.cover };
  const fontScale = Number(values.fontScale) || 0.85;
  const delayIndex = (key, fallback) => Math.max(0, AUTO_ADVANCE_DELAYS.indexOf(normalizedDelay(values[key], fallback)));
  const setDelay = (key, fallback, step) => { const next = Math.max(0, Math.min(AUTO_ADVANCE_DELAYS.length - 1, delayIndex(key, fallback) + step)); onChange({ [key]: AUTO_ADVANCE_DELAYS[next] }); };
  const total = questions?.total || 0;
  const mode = values.mode || 'all';
  const partsTotal = Math.max(2, Math.min(total || 2, Number(values.partsTotal) || 2));

  return (
    <div className="quiz-fx-root" data-theme={theme} data-motion={motion}>
      <style>{QUIZ_FX_CSS}</style>
      <FxCanvas ref={fxRef} level={motion} />
      <div role="tablist" aria-label="Sozlamalar bo‘limlari" className="relative grid rounded-2xl border p-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`, background: C.surface, borderColor: C.rule }}>
        <span aria-hidden="true" className="absolute bottom-1 left-1 top-1 rounded-xl" style={{ width: `calc((100% - 8px) / ${tabs.length})`, transform: `translateX(${tabIndex * 100}%)`, background: C.cover, transition: 'transform .3s cubic-bezier(.3,1.1,.5,1)' }} />
        {tabs.map((item) => {
          const active = item.id === tab;
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" role="tab" aria-selected={active} onClick={() => setTab(item.id)} className="relative z-10 flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl" style={{ ...fontBody, color: active ? '#fff' : C.inkSoft, transition: 'color .2s', WebkitTapHighlightColor: 'transparent' }}>
              <Icon size={19} />
              <span className="text-[11px] font-bold leading-none">{item.title}</span>
            </button>
          );
        })}
      </div>

      <div key={tab} role="tabpanel" className="quiz-tab-in mt-4 space-y-5">
        {tab === 'questions' && questions && <>
          <Group title="Qaysi savollar ishlansin?" hint={`Bu testda jami ${total} ta savol bor.`}>
            <ChoiceGrid cols={2} value={mode} onChange={(id) => onChange({ mode: id })} options={QUESTION_MODES.filter((item) => item.id !== 'split' || total > 1)} />
          </Group>
          {(mode === 'random' || mode === 'first') && <NumberField label="Savollar soni" min={1} max={Math.max(1, total)} value={Math.max(1, Math.min(total, Number(values.count) || 5))} onChange={(count) => onChange({ count })} />}
          {mode === 'split' && <div className="space-y-2">
            <NumberField label="Qismlar soni" min={2} max={Math.max(2, total)} value={partsTotal} onChange={(next) => onChange({ partsTotal: next, partIndex: Math.min(Number(values.partIndex) || 1, next) })} />
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Qism tanlash" style={{ scrollbarWidth: 'none' }}>
              {Array.from({ length: Math.min(partsTotal, 60) }, (_, i) => i + 1).map((part) => {
                const active = (Number(values.partIndex) || 1) === part;
                return <button key={part} type="button" role="radio" aria-checked={active} onClick={() => onChange({ partIndex: part })} className="min-h-11 min-w-[64px] shrink-0 rounded-xl border px-3 text-[13px] font-bold" style={{ ...fontMono, color: active ? '#fff' : C.ink, background: active ? C.cover : C.surface, borderColor: active ? C.cover : C.rule, transition: 'background-color .2s' }}>{part}-qism</button>;
              })}
            </div>
          </div>}
          <SwitchRow icon={Shuffle} title="Savollarni aralashtirish" desc="Har safar savollar tartibi o‘zgaradi." checked={!!values.shuffle} onChange={(shuffle) => onChange({ shuffle })} />
        </>}

        {tab === 'style' && <>
          <Group title="Ishlash uslubi">
            <ChoiceGrid cols={2} value={values.viewMode === 'reels' ? 'reels' : 'list'} onChange={(viewMode) => onChange({ viewMode })} options={[{ id: 'list', title: 'Ro‘yxat', detail: 'Savollar ketma-ket', icon: LayoutList }, { id: 'reels', title: 'Reels', detail: 'Surib o‘tiladi', icon: GalleryVertical }]} />
          </Group>
          <Group title="Rang rejimi">
            <ChoiceGrid cols={2} value={theme === 'dark' ? 'dark' : 'light'} onChange={(id) => { if ((id === 'dark') !== (theme === 'dark')) onToggleTheme?.(); }} options={[{ id: 'light', title: 'Kunduzgi', icon: Sun }, { id: 'dark', title: 'Tungi', icon: Moon }]} />
          </Group>
          <FontSizeControl value={fontScale} onCommit={onFontScale} />
          {values.viewMode === 'reels' && onReelsBg && <Group title="Reels foni">
            <ChoiceGrid cols={2} value={reelsBg} onChange={onReelsBg} options={[{ id: 'photo', title: 'Rasmli', icon: Sparkles }, { id: 'gradient', title: 'Rangli', icon: Droplet }]} />
          </Group>}
        </>}

        {tab === 'answer' && <>
          <SwitchRow icon={CheckCircle2} title="Javobni darhol ko‘rsatish" desc="Variantni bosishingiz bilan to‘g‘ri yoki xato ekani bilinadi." checked={!!values.immediate} onChange={(immediate) => onChange({ immediate })} />
          <SwitchRow icon={Lightbulb} title="Motivatsiya va seriya" desc="Ketma-ket to‘g‘ri javoblar seriyasi va qisqa rag‘bat xabarlari." checked={!!values.adaptiveFeedback} onChange={(adaptiveFeedback) => onChange({ adaptiveFeedback })} />
          {!values.immediate && values.adaptiveFeedback && <p className="rounded-xl px-3 py-2 text-[12px] leading-4" style={{ ...fontBody, color: C.inkSoft, background: C.paper }}>Seriya ishlashi uchun “Javobni darhol ko‘rsatish” yoqilgan bo‘lishi kerak.</p>}
        </>}

        {tab === 'flow' && <>
          <SwitchRow icon={ArrowDownToLine} title="Avtomatik keyingisiga o‘tish" desc="Javob berganingizdan so‘ng keyingi savol o‘zi ochiladi." checked={!!values.autoScroll} onChange={(autoScroll) => onChange({ autoScroll })} />
          {values.autoScroll ? <Group title="Kutish vaqti" hint="Javobni ko‘rib olishingiz uchun beriladigan vaqt.">
            <div className="space-y-2">
              <StepperRow label="To‘g‘ri javobdan keyin" display={`${normalizedDelay(values.autoAdvanceCorrectSeconds, 2)} s`} onDec={() => setDelay('autoAdvanceCorrectSeconds', 2, -1)} onInc={() => setDelay('autoAdvanceCorrectSeconds', 2, 1)} decDisabled={delayIndex('autoAdvanceCorrectSeconds', 2) === 0} incDisabled={delayIndex('autoAdvanceCorrectSeconds', 2) === AUTO_ADVANCE_DELAYS.length - 1} />
              <StepperRow label="Xato javobdan keyin" display={`${normalizedDelay(values.autoAdvanceWrongSeconds, 3)} s`} onDec={() => setDelay('autoAdvanceWrongSeconds', 3, -1)} onInc={() => setDelay('autoAdvanceWrongSeconds', 3, 1)} decDisabled={delayIndex('autoAdvanceWrongSeconds', 3) === 0} incDisabled={delayIndex('autoAdvanceWrongSeconds', 3) === AUTO_ADVANCE_DELAYS.length - 1} />
            </div>
          </Group> : <p className="rounded-xl px-3 py-2.5 text-[12.5px] leading-[17px]" style={{ ...fontBody, color: C.inkSoft, background: C.paper }}>O‘chiq: keyingi savolga o‘zingiz surib o‘tasiz.</p>}
        </>}

        {tab === 'fx' && <>
          <FxPreview values={values} fxRef={fxRef} pal={pal} />
          <Group title="To‘g‘ri javob effekti"><ChoiceGrid cols={4} value={values.correctAnimation || 'pop'} onChange={(correctAnimation) => onChange({ correctAnimation })} options={CORRECT_ANIMATION_OPTIONS} /></Group>
          <Group title="Xato javob effekti"><ChoiceGrid cols={4} value={values.wrongAnimation || 'shake'} onChange={(wrongAnimation) => onChange({ wrongAnimation })} options={WRONG_ANIMATION_OPTIONS} /></Group>
          <Group title="Tabrik zarralari" hint="To‘g‘ri javobda ekranning ikki chetidan otiladi."><ChoiceGrid cols={5} value={values.celebrationStyle || 'mixed'} onChange={(celebrationStyle) => onChange({ celebrationStyle })} options={CELEBRATION_STYLE_OPTIONS} /></Group>
          <Group title="To‘g‘ri javobdan keyingi o‘tish" hint="Javob berilgan savol shu uslubda o‘tib ketadi."><ChoiceGrid cols={5} transition value={values.correctTransition || 'shatter'} onChange={(correctTransition) => onChange({ correctTransition })} options={CORRECT_TRANSITION_OPTIONS} /></Group>
          <Group title="Xato javobdan keyingi o‘tish"><ChoiceGrid cols={4} transition value={values.wrongTransition || 'fade'} onChange={(wrongTransition) => onChange({ wrongTransition })} options={WRONG_TRANSITION_OPTIONS} /></Group>
          <Group title="Harakat darajasi" hint="“Tizim” — telefon sozlamasiga qaraydi. Telefonda animatsiya o‘chirilgan bo‘lsa, “To‘liq”ni tanlang."><ChoiceGrid cols={4} value={values.motion || 'full'} onChange={(next) => onChange({ motion: next })} options={MOTION_OPTIONS} /></Group>
        </>}
      </div>
    </div>
  );
}
