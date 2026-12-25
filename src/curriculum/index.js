import { makeSkillRng } from '../engine/prng.js';
import { MATH_SKILLS, generateMathItem } from './math.js';
import { SCIENCE_SKILLS, SCIENCE_BANK } from './science.js';
import { ENGLISH_SKILLS, ENGLISH_BANK } from './english.js';
import { GERMAN_SKILLS, GERMAN_BANK } from './german.js';
import { CODING_SKILLS, generateCodingItem } from './coding.js';

export const SUBJECTS = [
  { id: 'math', title: 'Math', icon: '📐', accent: '#2563EB', soft: '#EFF6FF', description: 'Fractions, pre-algebra, ratios & geometry' },
  { id: 'science', title: 'Science', icon: '🔬', accent: '#059669', soft: '#ECFDF5', description: 'Biology, forces, Earth & scientific method' },
  { id: 'english', title: 'English', icon: '📚', accent: '#7C3AED', soft: '#F5F3FF', description: 'Reading, grammar, roots & creative writing' },
  { id: 'german', title: 'German', icon: '🇩🇪', accent: '#D97706', soft: '#FFFBEB', description: 'Vocabulary, der/die/das, verbs & reading' },
  { id: 'coding', title: 'Coding & Logic', icon: '💻', accent: '#E11D48', soft: '#FFF1F2', description: 'Loops, logic, debugging & binary patterns' }
];

export const ALL_SKILLS = [
  ...MATH_SKILLS,
  ...SCIENCE_SKILLS,
  ...ENGLISH_SKILLS,
  ...GERMAN_SKILLS,
  ...CODING_SKILLS
];

export const ALL_SKILL_IDS = ALL_SKILLS.map((s) => s.id);

export const SKILL_MAP = Object.fromEntries(ALL_SKILLS.map((s) => [s.id, s]));

export const SUBJECT_SKILL_MAP = SUBJECTS.reduce((acc, subj) => {
  acc[subj.id] = ALL_SKILLS.filter((s) => s.subjectId === subj.id).map((s) => s.id);
  return acc;
}, {});

const STATIC_BANKS = {
  ...SCIENCE_BANK,
  ...ENGLISH_BANK,
  ...GERMAN_BANK
};

function isGeneratorSkill(skillId) {
  return skillId.startsWith('math.') || skillId.startsWith('coding.');
}

/**
 * Deterministically fetch the next item for a skill & tier, avoiding repeats of the last 5 prompts when possible.
 */
export function getItemForSkill(skillId, tier, counter = 0, recentPrompts = []) {
  const safeTier = Math.max(1, Math.min(3, Math.round(Number(tier) || 1)));
  const recentSet = new Set((recentPrompts || []).slice(-5));

  if (isGeneratorSkill(skillId)) {
    let candidate = null;
    for (let offset = 0; offset < 12; offset += 1) {
      const rng = makeSkillRng(skillId, safeTier, counter + offset);
      candidate = skillId.startsWith('math.')
        ? generateMathItem(skillId, safeTier, rng)
        : generateCodingItem(skillId, safeTier, rng);
      if (!recentSet.has(candidate.prompt)) {
        return candidate;
      }
    }
    return candidate;
  }

  const skillBank = STATIC_BANKS[skillId];
  if (!skillBank) {
    throw new Error(`Unknown skillId: ${skillId}`);
  }
  const pool = skillBank[safeTier] || skillBank[1];
  const idx = Math.abs(Math.floor(counter)) % pool.length;
  const picked = pool[idx];
  return {
    ...picked,
    skillId,
    subjectId: SKILL_MAP[skillId].subjectId,
    tier: safeTier,
    seed: idx
  };
}

/**
 * Fixed-seed 10-question Diagnostic Check (2 Tier-2 questions per subject).
 */
export function getDiagnosticItems() {
  const plan = [
    ['math.fractions', 2, 101],
    ['math.prealgebra', 2, 102],
    ['science.biology', 2, 0],
    ['science.method', 2, 0],
    ['english.reading', 2, 0],
    ['english.grammar', 2, 0],
    ['german.articles', 2, 0],
    ['german.verbs', 2, 0],
    ['coding.loops', 2, 101],
    ['coding.conditionals', 2, 102]
  ];
  return plan.map(([skillId, tier, counter], i) => ({
    ...getItemForSkill(skillId, tier, counter),
    diagnosticIndex: i
  }));
}
