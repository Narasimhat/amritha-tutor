import { describe, expect, it } from 'vitest';
import { ALL_SKILLS, ALL_SKILL_IDS, SUBJECTS, getDiagnosticItems, getItemForSkill } from '../src/curriculum/index.js';
import { checkAnswer } from '../src/engine/normalize.js';

describe('curriculum & 500-seed generator sweep', () => {
  it('defines 5 subjects and 20 skills with 2 hints and an explanation per tier', () => {
    expect(SUBJECTS.length).toBe(5);
    expect(ALL_SKILLS.length).toBe(20);
    for (const skillId of ALL_SKILL_IDS) {
      for (const tier of [1, 2, 3]) {
        const item = getItemForSkill(skillId, tier, 0);
        expect(item.prompt.length).toBeGreaterThan(10);
        expect(Array.isArray(item.hints) && item.hints.length).toBe(2);
        expect(item.explanation.length).toBeGreaterThan(10);
        if (!item.isRubricOnly) {
          expect(checkAnswer(item, item.answer).isCorrect).toBe(true);
        }
      }
    }
  });

  it('sweeps 500 seeds per generator skill across all 3 tiers and verifies solvability', () => {
    const generatorSkills = ALL_SKILL_IDS.filter((id) => id.startsWith('math.') || id.startsWith('coding.'));
    expect(generatorSkills.length).toBe(8);

    for (const skillId of generatorSkills) {
      for (const tier of [1, 2, 3]) {
        for (let seed = 0; seed < 500; seed += 1) {
          const item = getItemForSkill(skillId, tier, seed);
          expect(item.hints.length).toBe(2);
          expect(item.explanation.length).toBeGreaterThan(5);
          expect(item.prompt).not.toContain('NaN');
          expect(item.prompt).not.toContain('Infinity');
          expect(checkAnswer(item, item.answer).isCorrect).toBe(true);
        }
      }
    }
  });

  it('produces 10 fixed-seed diagnostic items (2 per subject)', () => {
    const diag = getDiagnosticItems();
    expect(diag.length).toBe(10);
    const counts = {};
    for (const item of diag) {
      counts[item.subjectId] = (counts[item.subjectId] || 0) + 1;
      expect(checkAnswer(item, item.answer).isCorrect).toBe(true);
    }
    expect(Object.values(counts)).toEqual([2, 2, 2, 2, 2]);
  });
});
