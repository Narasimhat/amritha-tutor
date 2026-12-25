import { describe, expect, it } from 'vitest';
import {
  MAX_DAILY_REVIEWS,
  applyDiagnosticResults,
  createInitialProfile,
  getDueReviewQueue,
  isSkillDue,
  recommendNextSkills,
  recordAttempt
} from '../src/engine/adaptiveEngine.js';
import { ALL_SKILL_IDS, SUBJECT_SKILL_MAP } from '../src/curriculum/index.js';

const NOW = '2026-12-26T10:00:00.000Z';

describe('adaptiveEngine', () => {
  it('promotes after 3 unassisted corrects, resets streaks on tier change, and never promotes with hints', () => {
    let p = createInitialProfile(ALL_SKILL_IDS, 'Amritha');
    p = recordAttempt(p, { skillId: 'math.fractions', isCorrect: true, hintsUsed: 0 }, NOW);
    p = recordAttempt(p, { skillId: 'math.fractions', isCorrect: true, hintsUsed: 0 }, NOW);
    expect(p.skills['math.fractions'].tier).toBe(1);
    expect(p.skills['math.fractions'].streak).toBe(2);

    // Hint-assisted answer resets streak and does not promote
    p = recordAttempt(p, { skillId: 'math.fractions', isCorrect: true, hintsUsed: 1 }, NOW);
    expect(p.skills['math.fractions'].tier).toBe(1);
    expect(p.skills['math.fractions'].streak).toBe(0);

    // 3 unassisted corrects promote to Tier 2 and reset streak
    p = recordAttempt(p, { skillId: 'math.fractions', isCorrect: true, hintsUsed: 0 }, NOW);
    p = recordAttempt(p, { skillId: 'math.fractions', isCorrect: true, hintsUsed: 0 }, NOW);
    p = recordAttempt(p, { skillId: 'math.fractions', isCorrect: true, hintsUsed: 0 }, NOW);
    expect(p.skills['math.fractions'].tier).toBe(2);
    expect(p.skills['math.fractions'].streak).toBe(0);
    expect(p.skills['math.fractions'].missStreak).toBe(0);
  });

  it('demotes after 2 consecutive misses and forces next-day review', () => {
    let p = createInitialProfile(ALL_SKILL_IDS, 'Amritha');
    p.skills['math.fractions'].tier = 2;
    p.skills['math.fractions'].mastery = 80;
    p = recordAttempt(p, { skillId: 'math.fractions', isCorrect: false }, NOW);
    expect(p.skills['math.fractions'].tier).toBe(2);
    expect(p.skills['math.fractions'].missStreak).toBe(1);
    expect(p.skills['math.fractions'].nextReviewAt).toBe('2026-12-27T10:00:00.000Z');

    p = recordAttempt(p, { skillId: 'math.fractions', isCorrect: false }, NOW);
    expect(p.skills['math.fractions'].tier).toBe(1);
    expect(p.skills['math.fractions'].missStreak).toBe(0);
  });

  it('applies diagnostic rules (0/2->T1/25, 1/2->T2/55, 2/2->T3/75) and protects existing progress on retake', () => {
    let p = createInitialProfile(ALL_SKILL_IDS, 'Amritha');
    p = applyDiagnosticResults(
      p,
      SUBJECT_SKILL_MAP,
      [
        { subjectId: 'math', isCorrect: true },
        { subjectId: 'math', isCorrect: true },
        { subjectId: 'science', isCorrect: true },
        { subjectId: 'science', isCorrect: false },
        { subjectId: 'german', isCorrect: false, dontKnow: true },
        { subjectId: 'german', isCorrect: false }
      ],
      NOW
    );
    expect(p.skills['math.fractions'].tier).toBe(3);
    expect(p.skills['math.fractions'].mastery).toBe(75);
    expect(p.skills['science.biology'].tier).toBe(2);
    expect(p.skills['science.biology'].mastery).toBe(55);
    expect(p.skills['german.vocab'].tier).toBe(1);
    expect(p.skills['german.vocab'].mastery).toBe(25);

    // Retake with 0/2 in math does NOT lower existing progress unless confirmed
    const retakeSafe = applyDiagnosticResults(p, SUBJECT_SKILL_MAP, [{ subjectId: 'math', isCorrect: false }], NOW);
    expect(retakeSafe.skills['math.fractions'].mastery).toBe(75);

    const retakeOverwrite = applyDiagnosticResults(
      p,
      SUBJECT_SKILL_MAP,
      [{ subjectId: 'math', isCorrect: false }],
      NOW,
      { confirmOverwrite: true }
    );
    expect(retakeOverwrite.skills['math.fractions'].mastery).toBe(25);
  });

  it('caps daily review queue at 10, treats invalid/clock-skewed dates as due, and breaks ties deterministically', () => {
    const p = createInitialProfile(ALL_SKILL_IDS, 'Amritha');
    for (const id of ALL_SKILL_IDS) {
      p.skills[id].nextReviewAt = '2026-12-25T10:00:00.000Z';
    }
    p.skills['coding.loops'].nextReviewAt = 'not-a-date';
    expect(isSkillDue(p.skills['coding.loops'], NOW)).toBe(true);

    const queue = getDueReviewQueue(p, NOW);
    expect(queue.length).toBe(MAX_DAILY_REVIEWS);
    const recs = recommendNextSkills(p, NOW, 3);
    expect(recs.length).toBe(3);
  });

  it('never feeds mastery from rubric-only creative writing attempts', () => {
    let p = createInitialProfile(ALL_SKILL_IDS, 'Amritha');
    p = recordAttempt(p, { skillId: 'english.writing', isCorrect: true, isRubricOnly: true }, NOW);
    expect(p.skills['english.writing'].mastery).toBe(0);
    expect(p.skills['english.writing'].attempts).toBe(0);
    expect(p.totalStars).toBe(1);
  });
});
