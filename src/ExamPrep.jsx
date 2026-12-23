import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from './supabaseClient';
import { words, range, sentences, localParts, parseQuestions, compare, fromAI } from './examLogic.js';
import './exam.css';

const KEY = 'upc_exam_v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const STAGES = ['O‘qish', 'Matndan topish', 'Test', 'Yozish', 'Imtihon'];
const stars = (s = 0) => '★'.repeat(s >= 9 ? 3 : s >= 7 ? 2 : s >= 5 ? 1 : 0).padEnd(3, '☆');
const today = () => new Date().toLocaleDateString('sv');
const percent = (l) => l.length ? Math.round(l.reduce((a, q) => a + (q.best >= 8 ? 5 : q.stage || 0), 0) / (l.length * 5) * 100) : 0;
const ai = async (body) => {
  const { data, error } = await supabase.functions.invoke('exam-ai', { body });
  if (error || data?.error) throw new Error('ai');
  return data;
};

// Barmoq bilan surib yoki birinchi va oxirgi so‘zni bosib belgilash
function Words({ text, marks, onPick }) {
  const [a, setA] = useState(null);
  const at = (e) => { const i = document.elementFromPoint(e.clientX, e.clientY)?.dataset?.w; return i == null ? null : +i; };
  const done = (x, y) => { setA(null); onPick(Math.min(x, y), Math.max(x, y)); };
  return (
    <p className="ex-text"
      onPointerDown={(e) => { const i = at(e); if (i == null) return; e.target.releasePointerCapture?.(e.pointerId); if (a != null) done(a, i); else setA(i); }}
      onPointerUp={(e) => { const i = at(e); if (a != null && i != null && i !== a) done(a, i); }}>
      {words(text).map((w, i) => {
        const m = marks.find((m) => i >= m.from && i <= m.to);
        return <span key={`${i}-${m?.color || ''}`} data-w={i} className={`${m ? 'ex-mark ex-' + m.color : ''} ${a === i ? 'ex-start' : ''}`} style={m ? { animationDelay: `${(i - m.from) * 45}ms` } : undefined}>{w} </span>;
      })}
    </p>
  );
}

