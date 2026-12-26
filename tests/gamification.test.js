import { describe, it, expect } from 'vitest';
import {
  computeBadges,
  computeDailyProgress,
  getActiveCompanion,
  getUnlockedCompanions
} from '../src/engine/gamification.js';
import { checkAnswer } from '../src/engine/normalize.js';
import { createInitialProfile, recommendNextSkills } from '../src/engine/adaptiveEngine.js';

describe('gamification & engagement upgrades', () => {
  it('tracks daily mission progress, day streak, badges, and companion unlocks', () => {
    const now = new Date('2026-12-26T20:00:00Z');
    const profile = {
      totalStars: 55,
      skills: {
        'math.fractions': { skillId: 'math.fractions', mastery: 75, tier: 2, streak: 3, attempts: 5 },
        'coding.conditionals': { skillId: 'coding.conditionals', mastery: 100, tier: 3, streak: 11, attempts: 20 },
        'german.vocab': { skillId: 'german.vocab', mastery: 80, tier: 3, streak: 2, attempts: 2 }
      },
      recentAttempts: [
        { at: '2026-12-26T19:40:00Z' },
        { at: '2026-12-26T19:35:00Z' },
        { at: '2026-12-26T19:30:00Z' },
        { at: '2026-12-26T19:25:00Z' },
        { at: '2026-12-26T19:20:00Z' },
        { at: '2026-12-25T18:00:00Z' }
      ],
      learnerModel: { activeCompanionId: 'star_fox' }
    };

    const daily = computeDailyProgress(profile, now);
    expect(daily.todayCount).toBe(5);
    expect(daily.goalMet).toBe(true);
    expect(daily.dayStreak).toBe(2);

    const unlocked = getUnlockedCompanions(profile);
    expect(unlocked.map((c) => c.id)).toEqual(['astro_cat', 'star_fox', 'nebula_owl']);
    expect(getActiveCompanion(profile).id).toBe('star_fox');

    const badges = computeBadges(profile, now);
    expect(badges.every((b) => b.earned)).toBe(true);
  });

  it('mixes distinct subjects across Today Quest recommendations', () => {
    const now = new Date('2026-12-26T20:00:00Z');
    const profile = createInitialProfile([
      'coding.loops',
      'coding.debugging',
      'coding.patterns',
      'math.fractions',
      'science.biology'
    ]);
    const recs = recommendNextSkills(profile, now, 3);
    const subjects = new Set(recs.map((r) => r.skillId.split('.')[0]));
    expect(subjects.size).toBe(3);
  });

  it('accepts simplified integer equivalents and x = N format in math grading', () => {
    expect(checkAnswer({ answerType: 'fraction', answer: '1' }, '1').isCorrect).toBe(true);
    expect(checkAnswer({ answerType: 'fraction', answer: '1/2' }, '0.5').isCorrect).toBe(true);
    expect(checkAnswer({ answerType: 'number', answer: '7' }, 'x = 7').isCorrect).toBe(true);
  });
});
