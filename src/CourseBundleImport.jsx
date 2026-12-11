import React, { useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, FileArchive, FolderOpen, Loader2, Upload } from 'lucide-react';
import { supabase } from './supabaseClient.js';
import { C, fontBody, fontMono, SectionHeading } from './App.jsx';

const MAX_ZIP_BYTES = 30 * 1024 * 1024;
const MAX_JSON_BYTES = 4 * 1024 * 1024;
const ZIP_EOCD = 0x06054b50;
const ZIP_CENTRAL = 0x02014b50;
const ZIP_LOCAL = 0x04034b50;

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const normalizeName = (value) => String(value || '').trim().toLocaleLowerCase();
function validCategoryRows(rows) {
  return (Array.isArray(rows) ? rows : []).filter((row) => row && typeof row.name === 'string' && row.name.trim() && row.id);
}
const isCoursePath = (value) => /(^|\/)courses\/[^/]+\/course\.json$/i.test(String(value || '').replace(/\\/g, '/'));

function parseCourseJson(text, path) {
  let value;
  try { value = JSON.parse(text); } catch { throw new Error(`${path}: JSON fayli buzilgan yoki noto‘g‘ri formatda.`); }
  if (value?.schemaVersion !== 1 || !value.program || !Array.isArray(value.modules)) {
    throw new Error(`${path}: UpCourse kurs paketi formati topilmadi.`);
  }
  const { program, modules } = value;
  if (!program.title?.trim() || !program.categoryName?.trim()) throw new Error(`${path}: kurs nomi yoki sohasi ko‘rsatilmagan.`);
  if (!['beginner', 'intermediate', 'advanced'].includes(program.level)) throw new Error(`${path}: kurs darajasi noto‘g‘ri.`);
  if (modules.length < 7 || modules.length > 12) throw new Error(`${program.title}: mavzular soni 7–12 oralig‘ida bo‘lishi kerak.`);
  const itemIds = new Set();
  for (const [mi, mod] of modules.entries()) {
    if (!mod.title?.trim() || !mod.lesson?.title?.trim() || !mod.lesson?.content?.trim()) {
      throw new Error(`${program.title}, ${mi + 1}-mavzu: dars nomi yoki matni bo‘sh.`);
    }
    if (!Array.isArray(mod.quiz?.questions) || !mod.quiz.questions.length) {
      throw new Error(`${program.title}, ${mi + 1}-mavzu: test savollari yo‘q.`);
    }
    for (const [qi, question] of mod.quiz.questions.entries()) {
      const options = question.options;
      if (!question.id || itemIds.has(question.id)) throw new Error(`${program.title}: savol ID takrorlangan yoki bo‘sh.`);
      itemIds.add(question.id);
      if (question.type !== 'mcq' || !question.text?.trim() || !Array.isArray(options) || options.length < 2
        || options.some((option) => typeof option !== 'string' || !option.trim())
        || !Number.isInteger(question.correct) || question.correct < 0 || question.correct >= options.length) {
        throw new Error(`${program.title}, ${mi + 1}-mavzu, ${qi + 1}-savol: test javoblari noto‘g‘ri tuzilgan.`);
      }
    }
  }
  return value;
}

async function readCourseFolder(files) {
  const entries = Array.from(files || []).filter((file) => isCoursePath(file.webkitRelativePath || file.name));
  if (!entries.length) throw new Error('Tanlangan papkada courses/<kurs>/course.json fayllari topilmadi.');
  const docs = [];
  for (const file of entries) {
    if (file.size > MAX_JSON_BYTES) throw new Error(`${file.name}: kurs fayli 4 MB limitdan katta.`);
    docs.push(parseCourseJson(await file.text(), file.webkitRelativePath || file.name));
  }
  return docs;
}

async function inflateZipEntry(bytes, method) {
  if (method === 0) return bytes;
  if (method !== 8) throw new Error('ZIP ichida qo‘llab-quvvatlanmaydigan siqish turi bor.');
  if (typeof DecompressionStream === 'undefined') throw new Error('Bu brauzer ZIP ochishni qo‘llamaydi. Kurslar papkasini tanlang.');
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    throw new Error('ZIP faylini ochib bo‘lmadi. Uni qayta ZIP qiling yoki kurslar papkasini tanlang.');
  }
}

