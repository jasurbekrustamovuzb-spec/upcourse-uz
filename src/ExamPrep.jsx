import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavContext } from './App.jsx';
import { supabase } from './supabaseClient';
import { words, range, makeParts, compare, fromAI } from './examLogic';
import seeds from './falsafaQuestions.json';
import './exam.css';

const KEY = 'upc_exam_v2';
const STAGES = ['O‘qish', 'Matndan topish', 'Test', 'Yozish', 'Imtihon'];
const dateKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const stars = n => n >= 9 ? 3 : n >= 8 ? 2 : n >= 5 ? 1 : 0;
const starText = n => '★'.repeat(stars(n || 0)) + '☆'.repeat(3-stars(n || 0));
const progress = list => list.length ? Math.round(100 * list.reduce((n,q) => n + (q.mastered ? 5 : q.completed || 0), 0) / (5*list.length)) : 0;
function useAutoAdvance(active, advance, delay) {
  const callback = useRef(advance);
  callback.current = advance;
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => callback.current(), delay);
    return () => clearTimeout(timer);
  },[active,delay]);
}
function resetExerciseScroll() {
  document.querySelector('.ex-screen')?.scrollTo({top:0,behavior:'instant'});
}
function load() {
  let old = [];
  try { old = JSON.parse(localStorage.getItem(KEY) || 'null') || JSON.parse(localStorage.getItem('upc_exam_v1') || '[]'); } catch {}
  if (!Array.isArray(old)) old = [];
  const list = seeds.map(s => {
    const prior = old.find(x => x.id === s.id || (x.q === s.q && x.a === s.a));
    return { ...s, ...prior, id: s.id, number: s.number, completed: prior?.completed ?? prior?.stage ?? 0, mastered: !!(prior?.mastered || prior?.best >= 8) };
  });
  for (const x of old) if (x.q && x.a && !list.some(s => s.id === x.id || (s.q === x.q && s.a === x.a))) list.push({ ...x, completed: x.completed ?? x.stage ?? 0, mastered: !!(x.mastered || x.best >= 8) });
  return list;
}
function MarkText({ text, marks = [], onPick, allowSingle = false }) {
  const root = useRef(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const [preview,setPreview] = useState(null);
  const [charPreview,setCharPreview] = useState(null);
  useEffect(() => {
    const el = root.current;
    if (!el || !pickRef.current) return;
    let anchor = null, drag = null, timer = null, lastTap = null;
    const point = (x,y) => {
      const hit = document.elementFromPoint(x,y);
      const word = hit?.closest('[data-ex-word]');
      if (word && el.contains(word)) return Number(word.dataset.exWord);
      const caret = document.caretRangeFromPoint?.(x,y);
      const node = caret?.startContainer;
      const near = node?.parentElement?.closest('[data-ex-word]') ||
        (node?.nextSibling?.nodeType === 1 ? node.nextSibling.closest('[data-ex-word]') : null) ||
        (node?.previousSibling?.nodeType === 1 ? node.previousSibling.closest('[data-ex-word]') : null);
      return near && el.contains(near) ? Number(near.dataset.exWord) : null;
    };
    const show = (a,b) => { if (a != null && b != null) setPreview([Math.min(a,b),Math.max(a,b)]); };
    const charAt = (x,y) => {
      const caret = document.caretRangeFromPoint?.(x,y);
      const span = caret?.startContainer?.parentElement?.closest('[data-ex-offset]');
      if (span && el.contains(span)) {
        const range = document.createRange();
        range.selectNodeContents(span);
        try { range.setEnd(caret.startContainer,caret.startOffset); } catch { return null; }
        return Number(span.dataset.exOffset)+range.toString().length;
      }
      const i = point(x,y), word = i == null ? null : el.querySelector('[data-ex-word="'+i+'"]');
      if (!word) return null;
      const rect=word.getBoundingClientRect();
      return Number(word.dataset.exOffset)+(x > rect.left+rect.width/2 ? word.textContent.length : 0);
    };
    const commit = (a,b) => {
      if (a == null || b == null) return;
      pickRef.current?.(Math.min(a,b),Math.max(a,b));
      anchor = null; setPreview(null); setCharPreview(null);
    };
    const clear = () => { if (timer != null) clearTimeout(timer); timer = null; };
    const touchStart = e => {
      if (e.touches.length !== 1) return;
      clear();
      const t = e.touches[0], i = point(t.clientX,t.clientY);
      if (i == null) return;
      const now = Date.now();
      const double = lastTap && now-lastTap.time < 450 && Math.hypot(t.clientX-lastTap.x,t.clientY-lastTap.y) < 35;
      const word = el.querySelector('[data-ex-word="'+i+'"]');
      const rect = word?.getBoundingClientRect();
      const passage = el.getBoundingClientRect();
      const edge = rect && (Math.abs(t.clientX-rect.left) <= 12 || Math.abs(t.clientX-rect.right) <= 12 ||
        t.clientX-passage.left <= 18 || passage.right-t.clientX <= 18);
      drag = { start:i, end:i, x:t.clientX, y:t.clientY, charStart:charAt(t.clientX,t.clientY), active:!!(double || edge) };
      if (double || edge) {
        if (e.cancelable) e.preventDefault();
        show(i,i);
      } else {
        timer = setTimeout(() => {
          if (!drag) return;
          drag.active = true;
          show(drag.start,drag.end);
        },350);
      }
    };
    const touchMove = e => {
      if (!drag || !e.touches.length) return;
      const t = e.touches[0];
      if (!drag.active) {
        const dx=Math.abs(t.clientX-drag.x), dy=Math.abs(t.clientY-drag.y);
        if (dx > 5 && dx > dy) { clear(); drag.active=true; }
        else { if (dy > 10) clear(); return; }
      }
      if (e.cancelable) e.preventDefault();
      const i = point(t.clientX,t.clientY);
      if (i != null) { drag.end = i; show(drag.start,i); }
      if (drag.charStart != null) {
        const end=charAt(t.clientX,t.clientY);
        if (end != null) setCharPreview([Math.min(drag.charStart,end),Math.max(drag.charStart,end)]);
      }
    };
    const touchEnd = e => {
      clear();
      if (!drag) return;
      const d = drag; drag = null;
      if (d.active) {
        if (e.cancelable) e.preventDefault();
        lastTap = null;
        if (allowSingle && d.charStart != null) {
          const t=e.changedTouches[0], end=t ? charAt(t.clientX,t.clientY) : null;
          if (end != null && end !== d.charStart) {
            pickRef.current?.(Math.min(d.start,d.end),Math.max(d.start,d.end),Math.min(d.charStart,end),Math.max(d.charStart,end));
            anchor=null;setPreview(null);setCharPreview(null);return;
          }
        }
        if (d.start !== d.end || allowSingle) commit(d.start,d.end);
        else { anchor = d.start; show(anchor,anchor); }
      } else {
        const t = e.changedTouches[0];
        if (!t || Math.hypot(t.clientX-d.x,t.clientY-d.y) > 10) { setPreview(null); return; }
        lastTap = {time:Date.now(),x:d.x,y:d.y};
        if (anchor != null && anchor !== d.start) commit(anchor,d.start);
        else { anchor = d.start; show(anchor,anchor); }
      }
    };
    const cancel = () => { clear(); drag = null; setPreview(null); setCharPreview(null); };
    const mouseDown = e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const i = point(e.clientX,e.clientY);
      if (i == null) return;
      e.preventDefault(); drag = {start:i,end:i,charStart:charAt(e.clientX,e.clientY)};
      el.setPointerCapture?.(e.pointerId);
    };
    const mouseMove = e => {
      if (e.pointerType !== 'mouse' || !drag) return;
      const i = point(e.clientX,e.clientY);
      if (i != null) { drag.end = i; show(drag.start,i); }
      const end=charAt(e.clientX,e.clientY);
      if (drag.charStart != null && end != null) setCharPreview([Math.min(drag.charStart,end),Math.max(drag.charStart,end)]);
    };
    const mouseUp = e => {
      if (e.pointerType !== 'mouse' || !drag) return;
      const d = drag; drag = null;
      const i = point(e.clientX,e.clientY) ?? d.end;
      const end=charAt(e.clientX,e.clientY);
      if (allowSingle && d.charStart != null && end != null && end !== d.charStart) {
        pickRef.current?.(Math.min(d.start,i),Math.max(d.start,i),Math.min(d.charStart,end),Math.max(d.charStart,end));
        anchor=null;setPreview(null);setCharPreview(null);return;
      }
      if (i !== d.start) commit(d.start,i);
      else if (anchor != null) commit(anchor,i);
      else { anchor = i; show(i,i); }
    };
    const context = e => e.preventDefault();
    el.addEventListener('touchstart',touchStart,{passive:false});
    el.addEventListener('touchmove',touchMove,{passive:false});
    el.addEventListener('touchend',touchEnd,{passive:false});
    el.addEventListener('touchcancel',cancel);
    el.addEventListener('pointerdown',mouseDown);
    el.addEventListener('pointermove',mouseMove);
    el.addEventListener('pointerup',mouseUp);
    el.addEventListener('contextmenu',context);
    return () => {
      clear();
      el.removeEventListener('touchstart',touchStart); el.removeEventListener('touchmove',touchMove);
      el.removeEventListener('touchend',touchEnd); el.removeEventListener('touchcancel',cancel);
      el.removeEventListener('pointerdown',mouseDown); el.removeEventListener('pointermove',mouseMove);
      el.removeEventListener('pointerup',mouseUp); el.removeEventListener('contextmenu',context);
    };
  },[text,!!onPick,allowSingle]);
  const tokens = text.match(/\S+|\s+/g) || [];
  let index = -1, offset = 0;
  return <div ref={root} className={'ex-passage' + (onPick ? ' ex-selectable' : '')}>
    {tokens.map((t,k) => {
      const start=offset; offset+=t.length;
      if (/^\s+$/.test(t)) return <React.Fragment key={k}>{t}</React.Fragment>;
      const i = ++index;
      const wordMark = marks.find(x => x.fromChar == null && i >= x.from && i <= x.to);
      const pieces = Array.from({length:t.length},(_,j) => {
        const pos=start+j;
        const m=marks.find(x => x.fromChar != null && pos >= x.fromChar && pos < x.toChar);
        const active=charPreview ? pos >= charPreview[0] && pos < charPreview[1] : preview && i >= preview[0] && i <= preview[1];
        return <React.Fragment key={j}><span className={active ? 'ex-dragging' : m ? 'ex-highlight ex-'+m.color : undefined}>{t[j]}</span></React.Fragment>;
      });
      return <span key={k} data-ex-word={i} data-ex-offset={start} className={wordMark ? 'ex-highlight ex-' + wordMark.color : undefined}
        style={wordMark ? { animationDelay: (i-wordMark.from)*22 + 'ms' } : undefined}>{pieces}</span>;
    })}
  </div>;
}


