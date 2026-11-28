import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, levelFor, QUESTION_IDS } from '../analysis.mjs';
import { ITEMS, TRAITS } from '../survey-content.mjs';
import { FEEDBACK, LEVEL_LABELS } from '../feedback-content.mjs';

function answersFor(value) {
  return Object.fromEntries(ITEMS.map((item) => [item.id, value]));
}

test('문서의 30문항과 역채점 9개가 정확히 배정된다', () => {
  assert.equal(ITEMS.length, 30);
  assert.deepEqual(QUESTION_IDS, ITEMS.map((item) => item.id));
  assert.equal(new Set(QUESTION_IDS).size, 30);
  assert.deepEqual(TRAITS.map((trait) => ITEMS.filter((item) => item.trait === trait.id).length), [10, 10, 10]);
  assert.deepEqual(ITEMS.filter((item) => item.reverse).map((item) => item.id), [
    'P2', 'P3', 'P4', 'A3', 'A4', 'A9', 'T2', 'T3', 'T4',
  ]);
});

test('역채점 후 영역별 10문항의 평균만 계산한다', () => {
  const high = analyze(answersFor(5));
  const low = analyze(answersFor(1));
  assert.deepEqual(high, { scores: { H1: 3.8, H2: 3.8, H3: 3.8 }, levels: { H1: 'HIGH', H2: 'HIGH', H3: 'HIGH' } });
  assert.deepEqual(low, { scores: { H1: 2.2, H2: 2.2, H3: 2.2 }, levels: { H1: 'LOW', H2: 'LOW', H3: 'LOW' } });
});

test('2.5점과 3.5점 경계를 반올림 전 점수에 적용하고 피드백을 제공한다', () => {
  assert.equal(levelFor(1), 'LOW');
  assert.equal(levelFor(2.499999), 'LOW');
  assert.equal(levelFor(2.5), 'MIXED');
  assert.equal(levelFor(3.499999), 'MIXED');
  assert.equal(levelFor(3.5), 'HIGH');
  assert.equal(levelFor(5), 'HIGH');
  for (const trait of TRAITS) {
    for (const level of Object.keys(LEVEL_LABELS)) {
      assert.ok(FEEDBACK[trait.id][level].length > 20);
    }
  }
});

test('응답 누락이나 척도 밖 값으로 결과를 만들지 않는다', () => {
  const missing = answersFor(3);
  delete missing.P10;
  assert.throws(() => analyze(missing), /P10/);
  const invalid = answersFor(3);
  invalid.T1 = 6;
  assert.throws(() => analyze(invalid), /T1/);
});
