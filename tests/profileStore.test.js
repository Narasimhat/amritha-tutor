import { describe, expect, it } from 'vitest';
import {
  AI_SETTINGS_KEY,
  MAX_IMPORT_BYTES,
  PROFILE_KEY,
  buildExportBackup,
  loadProfile,
  parseImportBackup
} from '../src/storage/profileStore.js';
import { ALL_SKILL_IDS } from '../src/curriculum/index.js';
import { createInitialProfile } from '../src/engine/adaptiveEngine.js';

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()]
  };
}

describe('profileStore safety & privacy', () => {
  it('preserves corrupt JSON under a timestamped backup key instead of silently overwriting', () => {
    const storage = makeMemoryStorage({ [PROFILE_KEY]: '{broken-json' });
    const res = loadProfile(ALL_SKILL_IDS, { storage, nowMs: 123456 });
    expect(res.recoveredFromCorrupt).toBe(true);
    expect(storage.getItem(`${PROFILE_KEY}.corrupt.123456`)).toBe('{broken-json');
  });

  it('rejects oversized imports (> 1 MB), strips unknown skills & prototype pollution keys, and clamps values', () => {
    const huge = 'x'.repeat(MAX_IMPORT_BYTES + 10);
    expect(parseImportBackup(huge, ALL_SKILL_IDS).ok).toBe(false);

    const malicious = JSON.stringify({
      learnerName: 'Amritha ExtraLastName',
      totalStars: 999999999,
      skills: {
        'math.fractions': { mastery: 500, tier: 99, streak: -4 },
        'evil.skill': { mastery: 100 },
        __proto__: { polluted: true },
        constructor: { bad: true }
      }
    });
    const parsed = parseImportBackup(malicious, ALL_SKILL_IDS);
    expect(parsed.ok).toBe(true);
    expect(parsed.profile.learnerName).toBe('Amritha'); // first name only
    expect(parsed.profile.skills['math.fractions'].mastery).toBe(100);
    expect(parsed.profile.skills['math.fractions'].tier).toBe(3);
    expect(parsed.profile.skills['evil.skill']).toBeUndefined();
    expect(({}).polluted).toBeUndefined();

    const futureVer = parseImportBackup(JSON.stringify({ schemaVersion: 99, skills: {} }), ALL_SKILL_IDS);
    expect(futureVer.ok).toBe(false);
  });

  it('names export backups amritha-progress-YYYY-MM-DD.backup.json and excludes AI keys', () => {
    const profile = createInitialProfile(ALL_SKILL_IDS, 'Amritha');
    const { filename, json } = buildExportBackup(profile, new Date('2026-12-26T12:00:00Z'));
    expect(filename).toBe('amritha-progress-2026-12-26.backup.json');
    expect(json).not.toContain('apiKey');
    expect(json).not.toContain(AI_SETTINGS_KEY);
  });
});