function Read({ q, patch, next }) {
  const [selection,setSelection] = useState(null), [size,setSize] = useState(q.fontSize || 18);
  const [seconds,setSeconds] = useState(null), [running,setRunning] = useState(false);
  const [editing,setEditing] = useState(false), [draft,setDraft] = useState(q.a);
  const [note,setNote] = useState('');
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds(s => Math.max(0,s-1)),1000);
    return () => clearInterval(t);
  },[running]);
  useEffect(() => { if (seconds === 0) setRunning(false); },[seconds]);
  const highlight = color => { patch({ marks: [{from:selection[0],to:selection[1],fromChar:selection[2],toChar:selection[3],color}, ...(q.marks || [])] }); setSelection(null); };
  return <>
    <h2>{q.q}</h2>
    <div className="ex-toolbar">
      {[2,3,5].map(m => <button key={m} onClick={() => { setSeconds(m*60); setRunning(true); }}>{m} daq</button>)}
      {seconds != null && <button onClick={() => setRunning(!running)}>{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')} {running ? 'Ⅱ' : '▶'}</button>}
      <button aria-label="Shriftni kichraytirish" onClick={() => { const n=Math.max(14,size-2); setSize(n); patch({fontSize:n}); }}>A−</button>
      <button aria-label="Shriftni kattalashtirish" onClick={() => { const n=Math.min(30,size+2); setSize(n); patch({fontSize:n}); }}>A+</button>
      <button onClick={() => setEditing(!editing)}>Tahrirlash</button>
    </div>
    {editing ? <><textarea rows={12} value={draft} onChange={e => setDraft(e.target.value)} />
      <button className="ex-primary" disabled={!draft.trim()} onClick={() => { patch({a:draft.trim(),marks:[],completed:0,mastered:false,best:0}); setEditing(false); }}>Saqlash</button></> :
      <div className="ex-paper" style={{fontSize:size}}><MarkText text={q.a} marks={selection ? [{from:selection[0],to:selection[1],fromChar:selection[2],toChar:selection[3],color:'sel'}, ...(q.marks || [])] : q.marks} allowSingle onPick={(a,b,c,d) => setSelection([a,b,c,d])} /></div>}
    {!editing && <p className="ex-muted">Matn chetidan darhol suring. Ikki marta bosib surish ham mumkin.</p>}
    {selection && <div className="ex-toolbar ex-selection-tools">
      {['yellow','green','pink'].map(c => <button key={c} className={'ex-color ex-'+c} aria-label={{yellow:'Sariq',green:'Yashil',pink:'Pushti'}[c]} onClick={() => highlight(c)} />)}
      <button onClick={() => { setNote(selection[2] != null ? q.a.slice(selection[2],selection[3]) : words(q.a).slice(selection[0],selection[1]+1).join(' ')); setSelection(null); }}>Qaydga</button>
      <button onClick={() => setSelection(null)}>Yopish</button>
    </div>}
    <details className="ex-details"><summary>Qaydlarim ({q.notes?.length || 0})</summary>
      <textarea rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="Qayd yozing" />
      <button disabled={!note.trim()} onClick={() => { patch({notes:[...(q.notes || []),note.trim()]}); setNote(''); }}>Qaydni saqlash</button>
      {(q.notes || []).map((n,i) => <p key={i} className="ex-note">{n} <button onClick={() => patch({notes:q.notes.filter((_,j) => j !== i)})}>O‘chirish</button></p>)}
    </details>
    {!editing && <button className="ex-primary" onClick={next}>O‘qib bo‘ldim →</button>}
  </>;
}
function Find({q,parts,next,initial,checkpoint}) {
  const [n,setN] = useState(initial?.n || 0), [feedback,setFeedback] = useState(null);
  const p = parts[n], target = range(q.a,p.quote);
  useAutoAdvance(!!feedback, () => {
    checkpoint({n},n+1 < parts.length,{n:n+1});
    setFeedback(null);
    if (n+1 < parts.length) {setN(n+1);resetExerciseScroll();} else next();
  },feedback?.ok ? 1400 : 3200);
  function pick(a,b) {
    if (feedback || !target) return;
    const overlap = Math.max(0,Math.min(b,target[1])-Math.max(a,target[0])+1);
    const ok = overlap/(Math.max(b,target[1])-Math.min(a,target[0])+1) >= .7;
    setFeedback({ok, marks:ok ? [{from:a,to:b,color:'green'}] : [
      {from:target[0],to:target[1],color:'green'}, {from:a,to:b,color:'red'}]});
  }
  return <>
    <div className="ex-counter">Parcha {n+1} / {parts.length}</div>
    <h2>Matndan mos parchani toping</h2>
    <p className="ex-task">«{p.prompt || p.quote.slice(0,20)}…» fikri qayerda? To‘liq gapni belgilang.</p>
    <div className="ex-paper"><MarkText text={q.a} marks={feedback?.marks || []} onPick={pick} /></div>
    {feedback && <p className="ex-note" role="status">{feedback.ok ? 'To‘g‘ri! Gapni topdingiz.' : 'Yashil rangda kerakli parcha ko‘rsatildi.'} Keyingisiga o‘tilmoqda…</p>}
    {!feedback && <p className="ex-muted">Ikki chekka so‘zni bosing yoki barmoq bilan suring.</p>}
  </>;
}
function Quiz({parts,next,initial,checkpoint}) {
  const [queue,setQueue] = useState(() => initial?.queue || parts.map((p,i) => {
    const alternatives = [...new Set(parts.map(x => x.answer))].filter(x => x !== p.answer);
    const opts = [p.answer,...alternatives.slice(0,2)];
    const shift = i % opts.length;
    return {...p,opts:[...opts.slice(shift),...opts.slice(0,shift)]};
  }));
  const [pick,setPick] = useState(null), [streak,setStreak] = useState(initial?.streak || 0);
  const p = queue[0];
  useAutoAdvance(pick != null, () => {
    const rest=pick === p.answer ? queue.slice(1) : [...queue.slice(1),p];
    checkpoint({queue,streak},!!rest.length,{queue:rest,streak});
    setPick(null);
    if (rest.length) {setQueue(rest);resetExerciseScroll();} else next();
  },pick === p.answer ? 1400 : 3200);
  return <>
    <div className="ex-counter">🔥 {streak} ketma-ket · {queue.length} ta qoldi</div>
    <h2>Gapni davom ettiring</h2><p className="ex-task">{p.prompt} …</p>
    {p.opts.map(o => <button key={o} disabled={pick != null} className={'ex-option ' + (pick != null && o === p.answer ? 'ex-right' : pick === o ? 'ex-wrong' : '')}
      onClick={() => {setPick(o);setStreak(o === p.answer ? streak+1 : 0);}}>{o}</button>)}
    {pick != null && <p className="ex-note" role="status">{pick === p.answer ? 'To‘g‘ri!' : 'To‘g‘ri javob: ' + p.answer} · Keyingisiga o‘tilmoqda…</p>}
  </>;
}
function ShortWrite({parts,next,initial,checkpoint}) {
  const [n,setN] = useState(initial?.n || 0), [value,setValue] = useState(initial?.value || ''), [result,setResult] = useState(null);
  const p=parts[n];
  useAutoAdvance(!!result, () => {
    checkpoint({n,value},n+1 < parts.length,{n:n+1,value:''});
    if (n+1 === parts.length) next();
    else {setN(n+1);setValue('');setResult(null);resetExerciseScroll();}
  },5000);
  return <>
    <div className="ex-counter">Yozma mashq {n+1} / {parts.length}</div>
    <h2>Davomini o‘zingiz yozing</h2><p className="ex-task">{p.prompt} …</p>
    <textarea rows={4} value={value} disabled={!!result} onChange={e => {setValue(e.target.value);checkpoint({n,value:e.target.value},false);}} placeholder="Matnga qaramasdan yozing" />
    {!result ? <button className="ex-primary" disabled={!value.trim()} onClick={() => setResult(compare(p.answer,value))}>Solishtirish</button> :
      <><p className="ex-note">Manbadagi davom: <mark>{p.answer}</mark></p>
      <p role="status">Kalit so‘zlar bo‘yicha {result.score}/10. Keyingisiga o‘tilmoqda…</p></>}
  </>;
}
async function grade(q,student) {
  const { data:{session} } = await supabase.auth.getSession();
  if (!session) throw new Error('login');
  const r = await fetch('/api/exam-grade', {method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({question:q.q,text:q.a,student})});
  if (!r.ok) throw new Error(r.status === 401 ? 'login' : 'ai');
  return fromAI(q.a,student,await r.json());
}
function Final({q,finish,initial,checkpoint}) {
  const [value,setValue] = useState(initial?.value || ''), [result,setResult] = useState(initial?.result || null), [busy,setBusy] = useState(false), [error,setError] = useState('');
  async function check() {
    setBusy(true);setError('');
    try { const r=await grade(q,value);setResult(r);checkpoint({value,result:r});finish(r.score); }
    catch(e) { setError(e.message === 'login' ? 'AI tekshiruvi uchun hisobga kiring.' : 'AI hozir javob bermadi. Qayta urinib ko‘ring.'); }
    finally {setBusy(false);}
  }
  return <>
    <h2>{q.q}</h2><p className="ex-muted">Imtihon sharoitida to‘liq javob yozing.</p>
    <textarea rows={10} value={value} onChange={e => {setValue(e.target.value);checkpoint({value:e.target.value});}} disabled={!!result} placeholder="Ta’rif, asosiy fikrlar va misollarni yozing…" />
    {!result && <button className="ex-primary" disabled={busy || value.trim().length < 15} onClick={check}>{busy ? 'Tekshirilmoqda…' : 'AI bilan tekshirish'}</button>}
    {error && <p className="ex-note">{error}</p>}
    {result && <>
      <div className="ex-result">{result.score}/10 <span>{starText(result.score)}</span></div>
      <p>{result.score >= 8 ? 'Ajoyib! Asosiy fikrlar yaxshi yoritilgan.' : 'Yashil bo‘lmagan gaplarni qayta ko‘rib, javobni boyiting.'}</p>
      <div className="ex-paper">{result.list.map((x,i) => <span key={i} className={'ex-feedback ex-'+(x.status === 'full' ? 'green' : x.status === 'partial' ? 'yellow' : 'red')}>{x.s} </span>)}</div>
      {result.errors.map((e,i) => <p key={i} className="ex-note">Siz: {e.student_quote}<br/>Manba: {result.list[e.i]?.s}</p>)}
      <p className="ex-muted">AI bahosi taxminiy. Manba matni bilan solishtirib ko‘ring.</p>
      <button onClick={() => {setResult(null);checkpoint({value});}}>Qayta yozish</button>
      {result.score >= 8 && <button className="ex-primary" onClick={() => finish(result.score,true)}>Yakunlash</button>}
    </>}
  </>;
}
export default function ExamPrep() {
  const [list,setList] = useState(load), [open,setOpen] = useState(false), [id,setId] = useState(null), [stage,setStage] = useState(0);
  const [query,setQuery] = useState(''), [filter,setFilter] = useState('all'), [page,setPage] = useState(0), [notice,setNotice] = useState('');
  const { registerOverlayBackHandler } = useContext(NavContext);
  const screen=useRef(null);
  const [revision,setRevision]=useState(0);
  const visits=useRef([{id:null,stage:0,scroll:0}]), pendingScroll=useRef(0);
  const checkpoint=(snapshot,advance=false,nextSnapshot=null) => {
    const current=visits.current.at(-1);
    if (current.id !== id || current.stage !== stage) return;
    current.snapshot=snapshot;
    if (advance) {
      current.scroll=screen.current?.scrollTop || 0;
      visits.current.push({id:current.id,stage:current.stage,scroll:0,snapshot:nextSnapshot});
    }
  };
  const navigate=(nextId,nextStage=0) => {
    const current=visits.current.at(-1);
    if (current.id === nextId && current.stage === nextStage) return;
    current.scroll=screen.current?.scrollTop || 0;
    visits.current.push({id:nextId,stage:nextStage,scroll:0});
    pendingScroll.current=0;
    setId(nextId);setStage(nextStage);
  };
  useEffect(() => {
    if (!open) return;
    visits.current=[{id:null,stage:0,scroll:0}];
    let unregister;
    const onBack=() => {
      if (visits.current.length <= 1) {setOpen(false);setId(null);setStage(0);return;}
      visits.current.pop();
      const previous=visits.current.at(-1);
      pendingScroll.current=previous.scroll;
      setId(previous.id);setStage(previous.stage);
      setRevision(n => n+1);
      unregister=registerOverlayBackHandler(onBack);
    };
    unregister=registerOverlayBackHandler(onBack);
    return () => unregister?.();
  },[open,registerOverlayBackHandler]);
  const [startDate] = useState(() => {
    try {
      const saved = localStorage.getItem('upc_exam_start');
      if (saved) return saved;
      const value = dateKey();
      localStorage.setItem('upc_exam_start',value);
      return value;
    } catch { return dateKey(); }
  });
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  },[open]);
  useEffect(() => { try {localStorage.setItem(KEY,JSON.stringify(list));} catch {setNotice('Telefon xotirasi to‘ldi. Natijalar saqlanmadi.');} },[list]);
  useEffect(() => {
    screen.current?.scrollTo(0,pendingScroll.current || 0);
    pendingScroll.current=0;
  },[id,stage,open,revision]);
  useEffect(() => {
    if (!open) return;
    const fn=e => {if (e.key === 'Escape') {e.preventDefault();window.history.back();}};
    window.addEventListener('keydown',fn);return () => window.removeEventListener('keydown',fn);
  },[open]);
  const q=list.find(x => x.id === id);
  const parts=useMemo(() => q ? makeParts(q.a) : [],[q?.a]);
  const patch=changes => setList(l => l.map(x => x.id === id ? {...x,...changes} : x));
  const go=s => {patch({completed:Math.max(q.completed || 0,s)});navigate(id,s);};
  const choose=x => navigate(x.id,Math.min(x.completed || 0,4));
  const finish=(score,leave=false) => {
    const reps=score >= 8 ? (q.reps || 0)+1 : 0;
    const due=new Date();due.setDate(due.getDate()+([1,3,7,14][Math.min(Math.max(reps-1,0),3)]));
    patch({best:Math.max(q.best || 0,score),mastered:score >= 8 || q.mastered,completed:score >= 8 ? 5 : 4,due:dateKey(due),reps});
    if (leave) navigate(null);
  };
  const due=x => x.mastered && x.due && x.due <= dateKey();
  const daily=[...list.filter(due),...list.filter(x => !x.mastered)].slice(0,5);
  const day = Math.max(1,Math.min(25,Math.floor((new Date(dateKey()+'T12:00:00')-new Date(startDate+'T12:00:00'))/86400000)+1));
  const filtered=list.filter(x => (filter === 'all' || (filter === 'done' ? x.mastered : !x.mastered)) && (x.q+' '+x.number).toLowerCase().includes(query.toLowerCase()));
  const pages=Math.max(1,Math.ceil(filtered.length/10));
  const questionIndex=q ? list.findIndex(x => x.id === q.id) : -1;
  const tile=x => <button key={x.id} className={'ex-card '+(x.mastered ? 'ex-mastered' : '')} onClick={() => choose(x)}>
    <span className="ex-number">{String(x.number || list.indexOf(x)+1).padStart(2,'0')}</span>
    <span className="ex-card-body"><strong>{x.q}</strong><small>{due(x) ? 'Takrorlash vaqti' : x.mastered ? 'O‘zlashtirildi' : (x.completed ? 'Davom etish' : 'Boshlash')} · {Math.min(x.completed || 0,5)}/5 bosqich</small>
      <span className="ex-mini">{STAGES.map((s,i) => <i key={s} className={i < (x.completed || 0) ? 'filled' : ''} />)}</span></span>
    <span className="ex-card-star">{starText(x.best)} <small>{x.best != null ? x.best+'/10' : ''}</small></span>
  </button>;
  return <div className="exam-ui">
    <button className="ex-hero" onClick={() => setOpen(true)}>
      <span className="ex-hero-icon">✎</span><span className="ex-hero-body"><strong>Yozma imtihon mashqi</strong><small>Falsafa · {list.length} savol · 5 bosqich</small>
      <span className="ex-bar"><i style={{width:progress(list)+'%'}} /></span></span>
      <span className="ex-hero-action">{progress(list)}% · {list.some(x => x.completed) ? 'Davom etish' : 'Boshlash'} →</span>
    </button>
    {open && createPortal(<div className="exam-ui ex-screen" ref={screen} role="dialog" aria-modal="true" aria-label="Yozma imtihon mashqi">
      <div className="ex-shell">
        <header className="ex-header"><button onClick={() => window.history.back()}>← Orqaga</button>
          {q ? <div className="ex-question-nav">
            <button aria-label="Oldingi savol" disabled={questionIndex <= 0} onClick={() => choose(list[questionIndex-1])}>‹</button>
            <span>Savol {questionIndex+1}/{list.length}</span>
            <button aria-label="Keyingi savol" disabled={questionIndex >= list.length-1} onClick={() => choose(list[questionIndex+1])}>›</button>
          </div> : <strong>Yozma tayyorgarlik</strong>}
        </header>
        {notice && <p className="ex-note">{notice}</p>}
        {!q ? <>
          <section className="ex-overview"><small>FALSAFA · TAYYORGARLIK</small><h1>Yozma imtihon</h1>
            <div className="ex-stats"><b>{progress(list)}%<small>Umumiy tayyorgarlik</small></b><b>{list.filter(x => x.mastered).length}/{list.length}<small>O‘zlashtirilgan</small></b></div>
            <span className="ex-bar"><i style={{width:progress(list)+'%'}} /></span>
          </section>
          {!!daily.length && <section><div className="ex-section-title"><h2>Bugungi mashqlar</h2><span>Kun {day}/25</span></div><p className="ex-muted">Avval takrorlash va yangi savollarni bajaring.</p>{daily.map(tile)}</section>}
          <details className="ex-details ex-plan"><summary>25 kunlik reja</summary><p>1–18-kunlarda kuniga 5 ta yangi savol. 19–25-kunlarda takrorlash va 3 ta tasodifiy savolga vaqt belgilab yozish tavsiya etiladi. Jami {list.length} ta savol bor.</p></details>
          <section><h2>Barcha savollar</h2>
            <input value={query} onChange={e => {setQuery(e.target.value);setPage(0);}} placeholder="Savol yoki raqam bo‘yicha qidirish" />
            <div className="ex-toolbar">{[['all','Hammasi'],['pending','Qolgan'],['done','Tayyor']].map(([v,t]) => <button className={filter===v ? 'active' : ''} key={v} onClick={() => {setFilter(v);setPage(0);}}>{t}</button>)}</div>
            {filtered.slice(page*10,page*10+10).map(tile)}
            {!filtered.length && <p>Savol topilmadi.</p>}
            <div className="ex-pagination"><button disabled={!page} onClick={() => setPage(page-1)}>←</button><span>{page+1}/{pages}</span><button disabled={page+1 >= pages} onClick={() => setPage(page+1)}>→</button></div>
          </section>
        </> : <>
          <div className="ex-stage-nav">{STAGES.map((s,i) => <button key={s} disabled={i > (q.completed || 0)} className={i === stage ? 'active' : ''} onClick={() => navigate(id,i)}><b>{i+1}</b><small>{s}</small></button>)}</div>
          <main className="ex-work" key={id+'-'+stage+'-'+revision}>
            {stage === 0 && <Read q={q} patch={patch} next={() => go(1)} />}
            {stage === 1 && <Find q={q} parts={parts} initial={visits.current.at(-1)?.snapshot} checkpoint={checkpoint} next={() => go(2)} />}
            {stage === 2 && <Quiz parts={parts} initial={visits.current.at(-1)?.snapshot} checkpoint={checkpoint} next={() => go(3)} />}
            {stage === 3 && <ShortWrite parts={parts} initial={visits.current.at(-1)?.snapshot} checkpoint={checkpoint} next={() => go(4)} />}
            {stage === 4 && <Final q={q} finish={finish} initial={visits.current.at(-1)?.snapshot} checkpoint={checkpoint} />}
          </main>
        </>}
      </div>
    </div>,document.body)}
  </div>;
}
