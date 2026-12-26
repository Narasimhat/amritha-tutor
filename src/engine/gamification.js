/**
 * Pure gamification engine:
 * - Daily Mini-Mission (5 quests/day) & Day Streak
 * - Unlockable Space Companion & Star Map items (tied to space, animals, books, drawing)
 * - Achievement Badges computed deterministically from profile progress
 */

export const DAILY_GOAL_COUNT = 5;

export const SPACE_COMPANIONS = [
  { id: 'astro_cat', name: 'Astro-Cat', emoji: '🐱‍🚀', cost: 0, tagline: 'Your cosmic study co-pilot!' },
  { id: 'star_fox', name: 'Star-Fox', emoji: '🦊', cost: 25, tagline: 'Spots clever patterns in Math & Coding' },
  { id: 'nebula_owl', name: 'Nebula Owl', emoji: '🦉', cost: 50, tagline: 'Master of Reading, Science & German' },
  { id: 'comet_bunny', name: 'Comet Bunny', emoji: '🐰', cost: 85, tagline: 'Hops across planets at lightspeed' },
  { id: 'galaxy_dragon', name: 'Galaxy Dragon', emoji: '🐉', cost: 130, tagline: 'Legendary Tier-3 Challenger guardian' }
];

export const STAR_MAP_PLANETS = [
  { id: 'moon_base', name: 'Luna Base', emoji: '🌙', minStars: 0 },
  { id: 'mars_rover', name: 'Red Planet', emoji: '🪐', minStars: 30 },
  { id: 'book_nebula', name: 'Book Nebula', emoji: '📚', minStars: 65 },
  { id: 'art_aurora', name: 'Aurora Studio', emoji: '🎨', minStars: 110 },
  { id: 'supernova_crown', name: 'Supernova Peak', emoji: '✨', minStars: 160 }
];

function toLocalDayKey(isoOrDate) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (!Number.isFinite(d.getTime())) return null;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Count how many quests were completed today and current consecutive day streak.
 */
export function computeDailyProgress(profile, now = new Date()) {
  const todayKey = toLocalDayKey(now);
  const attempts = profile?.recentAttempts || [];
  let todayCount = 0;
  const daySet = new Set();

  for (const a of attempts) {
    const dk = toLocalDayKey(a?.at);
    if (!dk) continue;
    daySet.add(dk);
    if (dk === todayKey) todayCount += 1;
  }

  let dayStreak = 0;
  const cursor = new Date(now instanceof Date ? now.getTime() : Date.parse(now));
  // If she hasn't practiced yet today, still show yesterday's active streak
  if (!daySet.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (daySet.has(toLocalDayKey(cursor))) {
    dayStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    todayCount,
    dailyGoal: DAILY_GOAL_COUNT,
    goalMet: todayCount >= DAILY_GOAL_COUNT,
    dayStreak
  };
}

/**
 * Compute earned badges from profile stats (deterministic, zero extra storage required).
 */
export function computeBadges(profile, now = new Date()) {
  const skills = Object.values(profile?.skills || {});
  const totalAttempts = skills.reduce((sum, s) => sum + (s.attempts || 0), 0);
  const maxStreak = skills.reduce((best, s) => Math.max(best, s.streak || 0), 0);
  const masteredCount = skills.filter((s) => s.mastery >= 90 && s.attempts > 0).length;
  const subjectsPracticed = new Set(
    skills.filter((s) => s.attempts > 0).map((s) => String(s.skillId).split('.')[0])
  ).size;
  const daily = computeDailyProgress(profile, now);

  const catalog = [
    {
      id: 'first_quest',
      emoji: '🚀',
      title: 'Blast Off',
      desc: 'Complete your first practice question',
      earned: totalAttempts >= 1
    },
    {
      id: 'daily_hero',
      emoji: '🌟',
      title: 'Daily Mission',
      desc: `Finish ${DAILY_GOAL_COUNT} quests in one day`,
      earned: daily.goalMet
    },
    {
      id: 'streak_5',
      emoji: '🔥',
      title: 'Hot Streak',
      desc: '5 correct answers in a row on one skill',
      earned: maxStreak >= 5
    },
    {
      id: 'streak_10',
      emoji: '⚡',
      title: 'Unstoppable 10',
      desc: '10 correct answers in a row on one skill',
      earned: maxStreak >= 10
    },
    {
      id: 'skill_master',
      emoji: '🏆',
      title: 'Skill Master',
      desc: 'Reach 90%+ mastery on any practiced skill',
      earned: masteredCount >= 1
    },
    {
      id: 'polymath',
      emoji: '🌈',
      title: '5-Subject Explorer',
      desc: 'Practice across at least 3 different subjects',
      earned: subjectsPracticed >= 3
    },
    {
      id: 'star_collector',
      emoji: '💫',
      title: 'Star Collector',
      desc: 'Earn 50 total stars',
      earned: (profile?.totalStars || 0) >= 50
    }
  ];

  return catalog;
}

export function getUnlockedCompanions(profile) {
  const stars = profile?.totalStars || 0;
  return SPACE_COMPANIONS.filter((c) => stars >= c.cost);
}

export function getActiveCompanion(profile) {
  const unlocked = getUnlockedCompanions(profile);
  const chosenId = profile?.learnerModel?.activeCompanionId;
  const found = unlocked.find((c) => c.id === chosenId);
  return found || unlocked[unlocked.length - 1] || SPACE_COMPANIONS[0];
}
