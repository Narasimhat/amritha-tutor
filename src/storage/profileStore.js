import {
  clampMastery,
  clampTier,
  createInitialProfile,
  createInitialSkillState
} from '../engine/adaptiveEngine.js';
import { createInitialLearnerModel, sanitizeLearnerModel } from '../engine/learnerModel.js';

export const PROFILE_KEY = 'amritha.profile.v1';
export const AI_SETTINGS_KEY = 'amritha.ai.v1';
export const MAX_IMPORT_BYTES = 1024 * 1024; // 1 MB cap

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function getStorage(storageOverride) {
  if (storageOverride) return storageOverride;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function sanitizeProfile(raw, validSkillIds) {
  const validSet = new Set(validSkillIds);
  const base = createInitialProfile(validSkillIds, '');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }

  const learnerName =
    typeof raw.learnerName === 'string'
      ? raw.learnerName.trim().split(/\s+/)[0].slice(0, 24)
      : '';

  const skills = { ...base.skills };
  if (raw.skills && typeof raw.skills === 'object' && !Array.isArray(raw.skills)) {
    for (const [key, val] of Object.entries(raw.skills)) {
      if (FORBIDDEN_KEYS.has(key) || !validSet.has(key)) continue;
      if (!val || typeof val !== 'object') continue;
      const def = createInitialSkillState(key);
      skills[key] = {
        skillId: key,
        mastery: clampMastery(val.mastery ?? def.mastery),
        tier: clampTier(val.tier ?? def.tier),
        streak: Math.max(0, Math.min(999, Math.floor(Number(val.streak) || 0))),
        missStreak: Math.max(0, Math.min(999, Math.floor(Number(val.missStreak) || 0))),
        attempts: Math.max(0, Math.min(100000, Math.floor(Number(val.attempts) || 0))),
        correct: Math.max(0, Math.min(100000, Math.floor(Number(val.correct) || 0))),
        hintsUsed: Math.max(0, Math.min(100000, Math.floor(Number(val.hintsUsed) || 0))),
        counter: Math.max(0, Math.min(100000, Math.floor(Number(val.counter) || 0))),
        lastPracticedAt: typeof val.lastPracticedAt === 'string' ? val.lastPracticedAt : null,
        nextReviewAt: typeof val.nextReviewAt === 'string' ? val.nextReviewAt : null
      };
    }
  }

  const recentAttempts = Array.isArray(raw.recentAttempts)
    ? raw.recentAttempts
        .filter((a) => a && typeof a === 'object' && validSet.has(a.skillId))
        .slice(0, 50)
        .map((a) => ({
          skillId: a.skillId,
          isCorrect: Boolean(a.isCorrect),
          hintsUsed: Math.max(0, Math.floor(Number(a.hintsUsed) || 0)),
          tier: clampTier(a.tier ?? 1),
          mastery: clampMastery(a.mastery ?? 0),
          seed: Number.isFinite(Number(a.seed)) ? Number(a.seed) : null,
          isRubricOnly: Boolean(a.isRubricOnly),
          at: typeof a.at === 'string' ? a.at : null
        }))
    : [];

  return {
    schemaVersion: 1,
    learnerName,
    diagnosticCompleted: Boolean(raw.diagnosticCompleted),
    skills,
    recentAttempts,
    totalStars: Math.max(0, Math.min(1000000, Math.floor(Number(raw.totalStars) || 0))),
    learnerModel: sanitizeLearnerModel(raw.learnerModel, validSkillIds)
  };
}

function pruneSnapshotKeys(store, prefix, keep = 3) {
  try {
    const matching = [];
    for (let i = 0; i < (store.length || 0); i += 1) {
      const k = store.key?.(i);
      if (k && k.startsWith(prefix)) matching.push(k);
    }
    matching.sort();
    while (matching.length > keep) {
      const oldest = matching.shift();
      store.removeItem(oldest);
    }
  } catch {
    // ignore
  }
}

