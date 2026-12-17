import React, { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import './chat.css';

const Linked = ({ text }) => String(text).split(/((?:https?:\/\/|www\.)[^\s<]+[^\s<.,!?;:)])/g).map((p, i) => {
  if (i % 2 === 0) return p;
  const href = p.startsWith('www.') ? 'https://' + p : p;
  const own = href.startsWith(window.location.origin);
  return <a key={i} href={href} target={own ? '_self' : '_blank'} rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>{p}</a>;
});

export function Messages({ messages, userId, canManage, direct, onOpenResource, onReply, onEdit, reload, time }) {
  const [meta, setMeta] = useState({});
  const [active, setActive] = useState(null);
  const [sure, setSure] = useState(null);
  const chatId = messages[0]?.chat_id;
  const loadMeta = async () => {
    if (!chatId) return;
    const { data } = await supabase.rpc('community_message_meta', { p_chat: chatId });
    if (data) setMeta(data);
  };
  useEffect(() => { void loadMeta(); }, [messages]);
  const act = async (id, action, value = null) => {
    const { error } = await supabase.rpc('community_message_action', { p_id: id, p_action: action, p_value: value });
    setActive(null);
    if (!error) { await reload(); await loadMeta(); }
  };
  const jump = (id) => document.querySelector(`[data-message-id="${id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const pinned = messages.filter((m) => meta[m.id]?.pinned).at(-1);

  return <>
    {pinned && <button type="button" className="cm-chip sticky top-0 z-10 w-full" onClick={() => jump(pinned.id)}>📌 <span className="truncate">{pinned.body || pinned.resource_title}</span></button>}
    {messages.map((m) => {
      const own = m.sender_id === userId;
      const x = meta[m.id] || {};
      const reactions = x.reactions || [];
      const lines = String(m.body || '').split('\n');
      const poll = lines[0].startsWith('📊 ') && lines.length > 2;
      return <div key={m.id} className={'flex flex-col gap-1 ' + (own ? 'cm-own items-end' : 'items-start')}>
        <article data-community-message data-message-id={m.id} className="cm-b" onClick={() => setActive(active === m.id ? null : m.id)}>
          {!own && m.sender_name && <b className="block text-xs">{m.sender_name}</b>}
          {x.reply_to && meta[x.reply_to] && <button type="button" onClick={() => jump(x.reply_to)} className="mb-1 block max-w-full truncate border-l-2 pl-2 text-xs opacity-75">{meta[x.reply_to].body || 'Material'}</button>}
          {poll ? <div className="grid gap-1.5"><b>{lines[0]}</b>{lines.slice(1).map((option, i) => {
            const vote = reactions.find((r) => r.e === '#' + i);
            return <button type="button" key={i} className="cm-chip justify-between" aria-pressed={!!vote?.me} onClick={(e) => { e.stopPropagation(); void act(m.id, 'react', '#' + i); }}><span>{option}</span><b>{vote?.n || 0}</b></button>;
          })}</div> : m.body && <p className="whitespace-pre-wrap break-words"><Linked text={m.body} /></p>}
          {m.resource_kind && <button type="button" className="cm-chip mt-1" onClick={() => onOpenResource?.(m.resource_kind, m)}>{m.resource_kind === 'test' ? '📝' : '📚'} <b>{m.resource_title || 'Material'}</b> Ochish</button>}
          <div className="text-right text-[10px] opacity-70">{x.edited && 'tahrirlangan '}{time(m.created_at)}</div>
        </article>
        <div className="flex flex-wrap gap-1">{reactions.filter((r) => r.e[0] !== '#').map((r) => <button type="button" key={r.e} className="cm-chip" aria-pressed={r.me} onClick={() => act(m.id, 'react', r.e)}>{r.e} {r.n}</button>)}</div>
        {active === m.id && <div className="flex flex-wrap gap-1">
          {['👍', '❤️', '😂', '🔥', '👏'].map((e) => <button type="button" key={e} className="cm-chip" onClick={() => act(m.id, 'react', e)}>{e}</button>)}
          <button type="button" className="cm-chip" onClick={() => { onReply(m); setActive(null); }}>Javob berish</button>
          {m.body && <button type="button" className="cm-chip" onClick={() => { void navigator.clipboard?.writeText(m.body); setActive(null); }}>Nusxalash</button>}
          {(canManage || direct) && <button type="button" className="cm-chip" onClick={() => act(m.id, 'pin')}>{x.pinned ? 'Qadashni bekor qilish' : 'Qadash'}</button>}
          {own && m.body && !poll && <button type="button" className="cm-chip" onClick={() => { onEdit(m); setActive(null); }}>Tahrirlash</button>}
          {(own || canManage) && <button type="button" className="cm-chip" onClick={() => sure === m.id ? act(m.id, 'delete') : setSure(m.id)}>{sure === m.id ? 'Rostdan o‘chirilsinmi?' : 'O‘chirish'}</button>}
        </div>}
      </div>;
    })}
  </>;
}

export function Tools({ tests = [], loadTests, onTest, onPoll }) {
  const [mode, setMode] = useState('');
  const [q, setQ] = useState('');
  const [poll, setPoll] = useState('');
  const options = poll.split('\n').map((s) => s.trim()).filter(Boolean);
  return <div className="px-2.5 pt-2">
    <div className="flex gap-1">
      <button type="button" className="cm-chip" onClick={() => { setMode(mode === 'test' ? '' : 'test'); loadTests?.(); }}>📝 Test ulashish</button>
      <button type="button" className="cm-chip" onClick={() => setMode(mode === 'poll' ? '' : 'poll')}>📊 So‘rovnoma</button>
    </div>
    {mode === 'test' && <div className="mt-2 grid max-h-52 gap-1 overflow-y-auto">
      <input className="cm-field" placeholder="Test nomini yozing" value={q} onChange={(e) => setQ(e.target.value)} />
      {tests.filter((t) => String(t.title).toLowerCase().includes(q.toLowerCase())).slice(0, 30).map((t) => <button type="button" key={t.id} className="cm-chip" onClick={() => { onTest(t); setMode(''); }}>{t.title}</button>)}
    </div>}
    {mode === 'poll' && <div className="mt-2 grid gap-1">
      <textarea className="cm-field" rows={4} placeholder={'Birinchi qator: savol\nKeyingi qatorlar: variantlar'} value={poll} onChange={(e) => setPoll(e.target.value)} />
      <button type="button" className="cm-chip justify-center" disabled={options.length < 3} onClick={() => { onPoll('📊 ' + options.join('\n')); setPoll(''); setMode(''); }}>Yuborish (kamida 2 variant)</button>
    </div>}
  </div>;
}

export function Settings({ chat, onClose, onInvite, onChanged }) {
  const [form, setForm] = useState(null);
  const [members, setMembers] = useState([]);
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  const manage = ['owner', 'admin'].includes(chat.my_role);
  const run = (action, data = {}) => supabase.rpc('community_chat_manage', { p_chat: chat.id, p_action: action, p_data: data });
  const loadMembers = () => supabase.rpc('community_chat_members_list', { p_chat_id: chat.id }).then(({ data }) => setMembers(data || []));
  useEffect(() => { run('get').then(({ data, error }) => error ? setNote('Sozlamalar ochilmadi.') : setForm(data)); void loadMembers(); }, [chat.id]);
  const finish = async (action, data) => {
    const { error } = await run(action, data);
    if (error) return setNote('Amal bajarilmadi.');
    if (action === 'remove') return loadMembers();
    await onChanged(action);
    onClose();
  };
  const set = (k, v) => setForm({ ...form, [k]: v });
  return <div className="grid gap-3" style={{ '--ink': 'inherit', '--surface': 'transparent', '--rule': '#8886', '--acc': '#447C8C' }}>
    {note && <p role="alert">{note}</p>}
    {manage && form && <>
      <input className="cm-field" aria-label="Nomi" maxLength={80} value={form.title} onChange={(e) => set('title', e.target.value)} />
      <textarea className="cm-field" placeholder="Tavsif" maxLength={500} value={form.description} onChange={(e) => set('description', e.target.value)} />
      {[['is_public', 'Ommaviy (hamma topa oladi)'], ['admins_only', 'Faqat adminlar yozadi']].map(([k, label]) => <label key={k} className="flex justify-between">{label}<input type="checkbox" checked={!!form[k]} onChange={(e) => set(k, e.target.checked)} /></label>)}
      <button type="button" className="cm-chip justify-center" onClick={() => finish('update', form)}>Saqlash</button>
    </>}
    <button type="button" className="cm-chip justify-center" onClick={onInvite}>A’zo qo‘shish yoki taklif havolasi</button>
    <b>A’zolar: {members.length}</b>
    {members.map((p) => <div key={p.id || p.user_id} className="flex justify-between"><span>{[p.first_name, p.last_name].filter(Boolean).join(' ') || '@' + p.username}</span>{manage && p.role === 'member' && <button type="button" className="cm-chip" onClick={() => finish('remove', { user_id: p.id || p.user_id })}>Chiqarish</button>}</div>)}
    <button type="button" className="cm-chip justify-center" style={{ color: '#c0392b' }} onClick={() => sure ? finish(chat.my_role === 'owner' ? 'delete' : 'leave') : setSure(true)}>{sure ? 'Tasdiqlash' : chat.my_role === 'owner' ? 'O‘chirib tashlash' : 'Chiqib ketish'}</button>
  </div>;
}
