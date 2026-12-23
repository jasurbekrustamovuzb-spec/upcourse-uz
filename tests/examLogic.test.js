import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeParts, range, compare, fromAI } from '../src/examLogic.js';

const questions = JSON.parse(readFileSync(new URL('../src/falsafaQuestions.json', import.meta.url)));

test('all 87 original questions remain separate and ordered', () => {
  assert.equal(questions.length, 87);
  questions.forEach((q,i) => {
    assert.equal(q.number, i+1);
    assert.ok(q.a.trim());
    assert.ok(makeParts(q.a).length);
    for (const part of makeParts(q.a)) assert.ok(range(q.a,part.quote), q.id);
  });
});
test('local comparison and AI results use the reference', () => {
  const text = 'Falsafa donolikni sevishdir. U aqlga tayanadi.';
  assert.equal(compare(text,text).score, 10);
  const result = fromAI(text,'Falsafa', {sentences:[{i:0,status:'full'}],errors:[]});
  assert.equal(result.score, 5);
  assert.equal(result.list[1].status, 'none');
});