async function readCourseZip(file) {
  if (file.size > MAX_ZIP_BYTES) throw new Error('ZIP hajmi 30 MB limitdan katta.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const min = Math.max(0, bytes.length - 65_557);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= min; i -= 1) {
    if (view.getUint32(i, true) === ZIP_EOCD) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('ZIP tuzilmasi topilmadi.');
  const count = view.getUint16(eocd + 10, true);
  const centralOffset = view.getUint32(eocd + 16, true);
  if (count === 0xffff || centralOffset === 0xffffffff) throw new Error('Bu katta ZIP formati qo‘llab-quvvatlanmaydi.');
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const docs = [];
  let totalUncompressed = 0;
  let offset = centralOffset;
  for (let i = 0; i < count; i += 1) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== ZIP_CENTRAL) throw new Error('ZIP ro‘yxati buzilgan.');
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const nameStart = offset + 46;
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLength)).replace(/\\/g, '/');
    offset += 46 + nameLength + extraLength + commentLength;
    if (!isCoursePath(name)) continue;
    if (flags & 1) throw new Error(`${name}: parolli ZIP fayllari ochilmaydi.`);
    if (uncompressedSize > MAX_JSON_BYTES || totalUncompressed + uncompressedSize > MAX_ZIP_BYTES) {
      throw new Error('ZIP ichidagi kurs materiallari belgilangan hajm limitidan katta.');
    }
    if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== ZIP_LOCAL) throw new Error(`${name}: ZIP yozuvi buzilgan.`);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) throw new Error(`${name}: ZIP ma’lumoti to‘liq emas.`);
    const content = await inflateZipEntry(bytes.slice(dataStart, dataEnd), method);
    totalUncompressed += content.byteLength;
    if (content.byteLength > MAX_JSON_BYTES) throw new Error(`${name}: fayl hajmi 4 MB limitdan katta.`);
    docs.push(parseCourseJson(decoder.decode(content), name));
  }
  if (!docs.length) throw new Error('ZIP ichida courses/<kurs>/course.json fayllari topilmadi.');
  return docs;
}

function summarizeDocs(docs) {
  const titles = new Set();
  for (const doc of docs) {
    const title = normalizeName(doc.program.title);
    if (titles.has(title)) throw new Error(`To‘plam ichida kurs nomi takrorlangan: ${doc.program.title}`);
    titles.add(title);
  }
  return {
    topicCount: docs.reduce((sum, doc) => sum + doc.modules.length, 0),
    questionCount: docs.reduce((sum, doc) => sum + doc.modules.reduce((inner, mod) => inner + mod.quiz.questions.length, 0), 0),
    categories: [...new Set(docs.map((doc) => doc.program.categoryName.trim()))],
  };
}

