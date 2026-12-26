import { parseRational } from './normalize.js';

/**
 * Pure Learner Model for v2 Interactive Multi-Agent Tutoring.
 * Tracks preferred teaching styles, per-style effectiveness, misconceptions,
 * interests, and validated dynamic curriculum items — strictly local in profile.
 */

export const TEACHING_STYLES = [
  { id: 'visual', label: 'Visual & Diagrams', icon: '🎨', desc: 'Step-by-step mental pictures, tables, and ASCII diagrams' },
  { id: 'story', label: 'Stories & Analogies', icon: '📖', desc: 'Everyday real-world stories and memorable analogies' },
  { id: 'stepwise', label: 'Guided Steps', icon: '🪜', desc: 'Small, numbered micro-steps with check-ins' },
  { id: 'puzzle', label: 'Puzzles & Challenges', icon: '🧩', desc: 'Detective clues, patterns, and mini-challenges' }
];

export const TEACHING_STYLE_IDS = TEACHING_STYLES.map((s) => s.id);

export const DEFAULT_INTERESTS = ['space', 'animals', 'books', 'drawing'];

export function createInitialLearnerModel() {
  return {
    preferredStyle: 'visual',
    autoAdaptStyle: true,
    interests: [...DEFAULT_INTERESTS],
    styleStats: {
      visual: { helpful: 0, total: 0 },
      story: { helpful: 0, total: 0 },
      stepwise: { helpful: 0, total: 0 },
      puzzle: { helpful: 0, total: 0 }
    },
    misconceptions: [], // [{ id, skillId, tag, note, count, lastSeenAt }]
    customItems: [] // validated AI-generated practice items capped at 40
  };
}

export function sanitizeLearnerModel(raw, validSkillIds) {
  const base = createInitialLearnerModel();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const validSet = new Set(validSkillIds);

  const preferredStyle = TEACHING_STYLE_IDS.includes(raw.preferredStyle) ? raw.preferredStyle : base.preferredStyle;
  const interests = Array.isArray(raw.interests)
    ? raw.interests
        .map((x) => String(x || '').trim().toLowerCase().slice(0, 24))
        .filter(Boolean)
        .slice(0, 8)
    : base.interests;

  const styleStats = { ...base.styleStats };
  if (raw.styleStats && typeof raw.styleStats === 'object') {
    for (const sid of TEACHING_STYLE_IDS) {
      const s = raw.styleStats[sid];
      if (s && typeof s === 'object') {
        styleStats[sid] = {
          helpful: Math.max(0, Math.min(10000, Math.floor(Number(s.helpful) || 0))),
          total: Math.max(0, Math.min(10000, Math.floor(Number(s.total) || 0)))
        };
      }
    }
  }

  const misconceptions = Array.isArray(raw.misconceptions)
    ? raw.misconceptions
        .filter((m) => m && typeof m === 'object' && validSet.has(m.skillId) && typeof m.note === 'string')
        .slice(0, 30)
        .map((m) => ({
          id: String(m.id || `${m.skillId}:${m.tag || 'general'}`).slice(0, 80),
          skillId: m.skillId,
          tag: String(m.tag || 'general').slice(0, 40),
          note: String(m.note).trim().slice(0, 180),
          count: Math.max(1, Math.min(999, Math.floor(Number(m.count) || 1))),
          lastSeenAt: typeof m.lastSeenAt === 'string' ? m.lastSeenAt : null
        }))
    : [];

  const customItems = Array.isArray(raw.customItems)
    ? raw.customItems.map((it) => validateDynamicItem(it, validSkillIds)).filter(Boolean).slice(0, 40)
    : [];

  return {
    preferredStyle,
    autoAdaptStyle: raw.autoAdaptStyle !== false,
    interests: interests.length ? interests : base.interests,
    styleStats,
    misconceptions,
    customItems,
    activeCompanionId: typeof raw.activeCompanionId === 'string' ? raw.activeCompanionId.slice(0, 32) : '',
    soundMuted: Boolean(raw.soundMuted)
  };
}

/**
 * Record whether an explanation in `styleId` helped her understand / succeed.
 * If autoAdaptStyle is enabled, promotes the highest-effectiveness style (min 2 ratings).
 */
