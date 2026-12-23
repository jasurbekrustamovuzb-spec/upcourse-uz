import React, { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavContext } from './App.jsx';
import { supabase } from './supabaseClient';
import { fromAI } from './examLogic';
import seeds from './falsafaQuestions.json';
import './exam.css';

const accountKey = userId => userId ? 'upc_exam_v4_' + userId : null;
const STAGES = ['O‘qish', 'Imtihon'];
const dateKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const stars = n => n >= 9 ? 3 : n >= 8 ? 2 : n >= 5 ? 1 : 0;
const starText = n => '★'.repeat(stars(n || 0)) + '☆'.repeat(3-stars(n || 0));
const progress = list => list.length ? Math.round(100 * list.reduce((n,q) => n + (q.mastered ? 2 : q.completed || 0), 0) / (2*list.length)) : 0;
function load(userId) {
  let old = [];
  const key = accountKey(userId);
  try { if (key) old = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
  if (!Array.isArray(old)) old = [];
  const list = seeds.map(s => {
    const prior = old.find(x => x.id === s.id || (x.q === s.q && x.a === s.a));
    return { ...s, ...prior, id: s.id, number: s.number, completed: prior?.completed ?? prior?.stage ?? 0, mastered: !!(prior?.mastered || prior?.best >= 8) };
  });
  for (const x of old) if (x.q && x.a && !list.some(s => s.id === x.id || (s.q === x.q && s.a === x.a))) list.push({ ...x, completed: x.completed ?? x.stage ?? 0, mastered: !!(x.mastered || x.best >= 8) });
  return list;
}
function Read({ q, patch, next }) {
  const [size,setSize] = useState(q.fontSize || 18);
  const [seconds,setSeconds] = useState(null), [running,setRunning] = useState(false);
  const [editing,setEditing] = useState(false), [draft,setDraft] = useState(q.a);
  const [note,setNote] = useState('');
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds(s => Math.max(0,s-1)),1000);
    return () => clearInterval(t);
  },[running]);
  useEffect(() => { if (seconds === 0) setRunning(false); },[seconds]);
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
      <div className="ex-paper ex-reading" style={{fontSize:size}}>{q.a}</div>}
    <details className="ex-details"><summary>Qaydlarim ({q.notes?.length || 0})</summary>
      <textarea rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="Qayd yozing" />
      <button disabled={!note.trim()} onClick={() => { patch({notes:[...(q.notes || []),note.trim()]}); setNote(''); }}>Qaydni saqlash</button>
      {(q.notes || []).map((n,i) => <p key={i} className="ex-note">{n} <button onClick={() => patch({notes:q.notes.filter((_,j) => j !== i)})}>O‘chirish</button></p>)}
    </details>
    {!editing && <button className="ex-primary" onClick={next}>O‘qib bo‘ldim →</button>}
  </>;
}
async function grade(q,student,signal) {
  const { data:{session} } = await Promise.race([
    supabase.auth.getSession(),
    new Promise((_,reject) => {
      if (signal.aborted) reject(new Error('timeout'));
      else signal.addEventListener('abort',() => reject(new Error('timeout')),{once:true});
    })
  ]);
  if (!session) throw new Error('login');
  const r = await fetch('/api/exam-grade', {method:'POST',signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({question:q.q,text:q.a,student})});
  if (!r.ok) {
    const body=await r.json().catch(() => ({}));
    throw new Error(r.status === 401 ? 'login' : body.error || 'ai');
  }
  return fromAI(q.a,student,await r.json());
}
function Final({q,finish,initial,checkpoint}) {
  const controller=useRef(null);
  useEffect(() => () => controller.current?.abort(),[]);
  const [value,setValue] = useState(initial?.value || ''), [result,setResult] = useState(initial?.result || null), [busy,setBusy] = useState(false), [error,setError] = useState('');
  async function check() {
    if (controller.current) return;
    const current=new AbortController();
    controller.current=current;
    const timer=setTimeout(() => current.abort(),45000);
    setBusy(true);setError('');
    try { const r=await grade(q,value,current.signal);setResult(r);checkpoint({value,result:r});finish(r.score); }
    catch(e) {
      const messages = {
        login:'AI tekshiruvi uchun hisobga kiring.',
        configuration:'Vercel’da GEMINI_API_KEY sozlanmagan. Sayt administratoriga xabar bering.',
        gemini_key:'Gemini kaliti qabul qilinmadi. Sayt administratoriga xabar bering.',
        model:'Gemini modeli topilmadi. Sayt administratoriga xabar bering.',
        quota:'Gemini so‘rovlar limiti tugadi. Keyinroq urinib ko‘ring.',
        timeout:'Tekshirish vaqti tugadi. Qayta urinib ko‘ring.',
        input:'Javob hajmini tekshiring va qayta urinib ko‘ring.'
      };
      setError(current.signal.aborted ? 'Tekshirish to‘xtatildi yoki vaqti tugadi. Qayta urinishingiz mumkin.' : messages[e.message] || 'AI tekshiruvi hozir ishlamadi. Keyinroq urinib ko‘ring.');
    }
    finally {clearTimeout(timer);controller.current=null;setBusy(false);}
  }
  return <>
    <h2>{q.q}</h2><p className="ex-muted">Imtihon sharoitida to‘liq javob yozing.</p>
    <textarea rows={10} value={value} onChange={e => {setValue(e.target.value);checkpoint({value:e.target.value});}} disabled={!!result} placeholder="Ta’rif, asosiy fikrlar va misollarni yozing…" />
    {!result && <button className="ex-primary" disabled={busy || value.trim().length < 15} onClick={check}>{busy ? 'Tekshirilmoqda…' : 'AI bilan tekshirish'}</button>}
    {busy && <button onClick={() => controller.current?.abort()}>Bekor qilish</button>}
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
function ExamPrepContent({userId}) {
  const [list,setList] = useState(() => load(userId)), [open,setOpen] = useState(false), [id,setId] = useState(null), [stage,setStage] = useState(0);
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
    if (!userId) return dateKey();
    try {
      const saved = localStorage.getItem(accountKey(userId) + '_start');
      if (saved) return saved;
      const value = dateKey();
      localStorage.setItem(accountKey(userId) + '_start',value);
      return value;
    } catch { return dateKey(); }
  });
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  },[open]);
  useEffect(() => {
    if (!userId) return;
    try {localStorage.setItem(accountKey(userId),JSON.stringify(list));}
    catch {setNotice('Telefon xotirasi to‘ldi. Natijalar saqlanmadi.');}
  },[list,userId]);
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
  const patch=changes => setList(l => l.map(x => x.id === id ? {...x,...changes} : x));
  const go=s => {patch({completed:Math.max(q.completed || 0,s)});navigate(id,s);};
  const choose=x => navigate(x.id,Math.min(x.completed || 0,1));
  const finish=(score,leave=false) => {
    const reps=score >= 8 ? (q.reps || 0)+1 : 0;
    const due=new Date();due.setDate(due.getDate()+([1,3,7,14][Math.min(Math.max(reps-1,0),3)]));
    patch({best:Math.max(q.best || 0,score),mastered:score >= 8 || q.mastered,completed:score >= 8 ? 2 : 1,due:dateKey(due),reps});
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
    <span className="ex-card-body"><strong>{x.q}</strong><small>{due(x) ? 'Takrorlash vaqti' : x.mastered ? 'O‘zlashtirildi' : (x.completed ? 'Davom etish' : 'Boshlash')} · {Math.min(x.completed || 0,2)}/2 bosqich</small>
      <span className="ex-mini">{STAGES.map((s,i) => <i key={s} className={i < (x.completed || 0) ? 'filled' : ''} />)}</span></span>
    <span className="ex-card-star">{starText(x.best)} <small>{x.best != null ? x.best+'/10' : ''}</small></span>
  </button>;
  return <div className="exam-ui">
    <button className="ex-hero" onClick={() => setOpen(true)}>
      <span className="ex-hero-icon">✎</span><span className="ex-hero-body"><strong>Yozma imtihon mashqi</strong><small>Falsafa · {list.length} savol · 2 bosqich</small>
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
            {!userId && <p className="ex-muted">Mehmon rejimi. Natijalar saqlanmaydi. Saqlash uchun akkauntga kiring.</p>}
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
            {stage === 1 && <Final q={q} finish={finish} initial={visits.current.at(-1)?.snapshot} checkpoint={checkpoint} />}
          </main>
        </>}
      </div>
    </div>,document.body)}
  </div>;
}

export default function ExamPrep() {
  const [userId,setUserId] = useState(undefined);
  useEffect(() => {
    const { data:{subscription} } = supabase.auth.onAuthStateChange((_event,session) => {
      setUserId(session?.user?.id || null);
    });
    return () => subscription.unsubscribe();
  },[]);
  if (userId === undefined) return null;
  return <ExamPrepContent key={userId || 'guest'} userId={userId} />;
}