export function migrateProfile(parsed, validSkillIds) {
  const ver = Number(parsed?.schemaVersion ?? 1);
  if (Number.isFinite(ver) && ver > 1) {
    throw new Error(`Unsupported newer profile schemaVersion: ${ver}`);
  }
  return sanitizeProfile(parsed, validSkillIds);
}

export function loadProfile(validSkillIds, { storage, nowMs = Date.now() } = {}) {
  const store = getStorage(storage);
  if (!store) {
    return { profile: createInitialProfile(validSkillIds, 'Amritha'), recoveredFromCorrupt: false };
  }
  try {
    const rawText = store.getItem(PROFILE_KEY);
    if (!rawText) {
      return { profile: createInitialProfile(validSkillIds, 'Amritha'), recoveredFromCorrupt: false };
    }
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Profile root is not an object');
    }
    return { profile: migrateProfile(parsed, validSkillIds), recoveredFromCorrupt: false };
  } catch {
    const fresh = createInitialProfile(validSkillIds, 'Amritha');
    // Preserve corrupt blob under a timestamped backup key and immediately write clean profile to stop reload pileup
    try {
      const rawText = store.getItem(PROFILE_KEY);
      if (rawText) {
        store.setItem(`${PROFILE_KEY}.corrupt.${nowMs}`, rawText);
        pruneSnapshotKeys(store, `${PROFILE_KEY}.corrupt.`, 3);
      }
      store.setItem(PROFILE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore quota/private-mode errors on backup copy
    }
    return { profile: fresh, recoveredFromCorrupt: true };
  }
}

export function saveProfile(profile, { storage } = {}) {
  const store = getStorage(storage);
  if (!store) return { ok: false, error: 'no_storage' };
  try {
    store.setItem(PROFILE_KEY, JSON.stringify(profile));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'storage_write_failed' };
  }
}

/**
 * Create a safe JSON backup string (explicitly excludes AI keys).
 */
export function buildExportBackup(profile, nowDate = new Date()) {
  const yyyy = nowDate.getFullYear();
  const mm = String(nowDate.getMonth() + 1).padStart(2, '0');
  const dd = String(nowDate.getDate()).padStart(2, '0');
  const filename = `amritha-progress-${yyyy}-${mm}-${dd}.backup.json`;
  const payload = {
    schemaVersion: 1,
    exportedAt: nowDate.toISOString(),
    profile: {
      schemaVersion: 1,
      learnerName: profile.learnerName || '',
      diagnosticCompleted: Boolean(profile.diagnosticCompleted),
      skills: profile.skills || {},
      recentAttempts: profile.recentAttempts || [],
      totalStars: profile.totalStars || 0,
      learnerModel: profile.learnerModel || createInitialLearnerModel()
    }
  };
  return { filename, json: JSON.stringify(payload, null, 2) };
}

/**
 * Parse and validate an imported JSON backup string (capped at 1 MB).
 * Returns { ok, profile, summary, error } without mutating storage yet so UI can preview & confirm.
 */
export function parseImportBackup(rawText, validSkillIds) {
  if (typeof rawText !== 'string') {
    return { ok: false, error: 'Import data must be text.' };
  }
  const byteLength = new TextEncoder().encode(rawText).length;
  if (byteLength > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'Backup file exceeds the 1 MB safety limit.' };
  }
  try {
    const parsed = JSON.parse(rawText);
    const candidate = parsed?.profile && typeof parsed.profile === 'object' ? parsed.profile : parsed;
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      return { ok: false, error: 'Backup JSON does not contain a valid profile.' };
    }
    const ver = Number(candidate.schemaVersion ?? parsed?.schemaVersion ?? 1);
    if (Number.isFinite(ver) && ver > 1) {
      return { ok: false, error: `Backup schemaVersion ${ver} is newer than this app supports.` };
    }
    const sanitized = sanitizeProfile(candidate, validSkillIds);
    const practicedCount = Object.values(sanitized.skills).filter((s) => s.attempts > 0 || s.mastery > 0).length;
    return {
      ok: true,
      profile: sanitized,
      summary: {
        learnerName: sanitized.learnerName || '(anonymous)',
        practicedSkills: practicedCount,
        totalStars: sanitized.totalStars,
        diagnosticCompleted: sanitized.diagnosticCompleted
      }
    };
  } catch {
    return { ok: false, error: 'Could not parse JSON backup file.' };
  }
}