export function recordStyleFeedback(learnerModel, styleId, wasHelpful) {
  if (!TEACHING_STYLE_IDS.includes(styleId)) return learnerModel;
  const current = learnerModel.styleStats[styleId] || { helpful: 0, total: 0 };
  const updatedStats = {
    ...learnerModel.styleStats,
    [styleId]: {
      helpful: current.helpful + (wasHelpful ? 1 : 0),
      total: current.total + 1
    }
  };

  let nextPreferred = learnerModel.preferredStyle;
  if (learnerModel.autoAdaptStyle) {
    let bestScore = -1;
    for (const sid of TEACHING_STYLE_IDS) {
      const st = updatedStats[sid];
      if (st.total >= 2) {
        const ratio = st.helpful / st.total;
        if (ratio > bestScore) {
          bestScore = ratio;
          nextPreferred = sid;
        }
      }
    }
  }

  return {
    ...learnerModel,
    preferredStyle: nextPreferred,
    styleStats: updatedStats
  };
}

export function getAlternativeStyle(currentStyleId) {
  const idx = TEACHING_STYLE_IDS.indexOf(currentStyleId);
  return TEACHING_STYLE_IDS[(idx + 1) % TEACHING_STYLE_IDS.length];
}

export function sanitizeTag(tag) {
  const clean = String(tag || 'general')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  return clean || 'general';
}

export function sanitizeShortText(text, maxLen = 140) {
  return String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Record a diagnosed misconception (deduplicated by skillId + tag).
 */
export function recordMisconception(learnerModel, { skillId, tag = 'general', note }, nowIso) {
  const cleanNote = sanitizeShortText(note, 140);
  if (!skillId || !cleanNote) return learnerModel;
  const cleanTag = sanitizeTag(tag);
  const id = `${skillId}:${cleanTag}`;

  const existing = (learnerModel.misconceptions || []).find((m) => m.id === id);
  const nextList = existing
    ? learnerModel.misconceptions.map((m) =>
        m.id === id ? { ...m, note: cleanNote, count: m.count + 1, lastSeenAt: nowIso } : m
      )
    : [{ id, skillId, tag: cleanTag, note: cleanNote, count: 1, lastSeenAt: nowIso }, ...(learnerModel.misconceptions || [])];

  return {
    ...learnerModel,
    misconceptions: nextList.slice(0, 30)
  };
}

/**
 * Strictly validate an AI-generated dynamic curriculum question before storing or displaying.
 */
export function validateDynamicItem(raw, validSkillIds) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const validSet = new Set(validSkillIds);
  if (!validSet.has(raw.skillId)) return null;

  const allowedTypes = ['choice', 'number', 'fraction', 'text', 'code'];
  const answerType = allowedTypes.includes(raw.answerType) ? raw.answerType : null;
  if (!answerType) return null;

  const prompt = String(raw.prompt || '').trim().slice(0, 600);
  let answer = String(raw.answer || '').trim().slice(0, 120);
  const explanation = String(raw.explanation || '').trim().slice(0, 400);
  const hints = Array.isArray(raw.hints)
    ? raw.hints.map((h) => String(h || '').trim().slice(0, 200)).filter(Boolean).slice(0, 2)
    : [];

  if (prompt.length < 10 || !answer || explanation.length < 8 || hints.length < 2) {
    return null;
  }

  if ((answerType === 'number' || answerType === 'fraction') && !parseRational(answer)) {
    return null;
  }

  let choices = undefined;
  if (answerType === 'choice') {
    if (!Array.isArray(raw.choices) || raw.choices.length < 2 || raw.choices.length > 5) return null;
    choices = raw.choices.map((c) => String(c || '').trim().slice(0, 120)).filter(Boolean);
    const matchedChoice = choices.find((c) => c.toLowerCase() === answer.toLowerCase());
    if (!matchedChoice) return null;
    answer = matchedChoice; // snap to exact choice casing
  }

  const tier = Math.max(1, Math.min(3, Math.round(Number(raw.tier) || 2)));
  return {
    id: String(raw.id || `custom.${raw.skillId}.${Date.now()}`).slice(0, 80),
    skillId: raw.skillId,
    subjectId: String(raw.skillId).split('.')[0],
    tier,
    isCustomGenerated: true,
    answerType,
    language: raw.skillId.startsWith('german.') ? 'de' : undefined,
    requireSimplified: answerType === 'fraction',
    prompt,
    choices,
    answer,
    acceptedAnswers: Array.isArray(raw.acceptedAnswers)
      ? raw.acceptedAnswers.map((a) => String(a || '').trim().slice(0, 120)).filter(Boolean).slice(0, 6)
      : [answer],
    hints,
    explanation
  };
}
