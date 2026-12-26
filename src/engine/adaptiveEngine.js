/**
 * Pure adaptive mastery, diagnostic placement, and spaced-repetition engine.
 * Every function receives `now` (Date | number | ISO string) and never calls Date.now().
 */

const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_DAILY_REVIEWS = 10;

export function toTimestamp(now) {
  if (typeof now === 'number' && Number.isFinite(now)) return now;
  if (now instanceof Date && Number.isFinite(now.getTime())) return now.getTime();
  if (typeof now === 'string') {
    const parsed = Date.parse(now);
    if (Number.isFinite(parsed)) return parsed;
  }
  throw new Error('adaptiveEngine requires a valid `now` timestamp');
}

export function clampMastery(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function clampTier(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(3, n));
}

export function createInitialSkillState(skillId) {
  return {
    skillId,
    mastery: 0,
    tier: 1,
    streak: 0,
    missStreak: 0,
    attempts: 0,
    correct: 0,
    hintsUsed: 0,
    counter: 0,
    lastPracticedAt: null,
    nextReviewAt: null
  };
}

export function createInitialProfile(allSkillIds, learnerName = 'Amritha') {
  const skills = {};
  for (const id of allSkillIds) {
    skills[id] = createInitialSkillState(id);
  }
  return {
    schemaVersion: 1,
    learnerName: String(learnerName || '').trim().slice(0, 24),
    diagnosticCompleted: false,
    skills,
    recentAttempts: [],
    totalStars: 0
  };
}

export function computeReviewIntervalDays(mastery, isCorrect) {
  if (!isCorrect) return 1;
  if (mastery < 40) return 1;
  if (mastery < 70) return 3;
  if (mastery < 90) return 7;
  return 14;
}

/**
 * Pure update of a single skill after one practice attempt.
 * Rubric-only items (e.g. creative writing self-check) do not mutate mastery.
 */
export function recordAttempt(profile, { skillId, isCorrect, hintsUsed = 0, seed = null, isRubricOnly = false }, now) {
  const nowMs = toTimestamp(now);
  const nowIso = new Date(nowMs).toISOString();
  const prevSkill = profile.skills[skillId] || createInitialSkillState(skillId);

  if (isRubricOnly) {
    const updatedSkill = {
      ...prevSkill,
      counter: prevSkill.counter + 1,
      lastPracticedAt: nowIso
    };
    return {
      ...profile,
      skills: { ...profile.skills, [skillId]: updatedSkill },
      totalStars: profile.totalStars + 1,
      recentAttempts: [
        { skillId, isCorrect: true, hintsUsed: 0, seed, isRubricOnly: true, at: nowIso },
        ...(profile.recentAttempts || [])
      ].slice(0, 50)
    };
  }

  const usedHints = Math.max(0, Math.floor(Number(hintsUsed) || 0));
  let mastery = prevSkill.mastery;
  let tier = clampTier(prevSkill.tier);
  let streak = prevSkill.streak;
  let missStreak = prevSkill.missStreak;
  let tierChanged = false;
  let starsDelta = 0;

  if (isCorrect) {
    missStreak = 0;
    if (usedHints === 0) {
      mastery = clampMastery(mastery + 12);
      streak += 1;
      starsDelta = 2;
      if (streak >= 3 && tier < 3) {
        tier += 1;
        tierChanged = true;
      }
    } else {
      mastery = clampMastery(mastery + 6);
      streak = 0; // hint-assisted correct never promotes a tier
      starsDelta = 1;
    }
  } else {
    mastery = clampMastery(mastery - 8);
    streak = 0;
    missStreak += 1;
    if (missStreak >= 2 && tier > 1) {
      tier -= 1;
      tierChanged = true;
    }
  }

  if (tierChanged) {
    streak = 0;
    missStreak = 0;
  }

  const intervalDays = computeReviewIntervalDays(mastery, isCorrect);
  const nextReviewAt = new Date(nowMs + intervalDays * DAY_MS).toISOString();

  const updatedSkill = {
    ...prevSkill,
    mastery,
    tier,
    streak,
    missStreak,
    attempts: prevSkill.attempts + 1,
    correct: prevSkill.correct + (isCorrect ? 1 : 0),
    hintsUsed: prevSkill.hintsUsed + usedHints,
    counter: prevSkill.counter + 1,
    lastPracticedAt: nowIso,
    nextReviewAt
  };

  return {
    ...profile,
    skills: {
      ...profile.skills,
      [skillId]: updatedSkill
    },
    totalStars: profile.totalStars + starsDelta,
    recentAttempts: [
      {
        skillId,
        isCorrect: Boolean(isCorrect),
        hintsUsed: usedHints,
        tier: updatedSkill.tier,
        mastery: updatedSkill.mastery,
        seed,
        at: nowIso
      },
      ...(profile.recentAttempts || [])
    ].slice(0, 50)
  };
}