export function snapshotCurrentProfile({ storage, nowMs = Date.now() } = {}) {
  const store = getStorage(storage);
  if (!store) return;
  try {
    const current = store.getItem(PROFILE_KEY);
    if (current) {
      store.setItem(`${PROFILE_KEY}.preimport.${nowMs}`, current);
      pruneSnapshotKeys(store, `${PROFILE_KEY}.preimport.`, 3);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export const DEFAULT_AGENT_ROUTING = {
  conceptGuide: 'gemini',
  socraticCoach: 'anthropic',
  curriculumBuilder: 'openai',
  mentorSummary: 'grok'
};

export const CLOUD_PROVIDERS = ['gemini', 'anthropic', 'openai', 'grok'];
export const ALL_AI_PROVIDERS = ['ollama', ...CLOUD_PROVIDERS];

export function createDefaultAiSettings() {
  return {
    consentAccepted: false,
    ollamaEnabled: false,
    ollamaUrl: 'http://127.0.0.1:11434',
    keys: { gemini: '', anthropic: '', openai: '', grok: '' },
    models: { gemini: '', anthropic: '', openai: '', grok: '', ollama: '' },
    routing: { ...DEFAULT_AGENT_ROUTING }
  };
}

export function loadAiSettings({ storage } = {}) {
  const defaults = createDefaultAiSettings();
  const store = getStorage(storage);
  if (!store) return defaults;
  try {
    const raw = store.getItem(AI_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);

    // Backward compatibility with v2 single-key format
    const keys = { ...defaults.keys };
    if (parsed.keys && typeof parsed.keys === 'object') {
      for (const p of CLOUD_PROVIDERS) {
        if (typeof parsed.keys[p] === 'string') keys[p] = parsed.keys[p].trim();
      }
    } else if (typeof parsed.apiKey === 'string' && CLOUD_PROVIDERS.includes(parsed.provider)) {
      keys[parsed.provider] = parsed.apiKey.trim();
    }

    const models = { ...defaults.models };
    if (parsed.models && typeof parsed.models === 'object') {
      for (const p of ALL_AI_PROVIDERS) {
        if (typeof parsed.models[p] === 'string') models[p] = parsed.models[p].trim();
      }
    } else if (typeof parsed.model === 'string' && ALL_AI_PROVIDERS.includes(parsed.provider)) {
      models[parsed.provider] = parsed.model.trim();
    }

    const routing = { ...defaults.routing };
    if (parsed.routing && typeof parsed.routing === 'object') {
      for (const role of Object.keys(DEFAULT_AGENT_ROUTING)) {
        if (ALL_AI_PROVIDERS.includes(parsed.routing[role])) {
          routing[role] = parsed.routing[role];
        }
      }
    }

    return {
      consentAccepted: Boolean(parsed.consentAccepted),
      ollamaEnabled: Boolean(parsed.ollamaEnabled || (parsed.provider === 'ollama' && parsed.enabled)),
      ollamaUrl: typeof parsed.ollamaUrl === 'string' && parsed.ollamaUrl.trim() ? parsed.ollamaUrl.trim() : defaults.ollamaUrl,
      keys,
      models,
      routing
    };
  } catch {
    return defaults;
  }
}

export function saveAiSettings(settings, { storage } = {}) {
  const store = getStorage(storage);
  if (!store) return { ok: false };
  try {
    store.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export function forgetAiKey({ storage } = {}) {
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.removeItem(AI_SETTINGS_KEY);
  } catch {
    // ignore
  }
}
