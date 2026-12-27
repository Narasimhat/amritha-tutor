import { recommendNextSkills } from '../engine/adaptiveEngine.js';
import { SKILL_MAP } from '../curriculum/index.js';
import { careers, projects } from './library.js';
import { dateKey } from './store.js';

export const foundations = {
  'math.wordproblems': 'math.fractions',
  'math.prealgebra': 'math.fractions',
  'coding.debugging': 'coding.conditionals',
  'coding.conditionals': 'coding.loops',
  'german.reading': 'german.vocab',
  'english.writing': 'english.reading',
  'science.physics': 'science.method',
};
export function plan(profile, book, now) {
  const today = dateKey(now),
    index = (now.getDay() + 6) % 7;
  const pool = recommendNextSkills(profile, now, 7).map((s) => s.skillId);
  const focus = Object.hasOwn(SKILL_MAP, book.focus) ? book.focus : null;
  const base = foundations[focus];
  if (focus)
    pool[index] =
      base && profile.skills[base].mastery < 50 && !book.skipBase
        ? base
        : focus;
  const days = pool.map((skill, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() + i - index);
    const day = dateKey(d);
    const saved = book['plan/' + day];
    return { day, skill: Object.hasOwn(SKILL_MAP, saved) ? saved : skill };
  });
  const favorites = careers.filter((c) => book['again/' + c.title] === 'Yes');
  const interests = (
    book.likes ||
    profile.learnerModel?.interests?.join(',') ||
    ''
  )
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const ranked = careers
    .filter((c) => !book['tried/' + c.title])
    .map((c) => ({
      c,
      score:
        Number(favorites.some((f) => f.area === c.area)) +
        2 *
          Number(
            interests.some((t) =>
              Object.values(c).join(' ').toLowerCase().includes(t),
            ),
          ),
    }))
    .sort((a, b) => b.score - a.score);
  const top = ranked.filter((x) => x.score === ranked[0].score);
  const week = Math.floor(Date.parse(days[0].day) / 604800000);
  const career =
    top[week % top.length]?.c || favorites[0] || careers[week % careers.length];
  const project =
    projects.find(([name]) => name === book.project) || projects[0];
  return { days, today, index, career, project, skill: days[index].skill };
}
