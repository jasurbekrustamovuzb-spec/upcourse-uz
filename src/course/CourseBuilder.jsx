import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ClipboardCheck, FileQuestion, Loader2, PlayCircle, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { supabase } from '../supabaseClient.js';
import { ACCENTS, KIND_LABEL, LANGUAGES, LEVELS, sortItems, toList } from './cp-data.js';
import { CpRoot, accentGradient } from './ui.jsx';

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
  const [f, setF] = useState({ title: '', subtitle: '', description: '', category_id: '', level: 'beginner', language: 'uz', accent: 'green', audience: '', pass_score: 70, certificate_enabled: true, outcomes: '', requirements: '', status: 'private' });
  const [mods, setMods] = useState([{ id: uid(), title: '1-modul', description: '', items: [] }]);
  const [picker, setPicker] = useState(null); // {modId, kind}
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
      const row = { id, title: f.title.trim(), subtitle: f.subtitle.trim(), description: f.description.trim(), category_id: f.category_id || null, level: f.level, language: f.language, accent: f.accent, audience: f.audience.trim(), pass_score: Math.min(100, Math.max(1, Number(f.pass_score) || 70)), certificate_enabled: f.certificate_enabled, outcomes: lines(f.outcomes), requirements: lines(f.requirements), status, updated_at: new Date().toISOString() };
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
  return (
    <CpRoot>
      <button type="button" className="cp-btn sm" onClick={onBack} style={{ marginBottom: 12 }}><ArrowLeft size={15} /> Bekor qilish</button>
      <h2 className="cp-display" style={{ fontSize: 28, margin: '0 0 14px' }}>{programId ? 'Kursni tahrirlash' : 'Yangi kurs yaratish'}</h2>
      <div className="cp-builder">
        <section className="cp-panel" style={{ padding: 16, display: 'grid', gap: 12 }}>
          <label className="cp-field"><span>Kurs nomi</span><input className="cp-input" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Masalan: Ingliz tili grammatikasi: A2 → B1" /></label>
          <label className="cp-field"><span>Qisqa tavsif (kartada ko‘rinadi)</span><input className="cp-input" value={f.subtitle} onChange={(e) => set({ subtitle: e.target.value })} /></label>
          <label className="cp-field"><span>Batafsil tavsif</span><textarea className="cp-textarea" value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            <label className="cp-field"><span>Soha</span><select className="cp-select" value={f.category_id} onChange={(e) => set({ category_id: e.target.value })}><option value="">Tanlanmagan</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="cp-field"><span>Daraja</span><select className="cp-select" value={f.level} onChange={(e) => set({ level: e.target.value })}>{Object.entries(LEVELS).map(([k, l]) => <option key={k} value={k}>{l.label}</option>)}</select></label>
            <label className="cp-field"><span>Til</span><select className="cp-select" value={f.language} onChange={(e) => set({ language: e.target.value })}>{Object.entries(LANGUAGES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className="cp-field"><span>O‘tish bali (%)</span><input className="cp-input" type="number" min={1} max={100} value={f.pass_score} onChange={(e) => set({ pass_score: e.target.value })} /></label>
          </div>
          <div className="cp-field"><span>Rang</span>
            <div style={{ display: 'flex', gap: 10 }}>{Object.keys(ACCENTS).map((k) => (
              <button key={k} type="button" aria-label={`${k} rangi`} aria-pressed={f.accent === k} onClick={() => set({ accent: k })} style={{ width: 38, height: 38, borderRadius: 10, border: f.accent === k ? '3px solid var(--cp-gold)' : '1px solid var(--cp-rule)', background: accentGradient(k) }} />
            ))}</div>
          </div>
          <label className="cp-field"><span>Nimani o‘rganadilar (har qatorda bittadan)</span><textarea className="cp-textarea" value={f.outcomes} onChange={(e) => set({ outcomes: e.target.value })} /></label>
          <label className="cp-field"><span>Boshlashdan oldin kerak bo‘lgan bilim (har qatorda bittadan)</span><textarea className="cp-textarea" value={f.requirements} onChange={(e) => set({ requirements: e.target.value })} /></label>
          <label className="cp-field"><span>Kimlar uchun</span><input className="cp-input" value={f.audience} onChange={(e) => set({ audience: e.target.value })} /></label>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}><input type="checkbox" checked={f.certificate_enabled} onChange={(e) => set({ certificate_enabled: e.target.checked })} style={{ width: 20, height: 20 }} /> Kurs tugagach sertifikat berilsin</label>
        </section>

        <section style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <h3 className="cp-display" style={{ margin: 0, fontSize: 22 }}>Modullar va qismlar</h3>
            <button type="button" className="cp-btn sm" onClick={fillFromCategory} title="Tanlangan sohadagi hamma tasdiqlangan mavzu darsga aylanadi"><Wand2 size={14} /> Sohadan to‘ldirish</button>
          </div>
          {mods.map((m, mi) => (
            <div className="cp-panel cp-builder-mod" key={m.id}>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="cp-input" value={m.title} onChange={(e) => patchMod(m.id, { title: e.target.value })} aria-label={`${mi + 1}-modul nomi`} />
                <button type="button" className="cp-btn sm" aria-label="Yuqoriga" onClick={() => setMods(move(mods, mi, -1))}><ArrowUp size={14} /></button>
                <button type="button" className="cp-btn sm" aria-label="Pastga" onClick={() => setMods(move(mods, mi, 1))}><ArrowDown size={14} /></button>
                <button type="button" className="cp-btn sm danger" aria-label="Modulni o‘chirish" onClick={() => setMods(mods.filter((x) => x.id !== m.id))}><Trash2 size={14} /></button>
              </div>
              {m.items.map((it, ii) => (
                <div className="cp-builder-item" key={it.id}>
                  <div style={{ display: 'grid', gap: 6, minWidth: 0 }}>
                    <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{it.kind === 'lesson' ? <PlayCircle size={16} /> : it.kind === 'exam' ? <ClipboardCheck size={16} /> : <FileQuestion size={16} />}<strong style={{ overflowWrap: 'anywhere' }}>{it.title}</strong><span className="cp-tag">{KIND_LABEL[it.kind]}</span></span>
                    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>Davomiyligi (daqiqa)
                      <input className="cp-input" style={{ width: 90, minHeight: 34, padding: '4px 8px' }} type="number" min={1} value={it.duration_min} onChange={(e) => patchMod(m.id, { items: m.items.map((x) => (x.id === it.id ? { ...x, duration_min: e.target.value } : x)) })} />
                    </label>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" className="cp-btn sm" aria-label="Yuqoriga" onClick={() => patchMod(m.id, { items: move(m.items, ii, -1) })}><ArrowUp size={14} /></button>
                    <button type="button" className="cp-btn sm" aria-label="Pastga" onClick={() => patchMod(m.id, { items: move(m.items, ii, 1) })}><ArrowDown size={14} /></button>
                    <button type="button" className="cp-btn sm danger" aria-label="O‘chirish" onClick={() => patchMod(m.id, { items: m.items.filter((x) => x.id !== it.id) })}><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
              {picker?.modId === m.id ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  <Picker kind={picker.kind} userId={userId} onPick={(row, kind) => addItem(m.id, row, kind || 'lesson')} />
                  <button type="button" className="cp-btn sm" onClick={() => setPicker(null)}>Yopish</button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="cp-btn sm" onClick={() => setPicker({ modId: m.id, kind: 'lesson' })}><Plus size={14} /> Dars qo‘shish</button>
                  <button type="button" className="cp-btn sm" onClick={() => setPicker({ modId: m.id, kind: 'test' })}><Plus size={14} /> Test / imtihon qo‘shish</button>
                </div>
              )}
            </div>
          ))}
          <button type="button" className="cp-btn" onClick={() => setMods([...mods, { id: uid(), title: `${mods.length + 1}-modul`, description: '', items: [] }])}><Plus size={16} /> Modul qo‘shish</button>
        </section>

        {error && <div className="cp-error" role="alert">{error}</div>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="cp-btn" disabled={busy} onClick={() => save('private')}><Save size={16} /> Qoralama sifatida saqlash</button>
          <button type="button" className="cp-btn primary" disabled={busy} onClick={() => save(isAdmin ? 'approved' : 'pending')}>{busy ? 'Saqlanmoqda…' : isAdmin ? 'Saqlash va e’lon qilish' : 'Tekshirishga yuborish'}</button>
        </div>
      </div>
    </CpRoot>
  );
}
