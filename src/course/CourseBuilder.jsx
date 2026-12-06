import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronDown, ClipboardCheck, FileQuestion, Loader2, PlayCircle, Plus, Save, Settings2, Trash2, Wand2 } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { KIND_LABEL, LANGUAGES, LEVELS, sortItems, toList } from './cp-data.js';
import { BANNERS, bannerKeyOf, guessBannerKey } from './banners.js';
import { CpRoot } from './ui.jsx';
import './home.css';

const uid = () => Math.random().toString(36).slice(2, 15).padEnd(13, '0');
const escapeLike = (v) => v.replace(/[\\%_]/g, '\\$&');
const lines = (text) => text.split('\n').map((x) => x.trim()).filter(Boolean);
const move = (list, i, d) => { const j = i + d; if (j < 0 || j >= list.length) return list; const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; return next; };

function Picker({ kind, userId, onPick }) {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const table = kind === 'lesson' ? 'courses' : 'tests';
    let query = supabase.from(table).select('id,title,status,author_id').limit(25);
    if (q.trim()) query = query.ilike('title', `%${escapeLike(q.trim())}%`);
    const t = setTimeout(() => query.then(({ data }) => { if (!cancelled) { setRows((data || []).filter((r) => r.status === 'approved' || r.author_id === userId)); setLoading(false); } }), 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q, kind, userId]);
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <input className="cp-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={kind === 'lesson' ? 'Mavzu (dars) nomini qidiring' : 'Test nomini qidiring'} aria-label="Qidirish" />
      <div className="cp-picker">
        {loading && <div style={{ padding: 12 }}><Loader2 size={16} className="animate-spin" /></div>}
        {!loading && rows.length === 0 && <div className="cp-soft" style={{ padding: 12 }}>Hech narsa topilmadi.</div>}
        {rows.map((r) => (
          <button key={r.id} type="button" onClick={() => onPick(r)}>
            {r.title}
            {kind !== 'lesson' && <span style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <span className="cp-tag" onClick={(e) => { e.stopPropagation(); onPick(r, 'quiz'); }}>Test sifatida</span>
              <span className="cp-tag warn" onClick={(e) => { e.stopPropagation(); onPick(r, 'exam'); }}>Yakuniy imtihon sifatida</span>
            </span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CourseBuilder({ programId, session, profile, categories, isAdmin, onBack, onSaved }) {
  const userId = session.user.id;
  const [loading, setLoading] = useState(!!programId);
  const [f, setF] = useState({ title: '', subtitle: '', description: '', category_id: '', level: 'beginner', language: 'uz', accent: '', audience: '', pass_score: 70, certificate_enabled: true, outcomes: '', requirements: '', status: 'private' });
  const [mods, setMods] = useState([{ id: uid(), title: '1-modul', description: '', items: [] }]);
  const [picker, setPicker] = useState(null); // {modId, kind}
  const [quick, setQuick] = useState(null); // {modId, title, content, video}
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (patch) => setF((s) => ({ ...s, ...patch }));

  useEffect(() => {
    if (!programId) return;
    Promise.all([
      supabase.from('course_programs').select('*').eq('id', programId).maybeSingle(),
      supabase.from('course_modules').select('*').eq('program_id', programId).order('position'),
      supabase.from('course_items').select('*').eq('program_id', programId).order('position'),
    ]).then(([p, m, i]) => {
      if (!p.data) { setError('Kurs topilmadi'); setLoading(false); return; }
      const d = p.data;
      setF({ title: d.title, subtitle: d.subtitle, description: d.description, category_id: d.category_id || '', level: d.level, language: d.language, accent: d.accent, audience: d.audience, pass_score: d.pass_score, certificate_enabled: d.certificate_enabled, outcomes: toList(d.outcomes).join('\n'), requirements: toList(d.requirements).join('\n'), status: d.status });
      const tree = sortItems(m.data || [], i.data || []);
      setMods(tree.length ? tree : [{ id: uid(), title: '1-modul', description: '', items: [] }]);
      setLoading(false);
    });
  }, [programId]);

  const patchMod = (id, patch) => setMods((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const addItem = (modId, row, kind) => {
    patchMod(modId, { items: [...mods.find((m) => m.id === modId).items, { id: uid(), kind, course_id: kind === 'lesson' ? row.id : null, test_id: kind === 'lesson' ? null : row.id, title: row.title, duration_min: kind === 'lesson' ? 10 : kind === 'exam' ? 30 : 10 }] });
    setPicker(null);
  };
  async function createQuickLesson() {
    const title = (quick?.title || '').trim();
    const content = (quick?.content || '').trim();
    const video = (quick?.video || '').trim();
    if (title.length < 3) { setError('Dars nomini kiriting (kamida 3 belgi).'); return; }
    if (!content && !video) { setError('Dars matnini yozing yoki video havolasini qo‘ying.'); return; }
    setError(''); setBusy(true);
    try {
      const row = {
        id: uid(), category_id: f.category_id || null, title, summary: '', content: content || title, video_url: video || null,
        author: [profile?.firstName, profile?.lastName].filter(Boolean).join(' '), author_id: userId, status: isAdmin ? 'approved' : 'pending',
      };
      const ins = await supabase.from('courses').insert(row);
      if (ins.error) throw ins.error;
      addItem(quick.modId, { id: row.id, title }, 'lesson');
      setQuick(null);
    } catch (e) { setError(e?.message || 'Darsni saqlab bo‘lmadi'); } finally { setBusy(false); }
  }
  async function fillFromCategory() {
    if (!f.category_id) { setError('Avval sohani tanlang.'); return; }
    const { data } = await supabase.from('courses').select('id,title,status').eq('category_id', f.category_id).eq('status', 'approved').order('title');
    if (!data?.length) { setError('Bu sohada tasdiqlangan mavzu yo‘q.'); return; }
    setError('');
    setMods([{ id: uid(), title: '1-modul', description: '', items: data.map((r) => ({ id: uid(), kind: 'lesson', course_id: r.id, test_id: null, title: r.title, duration_min: 10 })) }]);
  }

  async function save(status) {
    setError('');
    if (f.title.trim().length < 3) { setError('Kurs nomini kiriting (kamida 3 belgi).'); return; }
    const total = mods.reduce((s, m) => s + m.items.length, 0);
    if (status !== 'private' && total === 0) { setError('Tekshirishga yuborishdan oldin kamida bitta dars yoki test qo‘shing.'); return; }
    setBusy(true);
    try {
      const id = programId || uid();
      const row = { id, title: f.title.trim(), subtitle: f.subtitle.trim(), description: f.description.trim(), category_id: f.category_id || null, level: f.level, language: f.language, accent: bannerKeyOf(f.accent) ? f.accent : `img:${guessBannerKey(f.title)}`, audience: f.audience.trim(), pass_score: Math.min(100, Math.max(1, Number(f.pass_score) || 70)), certificate_enabled: f.certificate_enabled, outcomes: lines(f.outcomes), requirements: lines(f.requirements), status, updated_at: new Date().toISOString() };
      if (!programId) Object.assign(row, { author_id: userId, author: [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') });
      const up = await supabase.from('course_programs').upsert(row);
      if (up.error) throw up.error;
      const modRows = mods.map((m, i) => ({ id: m.id, program_id: id, position: i, title: m.title.trim() || `${i + 1}-modul`, description: m.description || '' }));
      const itemRows = mods.flatMap((m) => m.items.map((it, i) => ({ id: it.id, program_id: id, module_id: m.id, position: i, kind: it.kind, course_id: it.course_id, test_id: it.test_id, title: it.title, duration_min: Math.max(1, Number(it.duration_min) || 10) })));
      let r = await supabase.from('course_modules').upsert(modRows); if (r.error) throw r.error;
      if (itemRows.length) { r = await supabase.from('course_items').upsert(itemRows); if (r.error) throw r.error; }
      // Olib tashlanganlarni o'chiramiz (qolganlarning progressi saqlanadi)
      const keepItems = itemRows.map((x) => x.id); const keepMods = modRows.map((x) => x.id);
      const oldItems = await supabase.from('course_items').select('id').eq('program_id', id);
      const dropItems = (oldItems.data || []).map((x) => x.id).filter((x) => !keepItems.includes(x));
      if (dropItems.length) await supabase.from('course_items').delete().in('id', dropItems);
      const oldMods = await supabase.from('course_modules').select('id').eq('program_id', id);
      const dropMods = (oldMods.data || []).map((x) => x.id).filter((x) => !keepMods.includes(x));
      if (dropMods.length) await supabase.from('course_modules').delete().in('id', dropMods);
      onSaved(id);
    } catch (e) { setError(e?.message || 'Saqlanmadi'); } finally { setBusy(false); }
  }

  if (loading) return <CpRoot><div className="cp-empty" aria-busy="true"><Loader2 className="animate-spin" style={{ margin: '0 auto' }} /></div></CpRoot>;
  const total = mods.reduce((n, m) => n + m.items.length, 0);
  return (
    <CpRoot>
      <button type="button" className="ch-pill" onClick={onBack} style={{ marginBottom: 12 }}><ArrowLeft size={15} /> Bekor qilish</button>
      <h2 className="ch-h" style={{ fontSize: 24, margin: '0 0 14px' }}>{programId ? 'Kursni tahrirlash' : 'Yangi kurs'}</h2>
      <div className="bd-wrap">
        <section className="bd-card">
          <label className="cp-field"><span>Kurs nomi</span><input className="cp-input" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Masalan: Ingliz tili: A2 → B1" /></label>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <label className="cp-field"><span>Soha</span><select className="cp-select" value={f.category_id} onChange={(e) => set({ category_id: e.target.value })}><option value="">Tanlanmagan</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="cp-field"><span>Qisqa tavsif</span><input className="cp-input" value={f.subtitle} onChange={(e) => set({ subtitle: e.target.value })} placeholder="Kartada ko‘rinadi" /></label>
          </div>
          <div className="cp-field"><span>Banner rasmi</span>
            <div className="bd-banners" role="group" aria-label="Banner tanlash">
              {BANNERS.map((b) => (
                <button key={b.key} type="button" className="bd-banner" aria-pressed={bannerKeyOf(f.accent) === b.key} onClick={() => set({ accent: `img:${b.key}` })}>
                  <i style={{ backgroundImage: `url("${b.src}")` }} /><span>{b.label}</span>
                </button>
              ))}
            </div>
            {!bannerKeyOf(f.accent) && <small className="cp-soft">Tanlamasangiz, kurs nomiga mos banner o‘zi qo‘yiladi.</small>}
          </div>
          <details className="bd-more">
            <summary><Settings2 size={16} /> Qo‘shimcha sozlamalar <ChevronDown size={15} /></summary>
            <div style={{ display: 'grid', gap: 12 }}>
              <label className="cp-field"><span>Batafsil tavsif</span><textarea className="cp-textarea" value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
              <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
                <label className="cp-field"><span>Daraja</span><select className="cp-select" value={f.level} onChange={(e) => set({ level: e.target.value })}>{Object.entries(LEVELS).map(([k, l]) => <option key={k} value={k}>{l.label}</option>)}</select></label>
                <label className="cp-field"><span>Til</span><select className="cp-select" value={f.language} onChange={(e) => set({ language: e.target.value })}>{Object.entries(LANGUAGES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                <label className="cp-field"><span>O‘tish bali (%)</span><input className="cp-input" type="number" min={1} max={100} value={f.pass_score} onChange={(e) => set({ pass_score: e.target.value })} /></label>
              </div>
              <label className="cp-field"><span>Nimani o‘rganadilar (har qatorda bittadan)</span><textarea className="cp-textarea" value={f.outcomes} onChange={(e) => set({ outcomes: e.target.value })} /></label>
              <label className="cp-field"><span>Boshlashdan oldin kerak bo‘lgan bilim</span><textarea className="cp-textarea" value={f.requirements} onChange={(e) => set({ requirements: e.target.value })} /></label>
              <label className="cp-field"><span>Kimlar uchun</span><input className="cp-input" value={f.audience} onChange={(e) => set({ audience: e.target.value })} /></label>
              <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}><input type="checkbox" checked={f.certificate_enabled} onChange={(e) => set({ certificate_enabled: e.target.checked })} style={{ width: 20, height: 20 }} /> Kurs tugagach sertifikat berilsin</label>
              <div><button type="button" className="ch-pill" onClick={fillFromCategory} title="Tanlangan sohadagi hamma tasdiqlangan mavzu darsga aylanadi"><Wand2 size={14} /> Sohadagi mavzularni qo‘shish</button></div>
              <div><button type="button" className="ch-pill" onClick={() => setMods([...mods, { id: uid(), title: `${mods.length + 1}-bo‘lim`, description: '', items: [] }])}><Plus size={14} /> Yangi bo‘lim qo‘shish</button></div>
            </div>
          </details>
        </section>

        <section className="bd-card">
          <h3 className="ch-h" style={{ margin: 0, fontSize: 18 }}>Darslar <span className="cp-soft" style={{ fontWeight: 500, fontSize: 14 }}>· {total} ta</span></h3>
          {mods.map((m, mi) => (
            <div key={m.id} style={{ display: 'grid', gap: 8 }}>
              {mods.length > 1 && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input className="cp-input" value={m.title} onChange={(e) => patchMod(m.id, { title: e.target.value })} aria-label={`${mi + 1}-bo‘lim nomi`} />
                  <button type="button" className="ch-icon-btn" aria-label="Yuqoriga" onClick={() => setMods(move(mods, mi, -1))}><ArrowUp size={15} /></button>
                  <button type="button" className="ch-icon-btn" aria-label="Pastga" onClick={() => setMods(move(mods, mi, 1))}><ArrowDown size={15} /></button>
                  <button type="button" className="ch-icon-btn danger" aria-label="Bo‘limni o‘chirish" onClick={() => setMods(mods.filter((x) => x.id !== m.id))}><Trash2 size={15} /></button>
                </div>
              )}
              {m.items.map((it, ii) => (
                <div className="bd-lesson" key={it.id}>
                  <span className="n">{it.kind === 'lesson' ? <PlayCircle size={17} /> : it.kind === 'exam' ? <ClipboardCheck size={17} /> : <FileQuestion size={17} />}</span>
                  <span style={{ minWidth: 0 }}><strong>{it.title}</strong><small>{KIND_LABEL[it.kind]}</small></span>
                  <span className="bd-tools">
                    <button type="button" className="ch-icon-btn" aria-label="Yuqoriga" onClick={() => patchMod(m.id, { items: move(m.items, ii, -1) })}><ArrowUp size={14} /></button>
                    <button type="button" className="ch-icon-btn" aria-label="Pastga" onClick={() => patchMod(m.id, { items: move(m.items, ii, 1) })}><ArrowDown size={14} /></button>
                    <button type="button" className="ch-icon-btn danger" aria-label="O‘chirish" onClick={() => patchMod(m.id, { items: m.items.filter((x) => x.id !== it.id) })}><Trash2 size={14} /></button>
                  </span>
                </div>
              ))}
              {quick?.modId === m.id ? (
                <div className="bd-quick">
                  <label className="cp-field"><span>Dars nomi</span><input className="cp-input" value={quick.title} onChange={(e) => setQuick({ ...quick, title: e.target.value })} placeholder="Masalan: 1-dars. Kirish" autoFocus /></label>
                  <label className="cp-field"><span>Dars matni</span><textarea className="cp-textarea" rows={5} value={quick.content} onChange={(e) => setQuick({ ...quick, content: e.target.value })} /></label>
                  <label className="cp-field"><span>Video havolasi (ixtiyoriy)</span><input className="cp-input" value={quick.video} onChange={(e) => setQuick({ ...quick, video: e.target.value })} placeholder="https://" /></label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="ch-pill main" disabled={busy} onClick={createQuickLesson}>{busy ? 'Saqlanmoqda…' : 'Darsni qo‘shish'}</button>
                    <button type="button" className="ch-pill" onClick={() => setQuick(null)}>Bekor qilish</button>
                  </div>
                </div>
              ) : picker?.modId === m.id ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  <Picker kind={picker.kind} userId={userId} onPick={(row, kind) => addItem(m.id, row, kind || 'lesson')} />
                  <div><button type="button" className="ch-pill" onClick={() => setPicker(null)}>Yopish</button></div>
                </div>
              ) : (
                <div className="bd-add">
                  <button type="button" className="ch-pill main" onClick={() => { setPicker(null); setQuick({ modId: m.id, title: '', content: '', video: '' }); }}><Plus size={14} /> Yangi dars</button>
                  <button type="button" className="ch-pill" onClick={() => setPicker({ modId: m.id, kind: 'lesson' })}>Mavjud mavzudan</button>
                  <button type="button" className="ch-pill" onClick={() => setPicker({ modId: m.id, kind: 'test' })}>Test / imtihon</button>
                </div>
              )}
            </div>
          ))}
        </section>

        {error && <div className="cp-error" role="alert">{error}</div>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="ch-pill" disabled={busy} onClick={() => save('private')}><Save size={15} /> Qoralama</button>
          <button type="button" className="ch-pill main" disabled={busy} onClick={() => save(isAdmin ? 'approved' : 'pending')}>{busy ? 'Saqlanmoqda…' : isAdmin ? 'Saqlash va e’lon qilish' : 'Tekshirishga yuborish'}</button>
        </div>
      </div>
    </CpRoot>
  );
}