function checkResult(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message || 'ma’lumot saqlanmadi.'}`);
}

export default function CourseBundleImport({ categories, addCategory, onBack }) {
  const zipInput = useRef(null);
  const folderInput = useRef(null);
  const [docs, setDocs] = useState([]);
  const [sourceName, setSourceName] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSelection(files, source) {
    setError(''); setNotice(''); setDocs([]); setSourceName(''); setProgress('Fayllar tekshirilmoqda…');
    try {
      const parsed = source === 'zip' ? await readCourseZip(files[0]) : await readCourseFolder(files);
      if (parsed.length > 200) throw new Error('Bir martada 200 tadan ortiq kurs yuklanmaydi.');
      const summary = summarizeDocs(parsed);
      setDocs(parsed); setSourceName(source === 'zip' ? files[0].name : `${parsed.length} ta kurs fayli`);
      setProgress(`${parsed.length} kurs · ${summary.topicCount} mavzu · ${summary.questionCount} savol`);
    } catch (e) {
      setError(e?.message || 'Kurs fayllarini o‘qib bo‘lmadi.'); setProgress('');
    }
  }

  async function importBundle() {
    if (!docs.length || busy) return;
    setBusy(true); setError(''); setNotice(''); setProgress('Takroriy kurslar va sohalar tekshirilmoqda…');
    const createdProgramIds = [];
    const createdLessonIds = [];
    const createdTestIds = [];
    try {
      const titles = docs.map((doc) => doc.program.title.trim());
      const existing = await supabase.from('course_programs').select('title').in('title', titles);
      checkResult(existing, 'Mavjud kurslarni tekshirish');
      const existingTitles = new Set((existing.data || []).map((row) => normalizeName(row.title)));
      const duplicates = titles.filter((title) => existingTitles.has(normalizeName(title)));
      if (duplicates.length) throw new Error(`Quyidagi kurslar allaqachon mavjud, takroran import qilinmadi: ${duplicates.slice(0, 5).join(', ')}${duplicates.length > 5 ? '…' : ''}`);

      let categoryRows = validCategoryRows(categories);
      let categoryMap = new Map(categoryRows.map((row) => [normalizeName(row.name), row.id]));
      const neededNames = [...new Set(docs.map((doc) => doc.program.categoryName.trim()))];
      const missingNames = neededNames.filter((name) => !categoryMap.has(normalizeName(name)));
      for (const name of missingNames) {
        if (typeof addCategory !== 'function' || !(await addCategory({ name }))) {
          throw new Error(`“${name}” sohasini yaratib bo‘lmadi. Importdan oldin Admin panel → Sohalar bo‘limini tekshiring.`);
        }
      }
      if (missingNames.length) {
        const fetched = await supabase.from('categories').select('id,name').in('name', missingNames);
        checkResult(fetched, 'Yangi sohalarni topish');
        categoryRows = [...categoryRows, ...validCategoryRows(fetched.data)];
        categoryMap = new Map(categoryRows.map((row) => [normalizeName(row.name), row.id]));
      }
      const unresolved = neededNames.filter((name) => !categoryMap.get(normalizeName(name)));
      if (unresolved.length) throw new Error(`Soha topilmadi: ${unresolved.join(', ')}.`);

      const auth = await supabase.auth.getUser();
      if (auth.error || !auth.data?.user) throw new Error('Admin sessiyasi topilmadi. Qayta kiring.');
      const user = auth.data.user;
      const author = user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'UpCourse admin';
      const programRows = [];
      const moduleRows = [];
      const courseRows = [];
      const testRows = [];
      const itemRows = [];

      for (const doc of docs) {
        const programId = uid(); createdProgramIds.push(programId);
        const program = doc.program;
        programRows.push({
          id: programId, title: program.title.trim(), subtitle: program.subtitle || '', description: program.description || '',
          category_id: categoryMap.get(normalizeName(program.categoryName)), level: program.level || 'beginner', language: program.language || 'uz',
          outcomes: Array.isArray(program.outcomes) ? program.outcomes : [], requirements: Array.isArray(program.requirements) ? program.requirements : [],
          audience: program.audience || '', pass_score: Number(program.passScore) || 67, certificate_enabled: program.certificateEnabled !== false,
          accent: program.accent || 'indigo', author, author_id: user.id, status: 'private',
        });
        doc.modules.forEach((mod, mi) => {
          const moduleId = uid(); const lessonId = uid(); const testId = uid();
          const lesson = mod.lesson; const quiz = mod.quiz;
          moduleRows.push({ id: moduleId, program_id: programId, position: mi, title: mod.title.trim(), description: mod.description || lesson.summary || '' });
          courseRows.push({
            id: lessonId, category_id: categoryMap.get(normalizeName(program.categoryName)), title: lesson.title.trim(),
            summary: lesson.summary || '', content: lesson.content, video_url: lesson.videoUrl || null,
            author, author_id: user.id, status: 'private',
          });
          createdLessonIds.push(lessonId);
          testRows.push({
            id: testId, category_id: categoryMap.get(normalizeName(program.categoryName)), title: quiz.title.trim(),
            description: quiz.description || '', questions: quiz.questions, author, author_id: user.id, status: 'private',
          });
          createdTestIds.push(testId);
          itemRows.push({ id: uid(), program_id: programId, module_id: moduleId, position: 0, kind: 'lesson', course_id: lessonId, test_id: null, title: lesson.title.trim(), duration_min: Math.min(600, Math.max(1, Number(lesson.durationMin) || 12)) });
          itemRows.push({ id: uid(), program_id: programId, module_id: moduleId, position: 1, kind: 'quiz', course_id: null, test_id: testId, title: quiz.title.trim(), duration_min: 5 });
        });
      }

      setProgress(`Kurslar tayyorlanmoqda: ${programRows.length} ta`);
      const programs = await supabase.from('course_programs').insert(programRows); checkResult(programs, 'Kurs dasturlarini saqlash');
      const modules = await supabase.from('course_modules').insert(moduleRows); checkResult(modules, 'Mavzularni saqlash');
      const lessons = await supabase.from('courses').insert(courseRows); checkResult(lessons, 'Darslarni saqlash');
      const tests = await supabase.from('tests').insert(testRows); checkResult(tests, 'Testlarni saqlash');
      const items = await supabase.from('course_items').insert(itemRows); checkResult(items, 'Kurs tarkibini bog‘lash');

      const [publishedPrograms, publishedLessons, publishedTests] = await Promise.all([
        supabase.from('course_programs').update({ status: 'approved' }).in('id', createdProgramIds),
        supabase.from('courses').update({ status: 'approved' }).in('id', createdLessonIds),
        supabase.from('tests').update({ status: 'approved' }).in('id', createdTestIds),
      ]);
      checkResult(publishedPrograms, 'Kurslarni e’lon qilish');
      checkResult(publishedLessons, 'Darslarni e’lon qilish');
      checkResult(publishedTests, 'Testlarni e’lon qilish');
      const summary = summarizeDocs(docs);
      setNotice(`${programRows.length} ta kurs, ${summary.topicCount} ta mavzu va ${summary.questionCount} ta test savoli import qilindi.`);
      setProgress(''); setDocs([]); setSourceName('');
    } catch (e) {
      setError(e?.message || 'Import yakunlanmadi.');
      setProgress('Import xatoligi yuz berdi; yaratilgan kurs ma’lumotlari bekor qilinmoqda…');
      await Promise.allSettled([
        createdLessonIds.length ? supabase.from('courses').delete().in('id', createdLessonIds) : Promise.resolve(),
        createdTestIds.length ? supabase.from('tests').delete().in('id', createdTestIds) : Promise.resolve(),
        createdProgramIds.length ? supabase.from('course_programs').delete().in('id', createdProgramIds) : Promise.resolve(),
      ]);
      setProgress('');
    } finally { setBusy(false); }
  }

  const summary = docs.length ? summarizeDocs(docs) : null;
  const cardStyle = { background: C.surface, border: `1px solid ${C.rule}`, color: C.ink };
  const buttonStyle = { ...fontBody, border: `1px solid ${C.rule}`, background: C.paper, color: C.ink };

  return (
    <div>
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-[15px] mb-5 focus-visible:outline focus-visible:outline-2" style={{ ...fontBody, color: C.inkSoft, outlineColor: C.gold }}>
        <ArrowLeft size={15} /> Admin panel
      </button>
      <SectionHeading eyebrow="Kurslar to‘plami" title="Kurs fayllarini import qilish" />
      <p className="text-sm mb-5 max-w-3xl" style={{ ...fontBody, color: C.inkSoft }}>
        ZIP faylni tanlang yoki courses papkasi bor katalogni oching. Kurslar, mavzular va testlar mavjud kurs tizimiga bog‘lanadi; mos bo‘lmagan fayl avval tekshiruvda to‘xtaydi.
      </p>
      <input ref={zipInput} type="file" accept=".zip,application/zip" className="hidden" onChange={(event) => { if (event.target.files?.length) handleSelection(event.target.files, 'zip'); event.target.value = ''; }} />
      <input ref={folderInput} type="file" webkitdirectory="" directory="" multiple className="hidden" onChange={(event) => { if (event.target.files?.length) handleSelection(event.target.files, 'folder'); event.target.value = ''; }} />
      <div className="grid sm:grid-cols-2 gap-3 max-w-3xl">
        <button type="button" onClick={() => zipInput.current?.click()} disabled={busy} className="flex items-center gap-3 p-4 rounded-sm text-left transition-transform hover:-translate-y-0.5 disabled:opacity-50" style={cardStyle}>
          <FileArchive size={20} style={{ color: C.gold }} />
          <span><strong className="block" style={{ ...fontBody }}>ZIP yuklash</strong><small style={{ ...fontMono, color: C.inkSoft }}>Tavsiya qilinadi · .zip</small></span>
        </button>
        <button type="button" onClick={() => folderInput.current?.click()} disabled={busy} className="flex items-center gap-3 p-4 rounded-sm text-left transition-transform hover:-translate-y-0.5 disabled:opacity-50" style={cardStyle}>
          <FolderOpen size={20} style={{ color: C.gold }} />
          <span><strong className="block" style={{ ...fontBody }}>Oddiy papka tanlash</strong><small style={{ ...fontMono, color: C.inkSoft }}>courses ichidagi kurs papkalari bilan</small></span>
        </button>
      </div>
      {sourceName && <p className="mt-3 text-xs" style={{ ...fontMono, color: C.inkSoft }}>Tanlangan: {sourceName}</p>}
      {progress && <p className="mt-4 inline-flex items-center gap-2 text-sm" role="status" style={{ ...fontBody, color: C.inkSoft }}><Loader2 size={15} className={busy || progress.includes('tekshirilmoqda') ? 'animate-spin' : ''} /> {progress}</p>}
      {error && <div role="alert" className="mt-4 flex items-start gap-2 rounded-sm p-3 text-sm max-w-3xl" style={{ ...fontBody, background: C.redSoft || C.surface, color: C.red }}><AlertTriangle size={17} /> <span>{error}</span></div>}
      {notice && <div role="status" className="mt-4 flex items-start gap-2 rounded-sm p-3 text-sm max-w-3xl" style={{ ...fontBody, background: C.accentSoft || C.surface, color: C.accent }}><CheckCircle2 size={17} /> <span>{notice}</span></div>}
      {summary && (
        <section className="mt-5 max-w-3xl rounded-sm p-4 sm:p-5" style={cardStyle} aria-live="polite">
          <h3 className="font-medium text-base" style={{ ...fontBody }}>Importdan oldingi tekshiruv</h3>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm" style={{ ...fontBody, color: C.inkSoft }}>
            <div><strong style={{ color: C.ink }}>{docs.length}</strong><br />kurs</div>
            <div><strong style={{ color: C.ink }}>{summary.topicCount}</strong><br />mavzu</div>
            <div><strong style={{ color: C.ink }}>{summary.questionCount}</strong><br />savol</div>
            <div><strong style={{ color: C.ink }}>{summary.categories.length}</strong><br />soha</div>
          </div>
          <div className="mt-4 text-xs" style={{ ...fontMono, color: C.inkSoft }}>Sohalar: {summary.categories.join(' · ')}</div>
          <ul className="mt-3 text-sm grid sm:grid-cols-2 gap-x-5 gap-y-1" style={{ ...fontBody, color: C.inkSoft }}>
            {docs.slice(0, 8).map((doc) => <li key={doc.slug || doc.program.title} className="truncate">{doc.program.title}</li>)}
            {docs.length > 8 && <li>yana {docs.length - 8} ta kurs</li>}
          </ul>
          <p className="mt-4 text-xs" style={{ ...fontBody, color: C.inkSoft }}>Import qilinganda kurslar admin tomonidan tasdiqlangan holatda saytda ko‘rinadi. Takroriy kurs nomlari va noto‘g‘ri test javoblari importdan oldin to‘xtatiladi.</p>
          <button type="button" disabled={busy || !docs.length} onClick={importBundle} className="mt-4 inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-sm disabled:opacity-50" style={{ ...fontBody, color: C.white, background: C.cover }}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {busy ? 'Import qilinmoqda…' : 'Kurslarni import qilish'}
          </button>
        </section>
      )}
    </div>
  );
}
