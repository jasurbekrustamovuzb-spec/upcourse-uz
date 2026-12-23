export const norm = (s = '') => s.toLowerCase().replace(/[ʻʼ‘’`']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const words = (s = '') => s.split(/\s+/).filter(Boolean);

// Keep list entries and paragraph boundaries in the source.
export function sentences(text) {
  return text.split(/\r?\n/).flatMap(line => {
    const clean = line.replace(/^\s*(?:•|\d+\.)\s*/, '').trim();
    if (!clean) return [];
    const result = [];
    for (const fragment of clean.match(/[^.!?]+[.!?]+(?:[»”"])?|[^.!?]+$/g) || []) {
      const s = fragment.trim();
      if (!s) continue;
      if (result.length && /(?:\b(?:mil|avv|asr|mas|masal)\.|\b\p{Lu}\.)$/u.test(result.at(-1))) result[result.length - 1] += ' ' + s;
      else result.push(s);
    }
    return result;
  });
}

export function range(text, quote) {
  const w = words(text).map(norm), q = words(quote).map(norm);
  if (!q.length) return null;
  for (let i = 0; i + q.length <= w.length; i++) {
    if (q.every((x, k) => w[i + k] === x)) return [i, i + q.length - 1];
  }
  return null;
}

// Each source sentence gets its own exercise. The answer is always from the source.
export function makeParts(text) {
  return sentences(text).map((quote, i) => {
    const w = words(quote);
    const split = Math.max(0, Math.min(w.length - 1, Math.ceil(w.length * 0.5)));
    return { quote, prompt: w.slice(0, split).join(' '), answer: w.slice(split).join(' '), index: i };
  });
}

export function compare(text, student) {
  const stems = s => words(norm(s)).filter(w => w.length > 3 || /\d/.test(w)).map(w => w.slice(0, 5));
  const have = new Set(stems(student));
  const list = sentences(text).map(s => {
    const keys = [...new Set(stems(s))];
    const coverage = keys.length ? keys.filter(k => have.has(k)).length / keys.length : 0;
    return { s, status: coverage >= .7 ? 'full' : coverage >= .3 ? 'partial' : 'none' };
  });
  const points = list.reduce((n, x) => n + (x.status === 'full' ? 1 : x.status === 'partial' ? .5 : 0), 0);
  return { list, errors: [], score: list.length ? Math.round(10 * points / list.length) : 0 };
}

export function fromAI(text, student, result) {
  const all = sentences(text);
  if (!Array.isArray(result?.sentences)) throw new Error('format');
  const list = all.map((s, i) => {
    const status = result.sentences.find(x => x.i === i)?.status;
    return { s, status: status === 'full' || status === 'partial' ? status : 'none' };
  });
  const errors = (Array.isArray(result.errors) ? result.errors : []).filter(e =>
    Number.isInteger(e.i) && all[e.i] && typeof e.student_quote === 'string' && e.student_quote && student.includes(e.student_quote));
  const points = list.reduce((n, x) => n + (x.status === 'full' ? 1 : x.status === 'partial' ? .5 : 0), 0);
  return { list, errors, score: Math.max(0, Math.round(10 * points / (list.length || 1)) - errors.length) };
}