function Read({ q, save, next }) {
  const [sel, setSel] = useState(null), [left, setLeft] = useState(null), [size, setSize] = useState(18), [edit, setEdit] = useState(null);
  useEffect(() => { if (left > 0) { const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); } }, [left]);
  const marks = q.marks || [];
  const mark = (color) => { save({ marks: [{ from: sel[0], to: sel[1], color }, ...marks] }); setSel(null); };
  const note = (t) => { save({ notes: [...(q.notes || []), t] }); setSel(null); };
  if (edit != null) return <><textarea rows="14" value={edit} onChange={(e) => setEdit(e.target.value)} /><button className="ex-go" onClick={() => { if (edit.trim()) save({ a: edit.trim(), marks: [], parts: null, stage: 0 }); setEdit(null); }}>Saqlash</button></>;
  return <>
    <div className="ex-tools">
      {[2, 3, 5].map((m) => <button key={m} onClick={() => setLeft(m * 60)}>{m} daq</button>)}
      {left != null && <b>{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Vaqt tugadi'}</b>}
      <button onClick={() => setSize(size >= 24 ? 16 : size + 2)}>Aa</button>
      <button onClick={() => setEdit(q.a)}>Tahrirlash</button>
    </div>
    <div style={{ fontSize: size }}><Words text={q.a} marks={sel ? [{ from: sel[0], to: sel[1], color: 'sel' }, ...marks] : marks} onPick={(x, y) => setSel([x, y])} /></div>
    {sel && <div className="ex-tools ex-float">
      {['yellow', 'green', 'pink'].map((c) => <button key={c} aria-label={c} className={`ex-dot ex-${c}`} onClick={() => mark(c)} />)}
      <button onClick={() => note(words(q.a).slice(sel[0], sel[1] + 1).join(' '))}>Qaydga</button>
      <button onClick={() => note(`${q.q}\n${q.a}`)}>Savol va matn qaydga</button>
      <button onClick={() => setSel(null)}>Yopish</button>
    </div>}
    {!!q.notes?.length && <details><summary>Qaydlarim ({q.notes.length})</summary>{q.notes.map((n, i) => <p key={i} className="ex-note">{n}</p>)}</details>}
    <button className="ex-go" onClick={next}>O‘qib bo‘ldim</button>
  </>;
}

function Find({ q, parts, next }) {
  const [n, setN] = useState(0), [marks, setMarks] = useState(null);
  const p = parts[n], target = range(q.a, p.quote);
  const pick = (from, to) => {
    if (marks) return;
    const overlap = Math.max(0, Math.min(to, target[1]) - Math.max(from, target[0]) + 1);
    const ok = overlap / (Math.max(to, target[1]) - Math.min(from, target[0]) + 1) >= 0.7;
    setMarks(ok ? [{ from, to, color: 'green' }] : [{ from: target[0], to: target[1], color: 'green' }, { from, to, color: 'red' }]);
  };
  // red ustun turishi uchun teskari tartib
  return <>
    <h3>{p.q}</h3><small>{n + 1}/{parts.length}. Barmoqni yurgizing yoki birinchi va oxirgi so‘zni bosing.</small>
    <Words text={q.a} marks={marks ? [...marks].reverse() : []} onPick={pick} />
    {marks && <button className="ex-go" onClick={() => { setMarks(null); n + 1 < parts.length ? setN(n + 1) : next(); }}>Davom etish</button>}
  </>;
}

function Quiz({ parts, next }) {
  const [list] = useState(() => parts.map((p) => ({ ...p, opts: [p.quote, ...parts.map((x) => x.quote).filter((x) => x !== p.quote).sort(() => Math.random() - 0.5).slice(0, 2)].sort(() => Math.random() - 0.5) })));
  const [queue, setQueue] = useState(list), [pick, setPick] = useState(null), [streak, setStreak] = useState(0);
  const p = queue[0];
  const go = () => { const rest = pick === p.quote ? queue.slice(1) : [...queue.slice(1), p]; setPick(null); rest.length ? setQueue(rest) : next(); };
  return <>
    <div className="ex-streak">🔥 {streak} ketma-ket <span>{queue.length} ta qoldi</span></div>
    <h3>{p.q.replace('matndan to‘liq belgilang', 'davomini tanlang')}</h3>
    {p.opts.map((o) => <button key={o} disabled={!!pick} className={`ex-opt ${pick && o === p.quote ? 'ok' : pick === o ? 'bad' : ''}`} onClick={() => { setPick(o); setStreak(o === p.quote ? streak + 1 : 0); }}>{o}</button>)}
    {pick && <><p>{pick === p.quote ? 'To‘g‘ri, shunday davom eting!' : <>Matnda shunday: <mark>{p.quote}</mark> Bu savol yana qaytadi.</>}</p><button className="ex-go" onClick={go}>Davom etish</button></>}
  </>;
}

function Write({ q, final, onScore, next }) {
  const [v, setV] = useState(''), [res, setRes] = useState(null), [busy, setBusy] = useState(false), [warn, setWarn] = useState('');
  const check = async () => {
    setBusy(true);
    let r;
    try { r = final ? fromAI(q.a, v, await ai({ mode: 'grade', question: q.q, sentences: sentences(q.a), student: v })) : compare(q.a, v); }
    catch { r = compare(q.a, v); setWarn('AI ulanmadi (kirish yoki internetni tekshiring). Baho kalit so‘zlar bo‘yicha, mazmun tekshirilmadi.'); }
    setRes(r); setBusy(false); if (final) onScore(r.score);
  };
  return <>
    <h3>{q.q}</h3>
    <textarea rows="9" value={v} disabled={!!res} onChange={(e) => setV(e.target.value)} placeholder="Matnga qaramay yozing" />
    {!res ? <button className="ex-go" disabled={busy || v.trim().length < 15} onClick={check}>{busy ? 'Tekshirilmoqda…' : 'Tekshirish'}</button> : <>
      <div className="ex-score">{res.score}/10 <span>{stars(res.score)}</span></div>
      <p>{res.score >= 9 ? 'Ajoyib! Imtihon oluvchiga qo‘shimcha savol qolmadi.' : res.score >= 8 ? 'Zo‘r, o‘tdingiz. Sariq joylarni yana bir ko‘rib qo‘ying.' : res.score >= 5 ? 'Skelet bor, endi go‘sht qo‘shamiz: qizil gaplarni o‘qing.' : 'Hozircha mavzu qochib yuribdi. Yana bir o‘qib, tutib olamiz.'}</p>
      {warn && <p className="ex-note">{warn}</p>}
      <p className="ex-text">{res.list.map((x, i) => <span key={i} className={`ex-mark ex-${x.status === 'full' ? 'green' : x.status === 'partial' ? 'yellow' : 'red'}`} style={{ animationDelay: `${i * 250}ms` }}>{x.s} </span>)}</p>
      {res.errors.map((e, i) => <p key={i} className="ex-note">Siz: «{e.student_quote}»<br />Matnda: <mark>{sentences(q.a)[e.i]}</mark></p>)}
      {final && res.score < 8 && <button className="ex-go" onClick={() => { setRes(null); setV(''); }}>Qayta yozish</button>}
      {(!final || res.score >= 8) && <button className="ex-go" onClick={next}>{final ? 'Keyingi bosqich ochildi' : 'Imtihonga o‘tish'}</button>}
    </>}
  </>;
}

export default function ExamPrep() {
  const [list, setList] = useState(load), [open, setOpen] = useState(false), [id, setId] = useState(null), [stage, setStage] = useState(0), [raw, setRaw] = useState(''), [busy, setBusy] = useState(false);
  const top = useRef(null);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { alert('Xotira to‘ldi, saqlanmadi.'); } }, [list]);
  useEffect(() => { top.current?.scrollTo(0, 0); }, [id, stage]);
  const q = list.find((x) => x.id === id);
  const save = (patch) => setList((l) => l.map((x) => x.id === id ? { ...x, ...patch } : x));
  const go = (s) => { save({ stage: Math.max(q.stage || 0, s) }); setStage(s); };
  const add = () => {
    const { items, total } = parseQuestions(raw);
    if (!items.length) return alert('Savollar “1. Savol” yoki “### Savol” ko‘rinishida, javob keyingi qatordan bo‘lsin.');
    alert(`${total} ta savol o‘qildi, ${items.length} ta mavzu qo‘shildi.`);
    setList([...list, ...items.map((x, i) => ({ ...x, id: `${Date.now()}-${i}` }))]); setRaw('');
  };
  const study = async () => {
    if (!q.parts) {
      setBusy(true);
      let parts = [];
      try { parts = (await ai({ mode: 'parts', question: q.q, text: q.a })).parts.filter((p) => p.q && p.quote && range(q.a, p.quote)); } catch { /* oddiy usul */ }
      save({ parts: parts.length > 1 ? parts : localParts(q.a) }); setBusy(false);
    }
    go(1);
  };
  const due = (x) => x.best >= 8 && x.due <= today();
  const daily = [...list.filter(due), ...list.filter((x) => !(x.best >= 8))].slice(0, 5);
  const score = (s) => { const reps = s >= 8 ? (q.reps || 0) + 1 : 0; const d = new Date(); d.setDate(d.getDate() + ([1, 1, 3, 7][Math.min(reps, 3)])); save({ best: s >= 8 ? Math.max(s, q.best || 0) : s, reps, due: d.toLocaleDateString('sv'), stage: 4 }); };
  const card = (x) => <button key={x.id} className={`ex-tile ${x.best >= 8 ? 'ok' : x.stage ? 'mid' : ''}`} onClick={() => { setId(x.id); setStage(0); }}><i>{list.indexOf(x) + 1}</i><span>{x.q}</span><em>{due(x) ? 'Takrorlang' : stars(x.best)}</em></button>;
  return <>
    <button className="ex ex-hero" onClick={() => setOpen(true)}>
      <b>Yozma imtihon mashqi</b><span>{percent(list)}% tayyor</span>
      <progress max="100" value={percent(list)} /><span>{list.length ? 'Davom etish' : 'Boshlash'}</span>
    </button>
    {open && createPortal(<div className="ex ex-screen" ref={top}>
      <header><button onClick={() => q ? setId(null) : setOpen(false)}>← Orqaga</button>{q && <b>{STAGES[stage]}</b>}</header>
      {!q ? <>
        <div className="ex-score">{percent(list)}% <span>{list.filter((x) => x.best >= 8).length}/{list.length} savol o‘zlashtirildi</span></div>
        {!!daily.length && <><h3>Bugungi 5 ta</h3>{daily.map(card)}</>}
        {!!list.length && <details><summary>Barcha savollar</summary>{list.map(card)}</details>}
        <details open={!list.length}><summary>Savol qo‘shish</summary>
          <textarea rows="8" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={'1. Savol matni\nJavob matni\n\n2. Keyingi savol\nJavob matni'} />
          <input type="file" accept=".txt" onChange={(e) => e.target.files[0]?.text().then(setRaw)} />
          <button className="ex-go" onClick={add}>Qo‘shish</button></details>
      </> : <>
        <nav>{STAGES.map((s, i) => <button key={s} aria-label={s} className={i <= stage ? 'on' : ''} disabled={i > (q.stage || 0)} onClick={() => setStage(i)} />)}</nav>
        {stage === 0 && <><h2>{q.q}</h2><Read key={q.id} q={q} save={save} next={study} />{busy && <p>Topshiriqlar tayyorlanmoqda…</p>}</>}
        {stage === 1 && <Find q={q} parts={q.parts} next={() => go(2)} />}
        {stage === 2 && <Quiz parts={q.parts} next={() => go(3)} />}
        {stage === 3 && <Write key="w" q={q} next={() => go(4)} />}
        {stage === 4 && <Write key="f" q={q} final onScore={score} next={() => setId(null)} />}
      </>}
    </div>, document.body)}
  </>;
}