/**
 * Apply 10-question diagnostic results (2 per subject):
 * - 0/2 -> Tier 1 / mastery 25
 * - 1/2 -> Tier 2 / mastery 55
 * - 2/2 -> Tier 3 / mastery 75
 * Retake never lowers existing practice progress unless `confirmOverwrite: true`.
 */
export function applyDiagnosticResults(profile, subjectSkillMap, results, now, { confirmOverwrite = false } = {}) {
  const nowMs = toTimestamp(now);
  const nextReviewIso = new Date(nowMs + DAY_MS).toISOString();

  const scoresBySubject = {};
  for (const subjectId of Object.keys(subjectSkillMap)) {
    scoresBySubject[subjectId] = 0;
  }
  for (const r of results || []) {
    if (r && r.isCorrect && !r.dontKnow && scoresBySubject[r.subjectId] !== undefined) {
      scoresBySubject[r.subjectId] += 1;
    }
  }

  const updatedSkills = { ...profile.skills };
  for (const [subjectId, skillIds] of Object.entries(subjectSkillMap)) {
    const score = Math.min(2, scoresBySubject[subjectId] || 0);
    const targetTier = score === 2 ? 3 : score === 1 ? 2 : 1;
    const targetMastery = score === 2 ? 75 : score === 1 ? 55 : 25;

    for (const skillId of skillIds) {
      const existing = updatedSkills[skillId] || createInitialSkillState(skillId);
      const hasPractice = existing.attempts > 0 || existing.mastery > 0;
      if (hasPractice && !confirmOverwrite) {
        // Never lower existing progress on retake unless confirmed
        updatedSkills[skillId] = {
          ...existing,
          tier: Math.max(existing.tier, targetTier),
          mastery: Math.max(existing.mastery, targetMastery),
          nextReviewAt: existing.nextReviewAt || nextReviewIso
        };
      } else {
        updatedSkills[skillId] = {
          ...existing,
          tier: targetTier,
          mastery: targetMastery,
          streak: 0,
          missStreak: 0,
          nextReviewAt: nextReviewIso
        };
      }
    }
  }

  return {
    ...profile,
    diagnosticCompleted: true,
    skills: updatedSkills
  };
}

export function isSkillDue(skillState, now) {
  if (!skillState || !skillState.nextReviewAt) return false;
  const nowMs = toTimestamp(now);
  const dueMs = Date.parse(skillState.nextReviewAt);
  // Invalid or far-future clock-skewed dates (> 365 days out) count as due
  if (!Number.isFinite(dueMs)) return true;
  if (dueMs - nowMs > 365 * DAY_MS) return true;
  return dueMs <= nowMs;
}

/**
 * Deterministic daily review queue (capped at MAX_DAILY_REVIEWS = 10)
 * + next recommended skill.
 */
export function getDueReviewQueue(profile, now, cap = MAX_DAILY_REVIEWS) {
  const entries = Object.values(profile.skills || {});
  const due = entries.filter((s) => isSkillDue(s, now));
  due.sort((a, b) => {
    const aMs = Date.parse(a.nextReviewAt);
    const bMs = Date.parse(b.nextReviewAt);
    const safeA = Number.isFinite(aMs) ? aMs : 0;
    const safeB = Number.isFinite(bMs) ? bMs : 0;
    if (safeA !== safeB) return safeA - safeB;
    if (a.mastery !== b.mastery) return a.mastery - b.mastery;
    return a.skillId.localeCompare(b.skillId);
  });
  return due.slice(0, cap);
}

export function recommendNextSkills(profile, now, count = 3) {
  const due = getDueReviewQueue(profile, now, MAX_DAILY_REVIEWS);
  const allRemaining = Object.values(profile.skills || {})
    .sort((a, b) => {
      // Active low-mastery skills first, then unstarted, ties broken by skillId
      const aActive = a.attempts > 0 ? 0 : 1;
      const bActive = b.attempts > 0 ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      if (a.mastery !== b.mastery) return a.mastery - b.mastery;
      return a.skillId.localeCompare(b.skillId);
    });

  // Combine due reviews first, then prioritized remaining skills (deduplicated)
  const ordered = [];
  const seen = new Set();
  for (const s of [...due, ...allRemaining]) {
    if (!seen.has(s.skillId)) {
      seen.add(s.skillId);
      ordered.push(s);
    }
  }

  // Prefer distinct subjects across the recommended slots for engaging variety
  const picked = [];
  const usedSubjects = new Set();
  const deferred = [];
  for (const s of ordered) {
    if (picked.length >= count) break;
    const subj = String(s.skillId || '').split('.')[0];
    if (!usedSubjects.has(subj)) {
      usedSubjects.add(subj);
      picked.push(s);
    } else {
      deferred.push(s);
    }
  }
  for (const s of deferred) {
    if (picked.length >= count) break;
    picked.push(s);
  }
  return picked;
}
