import { ITEMS, TRAITS } from './survey-content.mjs';

export const QUESTION_IDS = ITEMS.map((item) => item.id);

export function levelFor(score) {
  if (score < 2.5) return 'LOW';
  if (score < 3.5) return 'MIXED';
  return 'HIGH';
}

export function analyze(answers) {
  for (const item of ITEMS) {
    const value = answers[item.id];
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new Error(`응답이 올바르지 않습니다: ${item.id}`);
    }
  }

  const scores = Object.fromEntries(TRAITS.map((trait) => {
    const items = ITEMS.filter((item) => item.trait === trait.id);
    const sum = items.reduce((total, item) => total + (item.reverse ? 6 - answers[item.id] : answers[item.id]), 0);
    return [trait.id, sum / items.length];
  }));

  const levels = Object.fromEntries(TRAITS.map((trait) => [trait.id, levelFor(scores[trait.id])]));
  const strategyTraits = TRAITS.filter((trait) => levels[trait.id] === 'HIGH').map((trait) => trait.id);
  const extraKeys = [];
  if (strategyTraits.length >= 2) extraKeys.push('MULTI_HIGH');
  if (TRAITS.every((trait) => levels[trait.id] === 'MIXED')) extraKeys.push('ALL_MIXED');
  extraKeys.push('NO_PRIMARY');
  return { scores, levels, strategyTraits, extraKeys };
}
