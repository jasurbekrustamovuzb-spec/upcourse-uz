// Barcha tekshiruvlar foydalanuvchi matniga tayanadi.
export const norm = (s) => s.toLowerCase().replace(/[ʻʼ‘’`']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const stems = (s) => norm(s).split(' ').filter((w) => w.length > 3 || /\d/.test(w)).map((w) => w.slice(0, 5));
// "mil. avv. VI", "E. fon" kabi qisqartmalarda gap bo‘linmaydi; ro‘yxat raqamlari tashlanadi
export const sentences = (t) => t.split('\n').flatMap((line) => line.replace(/^\s*(•|\d+\.)\s*/, '')
  .split(/([.!?]+\s+(?=[A-ZO‘«]))/)
  .reduce((out, part, i) => {
    if (i % 2) out[out.length - 1] += part.trim();
    else if (out.length && /(\b(mil|avv)\.|(^|\s)\p{Lu}\.)$/u.test(out[out.length - 1])) out[out.length - 1] += ` ${part}`;
    else out.push(part);
    return out;
  }, [])).map((s) => s.trim()).filter((s) => stems(s).length);

// "### Savol" yoki "1. Savol" ko‘rinishidagi matn; bir xil savollar birlashtiriladi
export function parseQuestions(raw) {
  let blocks = [];
  if (/^\s*###/m.test(raw)) blocks = raw.split(/^\s*###\s*/m).map((b) => b.trim().split('\n'));
  else for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^(\d+)\.[ \t](.+)/);
    if (m && +m[1] === blocks.length + 1) blocks.push([m[2]]);
    else blocks.at(-1)?.push(line);
  }
  const seen = new Map();
  for (const [first = '', ...rest] of blocks) {
    const q = first.trim(), a = rest.join('\n').trim(), key = norm(q);
    if (q && sentences(a).length && !(seen.get(key)?.a.length >= a.length)) seen.set(key, { q, a });
  }
  return { items: [...seen.values()], total: blocks.length };
}
export const words = (t) => t.split(/\s+/).filter(Boolean);

export function range(text, quote) {
  const w = words(text).map(norm), q = words(quote).map(norm);
  for (let i = 0; i + q.length <= w.length; i++) if (q.every((x, k) => w[i + k] === x)) return [i, i + q.length - 1];
  return null;
}
export const localParts = (text) => sentences(text).map((s) => ({ q: `«${words(s).slice(0, 3).join(' ')}…» fikrini matndan to‘liq belgilang`, quote: s }));

export function compare(text, student) {
  const have = new Set(stems(student));
  const list = sentences(text).map((s) => {
    const k = stems(s), c = k.filter((x) => have.has(x)).length / k.length;
    return { s, status: c >= 0.6 ? 'full' : c >= 0.3 ? 'partial' : 'none', c };
  });
  const score = list.length ? Math.round((list.reduce((a, x) => a + Math.min(1, x.c / 0.7), 0) / list.length) * 10) : 0;
  return { list, score, errors: [] };
}
// Bahoni AI emas, kod hisoblaydi
export function fromAI(text, student, ai) {
  const all = sentences(text);
  const list = all.map((s, i) => {
    const st = ai.sentences?.find((x) => x.i === i)?.status;
    return { s, status: st === 'full' || st === 'partial' ? st : 'none' };
  });
  const errors = (ai.errors || []).filter((e) => all[e.i] && e.student_quote && student.includes(e.student_quote));
  const got = list.reduce((a, x) => a + (x.status === 'full' ? 1 : x.status === 'partial' ? 0.5 : 0), 0);
  return { list, errors, score: Math.max(0, Math.round((got / (all.length || 1)) * 10) - errors.length) };
}
